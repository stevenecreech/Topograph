import {
  abs, apply, content, evaluate, formType, gcd, isSquare, mod, sqrtFloor,
  type Form, type Mat, type Vec,
} from './core'
import { reduceForm, riverPeriod } from './reduction'
import { crossEdge, descend, faces, laxVector, SIDES } from './topology'

/** The well or one river period is the starting set for the climbing bound |f(v)| ≤ |n|. */
export type SearchRegion =
  | { kind: 'well'; basis: Mat }
  | { kind: 'river'; bases: Mat[]; shift: Mat }
  | { kind: 'lakes'; basis: Mat; reduced: Form }
  | { kind: 'lake'; basis: Mat; reduced: Form }
  | { kind: 'everywhere' }

export type PrimitiveSolutions =
  | { kind: 'faces'; faces: Vec[] }
  | { kind: 'orbits'; faces: Vec[]; shift: Mat }
  /** All lax primitive vectors ±basis·(x,t) for t integral and gcd(x,t)=1, with x positive. */
  | { kind: 'line'; basis: Mat; x: bigint }
  | { kind: 'all-primitive' }

function searchRegion(f: Form): SearchRegion {
  const type = formType(f)
  if (type === 'zero') return { kind: 'everywhere' }
  if (type === 'indefinite nonsquare') {
    const { edges, automorph } = riverPeriod(f)
    return { kind: 'river', bases: edges.map(edge => edge.matrix), shift: automorph }
  }

  const { form, matrix } = reduceForm(f)
  if (type === 'split') return { kind: 'lakes', basis: matrix, reduced: form }
  if (type === 'semidefinite') return { kind: 'lake', basis: matrix, reduced: form }
  return { kind: 'well', basis: descend(f, matrix).basis }
}

type ClimbingRegion = Extract<SearchRegion, { kind: 'well' | 'river' }>
type Visit = (vector: Vec, value: bigint) => void

/** The face introduced across an edge is always the sum of the two basis columns. */
function newFace([p, q, r, s]: Mat): Vec {
  return laxVector([p + q, r + s])
}

function visitBoundedFaces(f: Form, region: ClimbingRegion, bound: bigint, visit: Visit) {
  const pending: Mat[] = []
  if (region.kind === 'well') {
    for (const v of faces(region.basis)) {
      const value = evaluate(f, v)
      if (abs(value) <= bound) visit(v, value)
    }
    for (const side of SIDES) pending.push(crossEdge(region.basis, side))
  } else {
    // Following an oriented river, each bank face first appears at exactly one turn.
    // Its vertex also supplies a unique same-sign edge leading off the river.
    for (const basis of region.bases) {
      const v = newFace(basis)
      const value = evaluate(f, v)
      if (abs(value) <= bound) {
        visit(v, value)
        pending.push(crossEdge(basis, value > 0n ? 1 : 0))
      }
    }
  }

  while (pending.length > 0) {
    const basis = pending.pop()!
    const v = newFace(basis)
    const value = evaluate(f, v)
    // Each descendant has greater absolute value, including after crossing a double well.
    if (abs(value) > bound) continue
    visit(v, value)
    pending.push(crossEdge(basis, 0), crossEdge(basis, 1))
  }
}

function* positiveDivisors(n: bigint): Generator<bigint> {
  for (let factor = 1n; factor * factor <= n; factor++) {
    if (n % factor !== 0n) continue
    yield factor
    const other = n / factor
    if (other !== factor) yield other
  }
}

function onLakes(region: Extract<SearchRegion, { kind: 'lakes' }>, n: bigint): PrimitiveSolutions {
  // In these coordinates f=x(ax+dy), d=√D>0. A nonzero product has finitely many divisors.
  const [a, d] = region.reduced
  const basis = region.basis
  const g = gcd(a, d)
  if (n === 0n) {
    return { kind: 'faces', faces: [
      laxVector(apply(basis, [0n, 1n])),
      laxVector(apply(basis, [d / g, -a / g])),
    ] }
  }
  const result: Vec[] = []
  if (n % g !== 0n) return { kind: 'faces', faces: result }
  const product = n / g
  const divisor = d / g
  // Lax normalization in the reduced basis permits x>0 regardless of the sign of n.
  for (const x of positiveDivisors(abs(product))) {
    const numerator = product / x - (a / g) * x
    if (numerator % divisor !== 0n) continue
    const y = numerator / divisor
    if (gcd(x, y) === 1n) result.push(laxVector(apply(basis, [x, y])))
  }
  return { kind: 'faces', faces: result }
}

function atValue(f: Form, region: SearchRegion, n: bigint): PrimitiveSolutions {
  if (region.kind === 'everywhere') {
    return n === 0n ? { kind: 'all-primitive' } : { kind: 'faces', faces: [] }
  }
  if (region.kind === 'lakes') return onLakes(region, n)
  if (region.kind === 'lake') {
    const k = region.reduced[0]
    if (n === 0n) return { kind: 'faces', faces: [laxVector(apply(region.basis, [0n, 1n]))] }
    if (n % k !== 0n || !isSquare(n / k)) return { kind: 'faces', faces: [] }
    return { kind: 'line', basis: region.basis, x: sqrtFloor(n / k) }
  }

  const found: Vec[] = []
  // Definite forms have a fixed sign. This also skips the impossible zero target.
  if (n !== 0n && (region.kind === 'river' || n * f[0] > 0n)) {
    visitBoundedFaces(f, region, abs(n), (v, value) => {
      if (value === n) found.push(v)
    })
  }
  return region.kind === 'river'
    ? { kind: 'orbits', faces: found, shift: region.shift }
    : { kind: 'faces', faces: found }
}

export function hasSolutions(solutions: PrimitiveSolutions): boolean {
  return solutions.kind === 'line' || solutions.kind === 'all-primitive' || solutions.faces.length > 0
}

export interface ScaledSolutions {
  scale: bigint
  primitiveValue: bigint
  /** Multiply these primitive vectors by scale to get the imprimitive vectors. */
  solutions: PrimitiveSolutions
}

export interface Representations {
  value: bigint
  region: SearchRegion
  primitive: PrimitiveSolutions
  imprimitive: ScaledSolutions[]
  /** For target zero, every scale k≥2 works for every primitive zero face. */
  allZeroScales: boolean
  includesOrigin: boolean
}

function* nontrivialSquareDivisors(n: bigint): Generator<bigint> {
  const magnitude = abs(n)
  for (let k = 2n; k * k <= magnitude; k++) {
    if (n % (k * k) === 0n) yield k
  }
}

/** All representations up to simultaneous sign. Orbit seeds generate ±shift^j·v for j∈ℤ. */
export function representations(f: Form, n: bigint): Representations {
  const region = searchRegion(f)
  const common = content(f)
  const divisible = common !== 0n && n % common === 0n
  const primitive: PrimitiveSolutions = divisible || n === 0n
    ? atValue(f, region, n)
    : { kind: 'faces', faces: [] }
  const imprimitive: ScaledSolutions[] = []
  if (n !== 0n && divisible && (region.kind !== 'well' || n * f[0] > 0n)) {
    // In rank one, a square target kx² admits exactly the scales dividing x.
    // In higher rank a scale must have its square dividing n/content(f).
    const scales = region.kind === 'lake'
      ? (primitive.kind === 'line' ? positiveDivisors(primitive.x) : [])
      : nontrivialSquareDivisors(n / common)
    for (const scale of scales) {
      if (scale === 1n) continue
      const primitiveValue = n / (scale * scale)
      const solutions = atValue(f, region, primitiveValue)
      if (hasSolutions(solutions)) imprimitive.push({ scale, primitiveValue, solutions })
    }
  }
  return {
    value: n, region, primitive, imprimitive,
    allZeroScales: n === 0n && hasSolutions(primitive),
    includesOrigin: n === 0n,
  }
}

/** Represented primitive values in [-bound,bound], ordered from least to greatest. */
export function valuesUpTo(f: Form, bound: bigint): { value: bigint; solutions: PrimitiveSolutions }[] {
  if (bound < 0n) throw new RangeError('The absolute value bound must be nonnegative.')
  const region = searchRegion(f)
  if (region.kind === 'everywhere') {
    return [{ value: 0n, solutions: { kind: 'all-primitive' } }]
  }
  if (region.kind === 'lake') {
    const k = region.reduced[0]
    const rows = [{ value: 0n, solutions: atValue(f, region, 0n) }]
    for (let x = 1n; abs(k) * x * x <= bound; x++) {
      rows.push({ value: k * x * x, solutions: { kind: 'line', basis: region.basis, x } })
    }
    return k > 0n ? rows : rows.reverse()
  }
  if (region.kind === 'well' || region.kind === 'river') {
    const groups = new Map<bigint, Vec[]>()
    visitBoundedFaces(f, region, bound, (v, value) => {
      const group = groups.get(value)
      if (group) group.push(v)
      else groups.set(value, [v])
    })
    return [...groups.keys()].sort((a, b) => a < b ? -1 : a > b ? 1 : 0).map(value => ({
      value, solutions: region.kind === 'river'
        ? { kind: 'orbits', faces: groups.get(value)!, shift: region.shift }
        : { kind: 'faces', faces: groups.get(value)! },
    }))
  }
  const rows = []
  const common = content(f)
  for (let value = -(bound / common) * common; value <= bound; value += common) {
    const solutions = atValue(f, region, value)
    if (hasSolutions(solutions)) rows.push({ value, solutions })
  }
  return rows
}

/**
 * Completing a primitive vector to an oriented basis makes n the first coefficient.
 * The second coefficient is determined up to adding 2n, so testing one residue
 * interval for b²≡D (mod 4n) covers all possible forms and primitive vectors.
 */
export function discriminantWitness(d: bigint, n: bigint, primitiveForm = false): Form | null {
  if (mod(d, 4n) > 1n) return null
  if (n === 0n) return isSquare(d) ? [0n, sqrtFloor(d), 1n] : null
  const modulus = 4n * n
  for (let b = 0n; b < 2n * abs(n); b++) {
    const numerator = b * b - d
    if (numerator % modulus !== 0n) continue
    const f: Form = [n, b, numerator / modulus]
    if (!primitiveForm || content(f) === 1n) return f
  }
  return null
}

/** A witness may use an imprimitive vector when no form of D represents n primitively. */
export function representedAtDiscriminant(d: bigint, n: bigint, primitiveForm = false):
  { form: Form; vector: Vec } | null {
  if (mod(d, 4n) > 1n) return null
  const primitive = discriminantWitness(d, n, primitiveForm)
  if (primitive) return { form: primitive, vector: [1n, 0n] }
  // Every form takes zero at the origin, including anisotropic forms.
  if (n === 0n) {
    const sample = discriminantWitness(d, 1n, true)
    return sample ? { form: sample, vector: [0n, 0n] } : null
  }
  for (const scale of nontrivialSquareDivisors(n)) {
    const f = discriminantWitness(d, n / (scale * scale), primitiveForm)
    if (f) return { form: f, vector: [scale, 0n] }
  }
  return null
}
