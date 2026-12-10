import { describe, expect, it } from 'vitest'
import {
  abs, apply, content, det, discriminant, evaluate, gcd, inverse, transform,
  type Form, type Mat, type Vec,
} from '../src/math/core'
import {
  discriminantWitness, hasSolutions, representations, representedAtDiscriminant,
  valuesUpTo, type PrimitiveSolutions,
} from '../src/math/representations'
import { laxVector } from '../src/math/topology'

function isPrime(n: bigint): boolean {
  if (n < 2n) return false
  for (let i = 2n; i * i <= n; i++) if (n % i === 0n) return false
  return true
}

function directBox(f: Form, coordinateBound: bigint, valueBound: bigint) {
  const found = new Map<bigint, Set<string>>()
  for (let x = 0n; x <= coordinateBound; x++) {
    for (let y = -coordinateBound; y <= coordinateBound; y++) {
      if (x === 0n && y <= 0n || gcd(x, y) !== 1n) continue
      const value = evaluate(f, [x, y])
      if (abs(value) > valueBound) continue
      if (!found.has(value)) found.set(value, new Set())
      found.get(value)!.add([x, y].join(','))
    }
  }
  return found
}

function inBox([x,y]: Vec, limit: bigint) {
  return abs(x) <= limit && abs(y) <= limit
}

function facesInBox(s: PrimitiveSolutions, bound: bigint) {
  const result = new Set<string>()
  function add(v: Vec) {
    if (!inBox(v, bound)) return
    const key = laxVector(v).join(',')
    expect(result.has(key)).toBe(false)
    result.add(key)
  }
  if (s.kind === 'faces') {
    s.faces.forEach(add)
  } else if (s.kind === 'orbits') {
    const reverse = inverse(s.shift)
    for (const seed of s.faces) {
      add(seed)
      for (const move of [s.shift, reverse]) {
        let current = seed
        for (let k = 1; k <= 12; k++) {
          current = apply(move, current)
          add(current)
        }
      }
    }
  } else if (s.kind === 'line') {
    // Transform the original coordinate box back to bound the free parameter.
    const [,,r,t] = inverse(s.basis)
    const limit = (abs(r) + abs(t)) * bound
    for (let y = -limit; y <= limit; y++) {
      if (gcd(s.x, y) === 1n) add(apply(s.basis, [s.x, y]))
    }
  } else {
    for (let x = 0n; x <= bound; x++) {
      for (let y = -bound; y <= bound; y++) {
        if ((x > 0n || y > 0n) && gcd(x,y) === 1n) add([x,y])
      }
    }
  }
  return result
}

const squares: Form = [1n, 0n, 1n]

describe('primitive faces and scale factors', () => {
  it('finds the four primitive faces of value 25 and separates the two multiples of 5', () => {
    const result = representations(squares, 25n)
    expect(result.region.kind).toBe('well')
    expect(result.primitive.kind).toBe('faces')
    expect(facesInBox(result.primitive, 25n)).toEqual(new Set(['3,4','3,-4','4,3','4,-3']))
    expect(result.imprimitive.map(group => group.scale)).toEqual([5n])
    expect(result.imprimitive[0].primitiveValue).toBe(1n)
    expect(facesInBox(result.imprimitive[0].solutions, 25n)).toEqual(new Set(['1,0','0,1']))
  })

  it('verifies the sum-of-two-squares prime criterion through 500', () => {
    const table = new Set(valuesUpTo(squares, 500n).map(row => row.value))
    for (let p = 2n; p <= 500n; p++) {
      if (isPrime(p)) expect(table.has(p)).toBe(p === 2n || p % 4n === 1n)
    }
  })

  it('returns separate lake directions, every zero scale, and the origin', () => {
    const split = representations([1n, 0n, -1n], 0n)
    expect(facesInBox(split.primitive, 5n)).toEqual(new Set(['1,1','1,-1']))
    expect(split.allZeroScales).toBe(true)
    expect(split.includesOrigin).toBe(true)
    expect(representations(squares, 0n)).toMatchObject({
      primitive: {kind: 'faces', faces: []}, allZeroScales: false, includesOrigin: true,
    })
    expect(representations([0n,0n,0n], 0n).primitive).toEqual({kind: 'all-primitive'})
  })

  it('separates imprimitive rays from primitive affine families on a semidefinite form', () => {
    const f: Form = [-2n, 4n, -2n]
    const result = representations(f, -8n)
    expect(result.primitive.kind).toBe('line')
    expect(result.imprimitive.map(row => row.scale)).toEqual([2n])
    const brute = directBox(f, 12n, 8n)
    expect(facesInBox(result.primitive, 12n)).toEqual(brute.get(-8n))
    expect(facesInBox(result.imprimitive[0].solutions, 12n)).toEqual(brute.get(-2n))
    expect(facesInBox(representations(f, 0n).primitive, 12n)).toEqual(new Set(['1,1']))
    expect(hasSolutions(representations(f, -6n).primitive)).toBe(false)
    expect(hasSolutions(representations(f, 8n).primitive)).toBe(false)
  })

  it('uses a bounded river period for the negative Pell example at 61', () => {
    const f: Form = [1n, 0n, -61n]
    const {primitive, region} = representations(f, -1n)
    expect(region.kind).toBe('river')
    if (primitive.kind !== 'orbits') throw new Error('Expected river orbits.')
    expect(primitive.faces).toHaveLength(1)
    expect(evaluate(f, primitive.faces[0])).toBe(-1n)
    expect(facesInBox(primitive, 30_000n)).toContain('29718,3805')
    expect(det(primitive.shift)).toBe(1n)
    expect(transform(f, primitive.shift)).toEqual(f)
  })

  it('agrees with an independent lattice-box search including every signed value and orbit', () => {
    const examples: Form[] = [
      [1n,0n,1n], [2n,2n,3n], [-1n,-1n,-4n], [2n,0n,2n],
      [1n,0n,-2n], [2n,2n,-3n], [-3n,4n,1n], [3n,7n,-2n], [4n,0n,-8n],
      [0n,1n,0n], [1n,0n,-1n], [1n,4n,0n], [0n,-6n,0n],
      [1n,0n,0n], [-2n,4n,-2n], [0n,0n,0n],
    ]
    const m: Mat = [2n,1n,1n,1n]
    for (const original of examples) {
      for (const f of [original, transform(original,m)]) {
        const expected = directBox(f, 12n, 35n)
        const rows = valuesUpTo(f, 35n)
        for (const {value, solutions} of rows) {
          const actual = facesInBox(solutions, 12n)
          expect(actual, f + ' at ' + value).toEqual(expected.get(value) ?? new Set())
          expect(facesInBox(representations(f, value).primitive, 12n)).toEqual(actual)
          expected.delete(value)
        }
        expect(expected.size).toBe(0)
      }
    }
    expect(() => valuesUpTo(squares, -1n)).toThrow(RangeError)
  })

  it('keeps the original coordinates for shears beyond Number precision', () => {
    const shear = 10n ** 25n
    const f = transform(squares, [1n, shear, 0n, 1n])
    const {primitive} = representations(f, 1n)
    if (primitive.kind !== 'faces') throw new Error('Expected finite faces.')
    expect(primitive.faces).toContainEqual([1n,0n])
    expect(primitive.faces).toContainEqual([shear,-1n])
    expect(primitive.faces.every(v => evaluate(f,v) === 1n)).toBe(true)
  })

  it('removes the content before enumerating divisors of a split form', () => {
    const c = 10n ** 40n
    const split: Form = [0n,c,0n]
    expect(representations(split,c).primitive).toEqual({ kind: 'faces', faces: [[1n,1n]] })
    expect(valuesUpTo(split,c).map(row => row.value)).toEqual([-c,0n,c])
    expect(valuesUpTo([0n,0n,0n],c)).toEqual([{ value: 0n, solutions: {kind:'all-primitive'} }])
    expect(hasSolutions(representations([0n,0n,0n],c).primitive)).toBe(false)
  })
})

describe('representation at a discriminant', () => {
  it('distinguishes the prime residue classes of the two forms of discriminant −20', () => {
    for (let p = 3n; p < 250n; p += 2n) {
      if (p === 5n || !isPrime(p)) continue
      const first = hasSolutions(representations([1n,0n,5n], p).primitive)
      const second = hasSolutions(representations([2n,2n,3n], p).primitive)
      expect(first).toBe([1n,9n].includes(p % 20n))
      expect(second).toBe([3n,7n].includes(p % 20n))
      const witness = discriminantWitness(-20n,p,true)
      expect(Boolean(witness)).toBe(first || second)
      if (witness) {
        expect(evaluate(witness, [1n,0n])).toBe(p)
        expect(discriminant(witness)).toBe(-20n)
        expect(content(witness)).toBe(1n)
      }
    }
  })

  it('distinguishes primitive vectors, primitive forms, and zero at the origin', () => {
    expect(discriminantWitness(-4n, 4n, true)).toBeNull()
    const scaled = representedAtDiscriminant(-4n, 4n, true)!
    expect(scaled.vector).toEqual([2n,0n])
    expect(evaluate(scaled.form, scaled.vector)).toBe(4n)
    expect(discriminantWitness(-36n, 3n, true)).toBeNull()
    expect(content(discriminantWitness(-36n, 3n)!)).toBe(3n)
    expect(discriminantWitness(9n, 0n)).toEqual([0n,3n,1n])
    expect(discriminantWitness(-7n, 0n)).toBeNull()
    expect(representedAtDiscriminant(-7n, 0n)!.vector).toEqual([0n,0n])
    expect(representedAtDiscriminant(2n, 0n)).toBeNull()
  })
})
