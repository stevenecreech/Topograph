import {
  type Form, type Mat, type Vec, ID, abs, bezout, content, discriminant,
  gcd, inverse, isSquare, mod, mul, sqrtFloor, transform,
} from './core'
import { laxVector } from './topology'
import { orderPell } from './pell'

const SWAP: Mat = [0n, -1n, 1n, 0n]
const REFLECT: Mat = [1n, 0n, 0n, -1n]
const REPLACE_POSITIVE: Mat = [1n, 0n, 1n, 1n]
const REPLACE_NEGATIVE: Mat = [1n, 1n, 0n, 1n]

export interface BasisStep {
  form: Form
  /** Column vectors in the original coordinates. */
  matrix: Mat
}

export interface Reduction extends BasisStep {
  /** Starts at the input and ends at the canonical representative. */
  path: BasisStep[]
}

export interface RiverEdge extends BasisStep {
  /** The positive column is replaced on L, the negative column on R. */
  turn: 'L' | 'R'
}

function compareForms(f: Form, g: Form): number {
  for (let i = 0; i < 3; i++) {
    if (f[i] < g[i]) return -1
    if (f[i] > g[i]) return 1
  }
  return 0
}

function changeBasis(step: BasisStep, move: Mat): BasisStep {
  return { form: transform(step.form, move), matrix: mul(step.matrix, move) }
}

/** Gauss reduction for a definite form, or descent to opposite signs. */
function reduceBasis(f: Form): BasisStep[] {
  let step: BasisStep = { form: f, matrix: ID }
  const path = [step]
  function move(matrix: Mat) {
    step = changeBasis(step, matrix)
    path.push(step)
  }
  while (true) {
    const [a, b, c] = step.form
    if (a * c < 0n) {
      if (a < 0n) move(SWAP)
      return path
    }
    // Center the cross term in (-|a|, |a|] for the sign-normalized form.
    const sign = a > 0n ? 1n : -1n
    const width = 2n * abs(a)
    const centered = mod(sign * b + abs(a) - 1n, width) - abs(a) + 1n
    const shear = (centered - sign * b) / width
    if (shear !== 0n) {
      move([1n, shear, 0n, 1n])
      continue
    }
    if (abs(c) < abs(a) || (a === c && sign * b < 0n)) {
      move(SWAP)
      continue
    }
    return path
  }
}

function outgoingTurn({ form: [a, b, c] }: BasisStep): 'L' | 'R' | null {
  const nextValue = a + b + c
  return nextValue === 0n ? null : nextValue > 0n ? 'L' : 'R'
}

function advanceRiver(step: BasisStep, turn: 'L' | 'R'): BasisStep {
  return changeBasis(step, turn === 'L' ? REPLACE_POSITIVE : REPLACE_NEGATIVE)
}

function walkCycle(start: BasisStep): { edges: RiverEdge[], automorph: Mat } {
  const edges: RiverEdge[] = []
  let step = start
  do {
    const turn = outgoingTurn(step)!
    edges.push({ ...step, turn })
    step = advanceRiver(step, turn)
    // Each edge has a unique predecessor across the u-v end. The finite
    // permutation on a>0>c therefore repeats at its starting edge.
  } while (compareForms(step.form, start.form) !== 0)
  return { edges, automorph: mul(step.matrix, inverse(start.matrix)) }
}

/** One oriented period. The forward third face is u+v at every edge. */
export function riverPeriod(f: Form): { edges: RiverEdge[], automorph: Mat } {
  const d = discriminant(f)
  if (d <= 0n || isSquare(d)) throw new RangeError('A periodic river needs a positive nonsquare discriminant.')
  const descent = reduceBasis(f)
  return walkCycle(descent[descent.length - 1])
}

/** All primitive zero directions of a nonzero form, up to simultaneous sign. */
export function isotropicVectors(f: Form): Vec[] {
  const [a, b, c] = f
  const d = discriminant(f)
  if (d < 0n || !isSquare(d)) return []
  if (a === 0n && b === 0n && c === 0n) {
    throw new RangeError('Every primitive vector is isotropic for the zero form.')
  }
  const root = sqrtFloor(d)
  const raw: Vec[] = a !== 0n
    ? [[-b + root, 2n * a], [-b - root, 2n * a]]
    : b !== 0n ? [[1n, 0n], [-c, b]] : [[1n, 0n]]
  const directions: Vec[] = []
  for (const [x, y] of raw) {
    const g = gcd(x, y)
    const v = laxVector([x / g, y / g])
    if (!directions.some(w => w[0] === v[0] && w[1] === v[1])) directions.push(v)
  }
  return directions
}

function reduceSquare(f: Form, signedRoot: bigint): BasisStep[] {
  const initial = { form: f, matrix: ID }
  if (f.every(value => value === 0n)) return [initial]
  for (const [x, y] of isotropicVectors(f)) {
    const [, p, q] = bezout(x, y)
    const step = changeBasis(initial, [q, x, -p, y])
    const [a, b] = step.form
    if (b !== signedRoot) continue
    const path = [initial]
    if (step.matrix.some((value, i) => value !== ID[i])) path.push(step)
    if (b !== 0n) {
      // Keeping the oriented null column fixes b. All choices of the
      // first column change a by a multiple of b.
      const shift = (mod(a, abs(b)) - a) / b
      if (shift !== 0n) path.push(changeBasis(step, [1n, 0n, shift, 1n]))
    }
    return path
  }
  throw new Error('No oriented isotropic basis found.')
}

export interface FiniteRiver {
  lakes: readonly [Vec, Vec]
  /** The last edge meets the second lake and has no outgoing turn. */
  edges: (BasisStep & { turn: 'L' | 'R' | null })[]
}

/** Walk the positive/negative boundary from lake to lake. Adjacent lakes share a bank. */
export function splitRiver(f: Form): FiniteRiver {
  const d = discriminant(f)
  if (d <= 0n || !isSquare(d)) throw new RangeError('A finite river needs a positive square discriminant.')
  const descent = reduceSquare(f, -sqrtFloor(d))
  const bank = descent[descent.length - 1]
  const [p, q, r, s] = bank.matrix
  const firstLake = laxVector([q, s])
  if (bank.form[0] === 0n) return { lakes: [firstLake, laxVector([p, r])], edges: [] }

  // For [k,-n,0] with 0<k<n, u and u+v have opposite signs. Their
  // difference is the first lake. Moving forward takes mediants until
  // the rational direction of the other lake is reached.
  let step = changeBasis(bank, REPLACE_NEGATIVE)
  const edges: FiniteRiver['edges'] = []
  for (;;) {
    const turn = outgoingTurn(step)
    edges.push({ ...step, turn })
    if (turn === null) {
      const [x, u, y, v] = step.matrix
      return { lakes: [firstLake, laxVector([x + u, y + v])], edges }
    }
    step = advanceRiver(step, turn)
  }
}

export function reduceForm(f: Form): Reduction {
  const d = discriminant(f)
  const square = d >= 0n && isSquare(d)
  const path = square ? reduceSquare(f, sqrtFloor(d)) : reduceBasis(f)
  if (d > 0n && !square) {
    const { edges } = walkCycle(path[path.length - 1])
    let best = 0
    for (let i = 1; i < edges.length; i++) {
      if (compareForms(edges[i].form, edges[best].form) < 0) best = i
    }
    for (let i = 1; i <= best; i++) path.push(edges[i])
  }
  return { ...path[path.length - 1], path }
}

export type Equivalence =
  | { kind: 'proper' | 'improper', matrix: Mat }
  | { kind: 'none', matrix: null }

/** Returns a witness M with g = f ∘ M, preferring determinant +1. */
export function equivalence(f: Form, g: Form): Equivalence {
  if (discriminant(f) !== discriminant(g) || content(f) !== content(g)) {
    return { kind: 'none', matrix: null }
  }
  const target = reduceForm(g)
  const from = reduceForm(f)
  if (compareForms(from.form, target.form) === 0) {
    return { kind: 'proper', matrix: mul(from.matrix, inverse(target.matrix)) }
  }
  const mirrored = reduceForm(transform(f, REFLECT))
  if (compareForms(mirrored.form, target.form) === 0) {
    return { kind: 'improper', matrix: mul(REFLECT, mul(mirrored.matrix, inverse(target.matrix))) }
  }
  return { kind: 'none', matrix: null }
}

export function isAmbiguous(f: Form): boolean {
  return compareForms(reduceForm(f).form, reduceForm(transform(f, REFLECT)).form) === 0
}

/** Integral candidates at a well, grouped by its smallest face value. */
export function enumerateWells(d: bigint) {
  const rows = []
  for (let a = 1n; 3n * a * a <= -d; a++) {
    const candidates: { m: bigint; c: bigint; forms: Form[] }[] = []
    for (let m = 0n; m <= a; m++) {
      const numerator = m * m - d
      if (numerator % (4n * a) !== 0n) continue
      const c = numerator / (4n * a)
      const positive: Form = [a, m, c]
      const forms: Form[] = []
      if (c >= a && content(positive) === 1n) {
        forms.push(positive)
        if (m > 0n && m < a && a < c) forms.push([a, -m, c])
      }
      candidates.push({ m, c, forms })
    }
    rows.push({ a, candidates })
  }
  return rows
}

/** Primitive oriented river edges before grouping them into periods (positive nonsquare D). */
export function* primitiveRiverForms(d: bigint): Generator<Form> {
  const bound = sqrtFloor(d)
  for (let b = -bound; b <= bound; b++) {
    const numerator = d - b * b
    if (numerator % 4n !== 0n) continue
    const product = numerator / 4n
    for (let k = 1n; k * k <= product; k++) {
      if (product % k !== 0n) continue
      const other = product / k
      const f: Form = [k, b, -other]
      if (content(f) !== 1n) continue
      yield f
      if (other !== k) yield [other, b, -k]
    }
  }
}

function riverClasses(d: bigint): Form[] {
  const seen = new Set<string>()
  const result: Form[] = []
  for (const f of primitiveRiverForms(d)) {
    if (seen.has(f.toString())) continue
    let best = f
    for (const edge of walkCycle({ form: f, matrix: ID }).edges) {
      seen.add(edge.form.toString())
      if (compareForms(edge.form, best) < 0) best = edge.form
    }
    result.push(best)
  }
  return result.sort(compareForms)
}

/** Primitive proper classes, restricted to positive forms when D < 0. */
export function enumerateClasses(d: bigint): Form[] {
  if (d === 0n) throw new RangeError('The class number of a quadratic order requires a nonzero discriminant.')
  if (mod(d, 4n) > 1n) return []
  if (d < 0n) return enumerateWells(d).flatMap(row => row.candidates.flatMap(candidate => candidate.forms)).sort(compareForms)
  if (!isSquare(d)) return riverClasses(d)
  const root = sqrtFloor(d)
  const split: Form[] = []
  for (let a = 0n; a < root; a++) {
    if (gcd(a, root) === 1n) split.push([a, root, 0n])
  }
  return split
}

/** Orbits of reflection on a complete list of primitive proper representatives. */
export function groupReflectedClasses(classes: readonly Form[]): Form[][] {
  const groups: Form[][] = []
  const seen = new Set<string>()
  for (const f of classes) {
    if (seen.has(f.toString())) continue
    const mirror = reduceForm(transform(f, REFLECT)).form
    seen.add(f.toString())
    seen.add(mirror.toString())
    groups.push(compareForms(f, mirror) === 0 ? [f] : [f, mirror])
  }
  return groups
}

/** Narrow and ordinary ideal class numbers of a quadratic number-field order. */
export function classNumbers(d: bigint) {
  if (mod(d, 4n) > 1n || isSquare(d)) {
    throw new RangeError('A quadratic number-field order needs a nonsquare discriminant congruent to 0 or 1 modulo 4.')
  }
  const classes = enumerateClasses(d)
  const narrow = BigInt(classes.length)
  const negativeNormUnit = d > 0n ? orderPell(d, -1) !== null : null
  const ordinary = negativeNormUnit === false ? narrow / 2n : narrow
  return { classes, narrow, ordinary, negativeNormUnit }
}
