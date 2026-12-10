/** A form a·x² + b·xy + c·y², in that order. */
export type Form = readonly [bigint, bigint, bigint]
export type Vec = readonly [bigint, bigint]
/** Row-major matrix [p,q,r,s]. Its columns are the new basis vectors. */
export type Mat = readonly [bigint, bigint, bigint, bigint]
export const ID: Mat = [1n, 0n, 0n, 1n]

export function abs(n: bigint): bigint {
  return n < 0n ? -n : n
}

export function gcd(a: bigint, b: bigint): bigint {
  a = abs(a)
  b = abs(b)
  while (b !== 0n) [a, b] = [b, a % b]
  return a
}

/** Returns [g,x,y] with g = gcd(a,b) = ax + by, including signed inputs. */
export function bezout(a: bigint, b: bigint): readonly [bigint, bigint, bigint] {
  let r = abs(a), nextR = abs(b)
  let x = 1n, nextX = 0n
  let y = 0n, nextY = 1n
  while (nextR !== 0n) {
    const q = r / nextR
    ;[r, nextR] = [nextR, r - q * nextR]
    ;[x, nextX] = [nextX, x - q * nextX]
    ;[y, nextY] = [nextY, y - q * nextY]
  }
  return [r, a < 0n ? -x : x, b < 0n ? -y : y]
}

export function mod(a: bigint, modulus: bigint): bigint {
  if (modulus <= 0n) throw new RangeError('The modulus must be positive.')
  const remainder = a % modulus
  return remainder < 0n ? remainder + modulus : remainder
}

export function floorDiv(a: bigint, b: bigint): bigint {
  const q = a / b
  return a % b !== 0n && (a < 0n) !== (b < 0n) ? q - 1n : q
}

export function sqrtFloor(n: bigint): bigint {
  if (n < 0n) throw new RangeError('An integer square root requires a nonnegative input.')
  if (n < 2n) return n
  // Start above the root so integer Newton iteration decreases to the floor.
  const bits = n.toString(2).length
  let root = 1n << BigInt(Math.ceil(bits / 2))
  for (;;) {
    const next = (root + n / root) / 2n
    if (next >= root) return root
    root = next
  }
}

export function isSquare(n: bigint): boolean {
  return n >= 0n && sqrtFloor(n) ** 2n === n
}

export function evaluate([a, b, c]: Form, [x, y]: Vec): bigint {
  return a * x * x + b * x * y + c * y * y
}

export function bilinear([a, b, c]: Form, [x, y]: Vec, [u, v]: Vec): bigint {
  return 2n * (a * x * u + c * y * v) + b * (x * v + u * y)
}

export function discriminant([a, b, c]: Form): bigint {
  return b * b - 4n * a * c
}

export function content([a, b, c]: Form): bigint {
  return gcd(gcd(a, b), c)
}

export function primitivePart(f: Form): Form {
  const k = content(f)
  if (k === 0n) return f
  return [f[0] / k, f[1] / k, f[2] / k]
}

export function formType(f: Form) {
  const d = discriminant(f)
  if (d < 0n) return f[0] > 0n ? 'positive definite' : 'negative definite'
  if (d > 0n) return isSquare(d) ? 'split' : 'indefinite nonsquare'
  return content(f) === 0n ? 'zero' : 'semidefinite'
}

export function det([p, q, r, s]: Mat): bigint {
  return p * s - q * r
}

export function apply([p, q, r, s]: Mat, [x, y]: Vec): Vec {
  return [p * x + q * y, r * x + s * y]
}

export function mul([a, b, c, d]: Mat, [p, q, r, s]: Mat): Mat {
  return [a * p + b * r, a * q + b * s, c * p + d * r, c * q + d * s]
}

export function inverse(m: Mat): Mat {
  const sign = det(m)
  if (abs(sign) !== 1n) throw new RangeError('Expected a unimodular change of basis.')
  const [p, q, r, s] = m
  return [sign * s, -sign * q, -sign * r, sign * p]
}

/** The pullback f ∘ M, valid for any integral matrix. */
export function transform(f: Form, [p, q, r, s]: Mat): Form {
  const u: Vec = [p, r], v: Vec = [q, s]
  return [evaluate(f, u), bilinear(f, u, v), evaluate(f, v)]
}
