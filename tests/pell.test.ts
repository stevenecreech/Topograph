import { describe, expect, it } from 'vitest'
import { det, discriminant, isSquare, sqrtFloor, transform, type Form } from '../src/math/core'
import { automorph, automorphForUnit, orderPell, pell, rootContinuedFraction } from '../src/math/pell'
import { riverPeriod } from '../src/math/reduction'

describe('continued fractions, Pell equations and automorphs', () => {
  it('gets the fundamental solutions of both classical equations for 61', () => {
    expect(pell(61n)).toEqual({ x: 1766319049n, y: 226153980n })
    expect(pell(61n, -1)).toEqual({ x: 29718n, y: 3805n })
    expect(pell(3n, -1)).toBeNull()
  })

  it('distinguishes the orders of discriminants 61 and 244', () => {
    expect(orderPell(61n)).toEqual({ t: 1523n, u: 195n })
    expect(orderPell(61n, -1)).toEqual({ t: 39n, u: 5n })
    expect(orderPell(244n)).toEqual({ t: 3532638098n, u: 226153980n })
    expect(orderPell(244n, -1)).toEqual({ t: 59436n, u: 3805n })
    expect(orderPell(5n, -1)).toEqual({ t: 1n, u: 1n })
    expect(orderPell(12n, -1)).toBeNull()
  })

  it('matches direct bounded searches of both norm equations', () => {
    for (let d = 5n; d <= 300n; d++) {
      if (d % 4n > 1n || isSquare(d)) continue
      for (const sign of [1, -1] as const) {
        const found = orderPell(d, sign)
        let first = null
        for (let u = 1n; u <= 300n; u++) {
          const square = d * u * u + 4n * BigInt(sign)
          const t = sqrtFloor(square)
          if (t * t === square) {
            first = { t, u }
            break
          }
        }
        if (first || (found && found.u <= 300n)) expect(found).toEqual(first)
        if (found) expect(found.t ** 2n - d * found.u ** 2n).toBe(4n * BigInt(sign))
      }
    }
  })

  it('fixes each form with determinant one, including imprimitive forms', () => {
    for (let a = 1n; a <= 8n; a++) {
      for (let b = -4n; b <= 4n; b++) {
        for (let c = -9n; c < 0n; c++) {
          const f: Form = [a, b, c]
          if (isSquare(discriminant(f))) continue
          for (const m of [automorph(f), automorphForUnit(f, orderPell(discriminant(f)))]) {
            expect(det(m)).toBe(1n)
            expect(transform(f, m)).toEqual(f)
          }
        }
      }
    }
    // Forcing the larger discriminant here would skip the shortest translation.
    expect(automorph([3n, 0n, -6n])).toEqual(automorph([1n, 0n, -2n]))
  })

  it('retains a preperiod, nontrivial periodic blocks and negative roots', () => {
    expect(rootContinuedFraction([1n, 0n, -61n])).toEqual({
      preperiod: [7n], period: [1n, 4n, 3n, 1n, 2n, 2n, 1n, 3n, 4n, 1n, 14n],
    })
    expect(rootContinuedFraction([1n, -1n, -1n])).toEqual({ preperiod: [], period: [1n] })
    expect(rootContinuedFraction([-1n, 0n, 2n])).toEqual({ preperiod: [-2n, 1n, 1n], period: [2n] })
  })

  it('recovers the same translation and continued-fraction digits from a river walk', () => {
    for (let a = -4n; a <= 4n; a++) {
      for (let b = -6n; b <= 6n; b++) {
        for (let c = -4n; c <= 4n; c++) {
          const f: Form = [a, b, c]
          const d = discriminant(f)
          if (d < 1n || isSquare(d)) continue
          const { edges, automorph: riverShift } = riverPeriod(f)
          expect(riverShift).toEqual(automorph(f))

          // Start at a turn change so the initial and final runs are complete.
          const turns = edges.map(edge => edge.turn)
          const cut = turns.findIndex((turn, i) => turn !== turns[(i + turns.length - 1) % turns.length])
          const rotated = turns.slice(cut).concat(turns.slice(0, cut))
          const lengths: bigint[] = []
          for (let i = 0; i < rotated.length; i++) {
            if (rotated[i] !== rotated[i - 1]) lengths.push(1n)
            else lengths[lengths.length - 1]++
          }
          const { period } = rootContinuedFraction(f)
          // An odd digit period swaps L and R and needs two copies to restore orientation.
          const expected = period.length % 2 ? period.concat(period) : period
          expect(lengths.length).toBe(expected.length)
          expect(expected.some((_, k) => lengths.every((v, i) => v === expected[(i + k) % expected.length]))).toBe(true)
        }
      }
    }
  })

  it('rejects square radicands, invalid discriminants and invalid units', () => {
    expect(() => pell(0n)).toThrow(RangeError)
    expect(() => pell(9n)).toThrow(RangeError)
    expect(() => orderPell(7n)).toThrow(RangeError)
    expect(() => automorphForUnit([1n, 0n, -2n], { t: 1n, u: 1n })).toThrow(RangeError)
  })
})
