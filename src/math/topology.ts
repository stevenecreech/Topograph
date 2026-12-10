import {
  abs, apply, bilinear, det, evaluate, gcd, ID, inverse, mul, transform,
  type Form, type Mat, type Vec,
} from './core'

export type Side = 0 | 1 | 2
export const SIDES = [0, 1, 2] as const
export type SuperbaseFaces = readonly [Vec, Vec, Vec]
export type Turn = 'L' | 'R'
export interface TurnRun { turn: Turn; count: bigint }
export type FaceAddress =
  | { kind: 'root'; face: Side }
  | { kind: 'branch'; branch: Side; runs: readonly TurnRun[] }

export function laxVector([x, y]: Vec): Vec {
  if (gcd(x, y) !== 1n) throw new RangeError('A topograph face requires a lax primitive vector.')
  return x < 0n || (x === 0n && y < 0n) ? [-x, -y] : [x, y]
}

/** A determinant-one matrix with columns u,v stands for the faces ±u, ±v, ±(u+v). */
export function faces([p, q, r, s]: Mat): SuperbaseFaces {
  return [laxVector([p, r]), laxVector([q, s]), laxVector([p + q, r + s])]
}

/** Cyclic changes of the oriented basis and simultaneous negation leave this key fixed. */
export function vertexKey(basis: Mat): string {
  return faces(basis).map(v => v.join(',')).sort().join('|')
}

// The new basis consists of the two retained faces, signed so their sum is the new face.
const crossings: readonly [Mat, Mat, Mat] = [
  [1n, 0n, 1n, 1n], [1n, 1n, 0n, 1n], [0n, -1n, 1n, 0n],
]

export function crossEdge(basis: Mat, opposite: Side): Mat {
  return mul(basis, crossings[opposite])
}

export function edgeAt(f: Form, vertex: Mat, opposite: Side) {
  const basis = crossEdge(vertex, opposite)
  const [u, v, newFace] = faces(basis)
  const oldFace = faces(vertex)[opposite]
  const form = transform(f, basis)
  const [a, h, b] = form
  return {
    basis, form,
    sideFaces: [u, v] as const,
    endFaces: [oldFace, newFace] as const,
    signedLabel: h,
    label: abs(h),
    arrow: h > 0n ? 'out' as const : h < 0n ? 'in' as const : 'none' as const,
    river: a * b < 0n,
  }
}

/** The signed slope at the nth edge of a face boundary; its displayed label is |slope|. */
export function boundaryAt(f: Form, v: Vec, w: Vec, n: bigint) {
  if (abs(v[0] * w[1] - w[0] * v[1]) !== 1n) throw new RangeError('Expected a lax basis.')
  const neighbour: Vec = [w[0] + n * v[0], w[1] + n * v[1]]
  const signedLabel = bilinear(f, v, neighbour)
  return { vector: laxVector(neighbour), value: evaluate(f, neighbour), signedLabel, label: abs(signedLabel) }
}

export function vertexRule(f: Form, basis: Mat) {
  const [u, v, w] = faces(basis)
  const a = evaluate(f, u), b = evaluate(f, v), c = evaluate(f, w)
  return {
    values: [a, b, c] as const,
    outwardLabels: [b + c - a, c + a - b, a + b - c] as const,
  }
}

/**
 * The three sectors at the root are disjoint open cones in the projective line.
 * Inside a cone, subtractive Euclid gives the unique word ending at the target mediant.
 * Quotient-sized runs keep the address of a vector such as (10^30,1) short.
 */
export function faceAddress(vector: Vec): FaceAddress {
  const [x, y] = laxVector(vector)
  if (y === 0n) return { kind: 'root', face: 0 }
  if (x === 0n) return { kind: 'root', face: 1 }
  if (x === y) return { kind: 'root', face: 2 }
  const branch = y < 0n ? 2 : x < y ? 0 : 1
  const target: Vec = branch === 2 ? [-x, -y] : [x, y]
  let [left, right] = apply(inverse(crossings[branch]), target)
  const runs: TurnRun[] = []
  while (left !== right) {
    if (left < right) {
      const count = (right - 1n) / left
      runs.push({ turn: 'L', count })
      right -= count * left
    } else {
      const count = (left - 1n) / right
      runs.push({ turn: 'R', count })
      left -= count * right
    }
  }
  return { kind: 'branch', branch, runs }
}

export function faceFromAddress(address: FaceAddress): Vec {
  if (address.kind === 'root') return faces(ID)[address.face]
  let basis = crossings[address.branch]
  for (const { turn, count } of address.runs) {
    if (count < 1n) throw new RangeError('A turn run must have positive length.')
    basis = crossRun(basis, turn === 'L' ? 0 : 1, count)
  }
  return faces(basis)[2]
}

/** Emit successive vertices on first encounter with a face; the caller controls playback. */
export function* walkToFace(address: FaceAddress): Generator<Mat> {
  yield ID
  if (address.kind === 'root') return
  let basis = crossings[address.branch]
  yield basis
  for (const { turn, count } of address.runs) {
    if (count < 1n) throw new RangeError('A turn run must have positive length.')
    for (let i = 0n; i < count; i++) {
      basis = crossEdge(basis, turn === 'L' ? 0 : 1)
      yield basis
    }
  }
}

export interface TreeVisit {
  basis: Mat
  depth: number
  /** Slot crossed at the parent. The incoming edge at this vertex is always slot 2. */
  parentSide: Side | null
  parent: Mat | null
}

export function* walkSubtree(start: Mat, maxDepth: number): Generator<TreeVisit> {
  if (det(start) !== 1n) throw new RangeError('Expected an oriented unimodular basis.')
  if (!Number.isSafeInteger(maxDepth) || maxDepth < 0) throw new RangeError('Expected a nonnegative integer depth.')
  const pending: TreeVisit[] = [{ basis: start, depth: 0, parentSide: null, parent: null }]
  while (pending.length) {
    const current = pending.pop()!
    yield current
    if (current.depth === maxDepth) continue
    const sides = current.parent === null ? [2, 1, 0] as const : [1, 0] as const
    for (const side of sides) {
      pending.push({
        basis: crossEdge(current.basis, side), depth: current.depth + 1,
        parent: current.basis, parentSide: side,
      })
    }
  }
}

export type Landmark =
  | { kind: 'simple-well' }
  | { kind: 'double-well'; edge: Side }
  | { kind: 'lake'; lakeFaces: Side[]; riverEdges: Side[] }
  | { kind: 'river'; riverEdges: Side[] }
  | { kind: 'zero' }

interface DescentRun { side: Side; count: bigint }
export interface Descent {
  basis: Mat
  /** Including both the start and the arrival, replayable without storing intermediate vertices. */
  path: Iterable<Mat>
  steps: bigint
  landmark: Landmark
}

function crossRun(basis: Mat, side: Side, count: bigint): Mat {
  if (side === 2) return crossEdge(basis, side) // A slot-2 crossing always starts a new sector.
  return mul(basis, side === 0 ? [1n, 0n, count, 1n] : [1n, count, 0n, 1n])
}

function descentRun(f: Form, basis: Mat, side: Side, sign: bigint) {
  if (side === 2) return 1n
  const [a, b, c] = transform(f, basis)
  const fixed = sign * (side === 0 ? c : a)
  const first = sign * (side === 0 ? a : c)
  const slope = sign * b
  // Along the fixed face the changing values are q(n) = first + n*slope + n²*fixed.
  // Each consecutive step k is downhill so long as slope + 2*k*fixed < 0.
  const limit = (-slope - 1n) / (2n * fixed)
  function reachedWater(n: bigint) {
    const value = first + n * (slope + n * fixed)
    const next = value + slope + (2n * n + 1n) * fixed
    return value <= 0n || next <= 0n
  }
  if (!reachedWater(limit)) return limit
  // Stop at the first zero or opposite sign, even if the formal downhill run continues.
  let low = 1n, high = limit
  while (low < high) {
    const middle = (low + high) / 2n
    if (reachedWater(middle)) high = middle
    else low = middle + 1n
  }
  return low
}

/** Stop at the first well, river vertex or lake. On a negative branch descend using -f. */
export function descend(f: Form, start: Mat = ID): Descent {
  if (det(start) !== 1n) throw new RangeError('Expected an oriented unimodular basis.')
  let basis = start
  let steps = 0n
  const runs: DescentRun[] = []
  const path: Iterable<Mat> = {
    *[Symbol.iterator]() {
      let current = start
      yield current
      for (const { side, count } of runs) {
        for (let i = 0n; i < count; i++) {
          current = crossEdge(current, side)
          yield current
        }
      }
    },
  }
  while (true) {
    const { values, outwardLabels } = vertexRule(f, basis)
    const lakeFaces = SIDES.filter(i => values[i] === 0n)
    if (lakeFaces.length === 3) return { basis, path, steps, landmark: { kind: 'zero' } }
    const riverEdges = SIDES.filter(i => values[(i + 1) % 3]! * values[(i + 2) % 3]! < 0n)
    if (lakeFaces.length) return { basis, path, steps, landmark: { kind: 'lake', lakeFaces, riverEdges } }
    if (riverEdges.length) return { basis, path, steps, landmark: { kind: 'river', riverEdges } }

    // With three values of one sign, at most one absolute value exceeds the other two combined.
    const sign = values[0] > 0n ? 1n : -1n
    const down = SIDES.find(i => sign * outwardLabels[i] < 0n)
    if (down === undefined) {
      const edge = SIDES.find(i => outwardLabels[i] === 0n)
      return { basis, path, steps, landmark: edge === undefined ? { kind: 'simple-well' } : { kind: 'double-well', edge } }
    }
    const count = descentRun(f, basis, down, sign)
    basis = crossRun(basis, down, count)
    steps += count
    runs.push({ side: down, count })
  }
}
