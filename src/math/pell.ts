import {
  discriminant, floorDiv, isSquare, mod, primitivePart, sqrtFloor,
  type Form, type Mat,
} from './core'

export interface PellSolution { x: bigint; y: bigint }
export interface OrderUnit { t: bigint; u: bigint }

function checkRadicand(d: bigint) {
  if (d <= 0n || isSquare(d)) {
    throw new RangeError('Pell equations require a positive nonsquare radicand.')
  }
}

/** Complete quotient (p + √d)/q. The irrational remainder lies strictly
 * between zero and one, which also determines the floor when q is negative. */
function quotientFloor(p: bigint, q: bigint, rootFloor: bigint) {
  return floorDiv(p + rootFloor + (q < 0n ? 1n : 0n), q)
}

function* convergents(d: bigint, p: bigint, q: bigint): Generator<PellSolution> {
  const rootFloor = sqrtFloor(d)
  let xOlder = 0n, xOld = 1n
  let yOlder = 1n, yOld = 0n
  for (;;) {
    const a = quotientFloor(p, q, rootFloor)
    const x = a * xOld + xOlder
    const y = a * yOld + yOlder
    yield { x, y }
    xOlder = xOld
    xOld = x
    yOlder = yOld
    yOld = y
    p = a * q - p
    q = (d - p * p) / q
  }
}

/**
 * For ±1 use convergents of √d. For ±4 use (√d − r)/2, r ≡ D mod 2:
 * a primitive unit gives the reduced fraction ((t − ru)/2)/u.
 * Its error is 2/[u²(t/u + √d)], so Legendre's criterion applies.
 * The sole small exception (D,t,u) = (5,1,1) is the initial convergent 0/1.
 * A negative unit, if present, precedes the fundamental positive unit
 * because its square is positive. Thus a positive unit also ends a
 * fruitless negative search.
 */
function firstUnit(d: bigint, scale: bigint, r: bigint, sign: 1 | -1): PellSolution | null {
  checkRadicand(d)
  const positiveNorm = scale * scale
  for (const candidate of convergents(d, -r, scale)) {
    const x = scale * candidate.x + r * candidate.y
    const y = candidate.y
    const norm = x * x - d * y * y
    if (x <= 0n) continue
    if (norm === BigInt(sign) * positiveNorm) return { x, y }
    if (norm === positiveNorm) return null
  }
  throw new Error('Unexpected end of the continued fraction.')
}

/** Least positive solution of x² − d y² = sign, or null for insoluble −1. */
export function pell(d: bigint, sign?: 1): PellSolution
export function pell(d: bigint, sign: 1 | -1): PellSolution | null
export function pell(d: bigint, sign: 1 | -1 = 1): PellSolution | null {
  return firstUnit(d, 1n, 0n, sign)
}

/** Least positive solution of t² − D u² = 4·sign in the order of discriminant D. */
export function orderPell(d: bigint, sign?: 1): OrderUnit
export function orderPell(d: bigint, sign: 1 | -1): OrderUnit | null
export function orderPell(d: bigint, sign: 1 | -1 = 1): OrderUnit | null {
  const residue = mod(d, 4n)
  if (residue > 1n) throw new RangeError('An integral discriminant is 0 or 1 modulo 4.')
  const solution = firstUnit(d, 2n, residue, sign)
  return solution && { t: solution.x, u: solution.y }
}

export function automorphForUnit(f: Form, { t, u }: OrderUnit): Mat {
  const [a, b, c] = f
  if (t * t - discriminant(f) * u * u !== 4n || (t - b * u) % 2n !== 0n) {
    throw new RangeError('The supplied pair must be an integral norm-one unit for this form.')
  }
  return [(t - b * u) / 2n, -c * u, a * u, (t + b * u) / 2n]
}

/** Dividing out the content preserves the river and its shortest translation. */
export function automorph(f: Form): Mat {
  const primitive = primitivePart(f)
  return automorphForUnit(primitive, orderPell(discriminant(primitive)))
}

/** Eventually periodic regular continued fraction of (−b + √D)/(2a). */
export function rootContinuedFraction(f: Form): { preperiod: bigint[]; period: bigint[] } {
  const d = discriminant(f)
  checkRadicand(d)
  const rootFloor = sqrtFloor(d)
  let p = -f[1], q = 2n * f[0]
  const seen = new Map<string, number>()
  const terms: bigint[] = []
  for (;;) {
    const key = `${p},${q}`
    const start = seen.get(key)
    if (start !== undefined) {
      return { preperiod: terms.slice(0, start), period: terms.slice(start) }
    }
    seen.set(key, terms.length)
    const a = quotientFloor(p, q, rootFloor)
    terms.push(a)
    p = a * q - p
    q = (d - p * p) / q
  }
}
