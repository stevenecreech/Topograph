import { describe, expect, it } from 'vitest'
import {
  type Form, type Mat, ID, abs, content, det, discriminant, evaluate,
  gcd, inverse, mul, sqrtFloor, transform,
} from '../src/math/core'
import {
  classNumbers, enumerateClasses, equivalence, groupReflectedClasses, isAmbiguous, isotropicVectors, primitiveRiverForms,
  reduceForm, riverPeriod, splitRiver,
} from '../src/math/reduction'

describe('positive definite classes', () => {
  it('recovers the six reference class lists and counts', () => {
    expect(enumerateClasses(-20n)).toEqual([[1n, 0n, 5n], [2n, 2n, 3n]])
    expect(enumerateClasses(-23n)).toHaveLength(3)
    expect(enumerateClasses(-47n)).toHaveLength(5)
    expect(enumerateClasses(-56n)).toEqual([
      [1n, 0n, 14n], [2n, 0n, 7n], [3n, -2n, 5n], [3n, 2n, 5n],
    ])
    expect(enumerateClasses(-71n)).toHaveLength(7)
    expect(enumerateClasses(-84n)).toEqual([
      [1n, 0n, 21n], [2n, 2n, 11n], [3n, 0n, 7n], [5n, 4n, 5n],
    ])
  })

  it('counts independent triples by discriminant through −1000', () => {
    // Count triples directly, without solving for c from a specified D.
    const counts = new Map<bigint, number>()
    for (let a = 1n; a * a <= 1000n; a++) {
      for (let c = a; 4n * a * c - a * a <= 1000n; c++) {
        for (let b = -a; b <= a; b++) {
          if ((b === -a || a === c) && b < 0n) continue
          if (gcd(a, gcd(b, c)) !== 1n) continue
          const d = b * b - 4n * a * c
          counts.set(d, (counts.get(d) ?? 0) + 1)
        }
      }
    }
    const ones: bigint[] = []
    for (let d = -1n; d >= -1000n; d--) {
      const count = enumerateClasses(d).length
      expect(count, String(d)).toBe(counts.get(d) ?? 0)
      if (count === 1 && d >= -200n) ones.push(d)
    }
    expect(ones).toEqual([-3n, -4n, -7n, -8n, -11n, -12n, -16n, -19n, -27n, -28n, -43n, -67n, -163n])
  })
})

// Independent Gauss reduction for indefinite discriminants. Its states have
// b>0 and alternate the sign of a. A single rho step can span many river edges.
function bruteGaussCycles(d: bigint): number {
  const floorRoot = sqrtFloor(d)
  const reduced = new Map<string, Form>()
  for (let a = -floorRoot; a <= floorRoot; a++) {
    if (!a) continue
    for (let b = 1n; b <= floorRoot; b++) {
      const lower = 2n * abs(a) - b
      const upper = 2n * abs(a) + b
      if ((lower > 0n && lower ** 2n >= d) || upper ** 2n <= d) continue
      if ((b * b - d) % (4n * a)) continue
      const f: Form = [a, b, (b * b - d) / (4n * a)]
      if (content(f) === 1n) reduced.set(String(f), f)
    }
  }
  let count = 0
  while (reduced.size) {
    const first: Form = reduced.values().next().value!
    let state = first
    do {
      if (!reduced.delete(String(state))) throw new Error('Invalid rho cycle at ' + state)
      const [a, b, c]: Form = state
      const q: bigint = (c > 0n ? 1n : -1n) * ((floorRoot + b) / (2n * abs(c)))
      state = [c, -b + 2n * c * q, a - b * q + c * q * q]
    } while (String(state) !== String(first))
    count++
  }
  return count
}

describe('periodic rivers and narrow classes', () => {
  it('accounts for each primitive river triple exactly once in the listed periods', () => {
    for (const d of [5n, 12n, 60n, 96n, 229n, 5000n]) {
      const candidates = [...primitiveRiverForms(d)].map(String).sort()
      const cycles = enumerateClasses(d).flatMap(f => riverPeriod(f).edges.map(edge => String(edge.form))).sort()
      expect(candidates).toEqual(cycles)
      expect(new Set(cycles).size).toBe(candidates.length)
    }
  })
  it('counts proper classes independently for every nonsquare D through 500', () => {
    for (let d = 2n; d <= 500n; d++) {
      if (d % 4n > 1n || sqrtFloor(d) ** 2n === d) continue
      expect(enumerateClasses(d).length, String(d)).toBe(bruteGaussCycles(d))
    }
    for (const [d, count] of [[5, 1], [8, 1], [13, 1], [12, 2], [40, 2], [60, 4]]) {
      expect(enumerateClasses(BigInt(d))).toHaveLength(count)
    }
    expect(equivalence([1n, 0n, -3n], [-1n, 0n, 3n]).kind).toBe('none')
  })

  it('aligns the recorded turns, basis columns and first repeated form', () => {
    const f: Form = [1n, 0n, -61n]
    const { edges, automorph } = riverPeriod(f)
    expect(new Set(edges.map(edge => String(edge.form))).size).toBe(edges.length)
    edges.forEach(({ form, matrix, turn }, i) => {
      expect(transform(f, matrix)).toEqual(form)
      expect(det(matrix)).toBe(1n)
      expect(form[0] > 0n && form[2] < 0n).toBe(true)
      const change: Mat = turn === 'L' ? [1n, 0n, 1n, 1n] : [1n, 1n, 0n, 1n]
      const next = mul(matrix, change)
      if (i + 1 < edges.length) expect(next).toEqual(edges[i + 1].matrix)
      else expect(mul(next, inverse(edges[0].matrix))).toEqual(automorph)
    })
    expect(automorph).toEqual([1766319049n, 61n * 226153980n, 226153980n, 1766319049n])
    expect(transform(f, automorph)).toEqual(f)
    expect(det(automorph)).toBe(1n)
    expect(riverPeriod([2n, 0n, -122n]).automorph).toEqual(automorph)
    expect(() => riverPeriod([1n, 0n, -4n])).toThrow()
  })

  it('distinguishes narrow from ordinary class numbers using the norm of a unit', () => {
    for (const [d, narrow, ordinary, unit] of [
      [5n, 1n, 1n, true], [12n, 2n, 1n, false], [40n, 2n, 2n, true],
      [60n, 4n, 2n, false], [-23n, 3n, 3n, null],
    ] as const) {
      expect(classNumbers(d)).toMatchObject({ narrow, ordinary, negativeNormUnit: unit })
    }
    expect(() => classNumbers(9n)).toThrow()
    expect(() => classNumbers(-2n)).toThrow()
  })
})

function boundedSL(bound: number): Mat[] {
  const result: Mat[] = []
  for (let p = -bound; p <= bound; p++) {
    for (let q = -bound; q <= bound; q++) {
      for (let r = -bound; r <= bound; r++) {
        for (let s = -bound; s <= bound; s++) {
          if (p * s - q * r === 1) result.push([BigInt(p), BigInt(q), BigInt(r), BigInt(s)])
        }
      }
    }
  }
  return result
}

describe('split and singular forms', () => {
  it('brute-forces existence and uniqueness of the oriented split normal form in a coefficient box', () => {
    // |a|, |b|, |c| ≤ 5 implies D ≤ 125. Generate orbits of all candidate
    // normal forms by bounded determinant-one matrices independently of reduction.
    const reference = new Map<string, Form>()
    const matrices = boundedSL(12)
    for (let n = 1n; n * n <= 125n; n++) {
      for (let k = 0n; k < n; k++) {
        const normal: Form = [k, n, 0n]
        for (const m of matrices) {
          const f = transform(normal, m)
          if (f.some(value => abs(value) > 5n)) continue
          const prior = reference.get(String(f))
          if (prior && prior[0] !== k) throw new Error('Two distinct normal forms for ' + f)
          reference.set(String(f), normal)
        }
      }
    }
    for (let a = -5n; a <= 5n; a++) {
      for (let b = -5n; b <= 5n; b++) {
        for (let c = -5n; c <= 5n; c++) {
          const f: Form = [a, b, c], d = discriminant(f)
          if (d <= 0n || sqrtFloor(d) ** 2n !== d) continue
          const expected = reference.get(String(f))
          expect(expected, String(f)).toBeDefined()
          const reduced = reduceForm(f)
          expect(reduced.form).toEqual(expected)
          expect(transform(f, reduced.matrix)).toEqual(expected)
          expect(det(reduced.matrix)).toBe(1n)
          const directions = isotropicVectors(f)
          expect(directions).toHaveLength(2)
          expect(directions.every(v => evaluate(f, v) === 0n && gcd(...v) === 1n)).toBe(true)
        }
      }
    }
    expect(enumerateClasses(16n)).toEqual([[1n, 4n, 0n], [3n, 4n, 0n]])
  })

  it('handles the zero form and signed multiples of a square', () => {
    expect(reduceForm([0n, 0n, 0n]).form).toEqual([0n, 0n, 0n])
    expect(() => isotropicVectors([0n, 0n, 0n])).toThrow()
    expect(() => enumerateClasses(0n)).toThrow()
    for (const k of [-7n, 3n]) {
      const f: Form = [4n * k, -20n * k, 25n * k]
      expect(isotropicVectors(f)).toEqual([[5n, 2n]])
      const reduced = reduceForm(f)
      expect(reduced.form).toEqual([k, 0n, 0n])
      expect(transform(f, reduced.matrix)).toEqual(reduced.form)
    }
  })

  it('traces every mixed-sign edge between distinct rational lakes', () => {
    const basis: Mat = [13n, 8n, 8n, 5n]
    for (let n = 1n; n <= 16n; n++) {
      for (let a = 0n; a < n; a++) {
        const f = transform([a, n, 0n], basis)
        const { lakes, edges } = splitRiver(f)
        expect(new Set(lakes.map(String))).toEqual(new Set(isotropicVectors(f).map(String)))
        if (a === 0n) {
          expect(edges).toHaveLength(0)
          expect(abs(lakes[0][0] * lakes[1][1] - lakes[0][1] * lakes[1][0])).toBe(1n)
          continue
        }
        expect(edges.length).toBeGreaterThan(0)
        for (const [i, { matrix, form: [p, h, q], turn }] of edges.entries()) {
          expect(transform(f, matrix)).toEqual([p, h, q])
          expect(p > 0n && q < 0n).toBe(true)
          if (i === 0) expect(p - h + q).toBe(0n)
          if (i === edges.length - 1) {
            expect(p + h + q).toBe(0n)
            expect(turn).toBeNull()
          } else {
            const next: Mat = turn === 'L' ? [1n, 0n, 1n, 1n] : [1n, 1n, 0n, 1n]
            expect(edges[i + 1].matrix).toEqual(mul(matrix, next))
          }
        }
      }
    }
  })
})

describe('equivalence witnesses', () => {
  it('groups the proper representatives into fixed classes and pairs exchanged by reflection', () => {
    for (const [d, count] of [[-23n,2],[-84n,4],[12n,2],[25n,3]] as const) {
      const classes = enumerateClasses(d)
      const groups = groupReflectedClasses(classes)
      expect(groups).toHaveLength(count)
      expect(groups.flat().map(String).sort()).toEqual(classes.map(String).sort())
      for (const [f,g] of groups) {
        if (g) expect(equivalence(f,g).kind).toBe('improper')
        else expect(isAmbiguous(f)).toBe(true)
      }
    }
    expect(classNumbers(12n).ordinary).toBe(1n)
  })
  it('distinguishes proper classes, reflections and ambiguity', () => {
    const f: Form = [2n, 1n, 3n]
    expect(equivalence(f, [2n, -1n, 3n]).kind).toBe('improper')
    expect(isAmbiguous(f)).toBe(false)
    expect(isAmbiguous([1n, 1n, 6n])).toBe(true)
    expect(equivalence(f, [1n, 1n, 6n]).kind).toBe('none')
    expect(equivalence(f, [1n, 0n, 1n]).kind).toBe('none')
    expect(equivalence([1n, 0n, 1n], [-1n, 0n, -1n]).kind).toBe('none')
    expect(equivalence([2n, 0n, 2n], [1n, 0n, 4n]).kind).toBe('none')
  })

  it('certifies 1,000 reproducible GL₂ and SL₂ examples across every type', () => {
    let seed = 1210707
    function sample(max: number) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return Math.floor(seed * max / 4294967296)
    }
    for (let i = 0; i < 1000; i++) {
      const coefficient = () => BigInt(sample(19) - 9)
      const f: Form = [coefficient(), coefficient(), coefficient()]
      let m: Mat = ID
      for (let j = 0; j < 7; j++) {
        const shift = BigInt(sample(9) - 4)
        const step: Mat = sample(2) ? [1n, shift, 0n, 1n] : [1n, 0n, shift, 1n]
        m = mul(m, step)
      }
      if (i % 2) m = mul(m, [-1n, 0n, 0n, 1n])
      const g = transform(f, m)
      const answer = equivalence(f, g)
      if (answer.kind === 'none') throw new Error('Missed equivalence for ' + f + ' and ' + g)
      expect(det(answer.matrix)).toBe(answer.kind === 'proper' ? 1n : -1n)
      expect(transform(f, answer.matrix)).toEqual(g)
      if (det(m) === 1n) expect(answer.kind).toBe('proper')
      const reduced = reduceForm(g)
      for (const step of reduced.path) {
        expect(det(step.matrix)).toBe(1n)
        expect(transform(g, step.matrix)).toEqual(step.form)
      }
    }
  })
})
