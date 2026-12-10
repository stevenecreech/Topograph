import { describe, expect, it } from 'vitest'
import {
  ID, apply, bezout, bilinear, content, det, discriminant, evaluate, floorDiv,
  formType, gcd, inverse, isSquare, mod, mul, primitivePart, sqrtFloor,
  transform, type Form, type Mat, type Vec,
} from '../src/math/core'

describe('integer arithmetic and basis conventions', () => {
  it('takes exact square roots beyond the floating-point range', () => {
    const a = 10n ** 400n + 17n
    expect(sqrtFloor(a * a - 1n)).toBe(a - 1n)
    expect(sqrtFloor(a * a)).toBe(a)
    expect(sqrtFloor(a * a + 1n)).toBe(a)
    expect(isSquare(-4n)).toBe(false)
    expect(isSquare(0n)).toBe(true)
    expect(() => sqrtFloor(-1n)).toThrow(RangeError)
  })

  it('returns signed Bézout coefficients and mathematical floors', () => {
    for (let a = -13n; a <= 13n; a++) {
      for (let b = -13n; b <= 13n; b++) {
        const [g, x, y] = bezout(a, b)
        expect(a * x + b * y).toBe(g)
        expect(g).toBe(gcd(a, b))
        if (b === 0n) continue
        expect(floorDiv(a, b)).toBe(BigInt(Math.floor(Number(a) / Number(b))))
        if (b > 0n) expect(mod(a, b)).toBe(a - floorDiv(a, b) * b)
      }
    }
  })

  it('pulls forms back using matrix columns in either orientation', () => {
    const f: Form = [9n, -7n, 11n]
    const v: Vec = [15n, -4n]
    const g: Mat = [1234567890123456789n, -1n, 1n, 0n]
    const mirror: Mat = [0n, 1n, 1n, 0n]
    for (const m of [g, mul(g, mirror)]) {
      const next = transform(f, m)
      expect(evaluate(next, v)).toBe(evaluate(f, apply(m, v)))
      expect(discriminant(next)).toBe(discriminant(f))
      expect(mul(m, inverse(m))).toEqual(ID)
      expect(transform(next, inverse(m))).toEqual(f)
    }
    expect(det(mirror)).toBe(-1n)
    expect(bilinear(f, v, v)).toBe(2n * evaluate(f, v))
    expect(() => inverse([2n, 0n, 0n, 1n])).toThrow(RangeError)
  })

  it('recognizes each geometric type and keeps the sign of a primitive part', () => {
    expect(formType([1n, 5n, 7n])).toBe('positive definite')
    expect(formType([-1n, -5n, -7n])).toBe('negative definite')
    expect(formType([1n, 0n, -2n])).toBe('indefinite nonsquare')
    expect(formType([0n, 1n, 0n])).toBe('split')
    expect(formType([0n, 0n, -4n])).toBe('semidefinite')
    expect(formType([0n, 0n, 0n])).toBe('zero')
    expect(content([-6n, 15n, -9n])).toBe(3n)
    expect(primitivePart([-6n, 15n, -9n])).toEqual([-2n, 5n, -3n])
  })
})
