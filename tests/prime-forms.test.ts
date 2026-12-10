import { describe, expect, it } from 'vitest'
import { apply, det, evaluate, gcd, transform, type Form } from '../src/math/core'
import { primeClassTable, primeRepresentations } from '../src/math/prime-forms'
import { crossEdge, descend, faces, SIDES, vertexKey } from '../src/math/topology'

describe('prime forms and their local conditions', () => {
  it('separates the two classes for n = 5 and groups the three classes for n = 23', () => {
    const five = primeClassTable(5n)
    expect(five.classNumber).toBe(2n)
    expect(five.groups.map(g => [g.modulus, g.residues, g.forms])).toEqual([
      [20n, [1n,9n], [[1n,0n,5n]]],
      [20n, [3n,7n], [[2n,2n,3n]]],
    ])
    const shared = primeClassTable(23n)
    expect(shared.groups).toHaveLength(1)
    expect(shared.groups[0].forms).toEqual([[1n,0n,23n],[3n,-2n,8n],[3n,2n,8n]])
    expect(primeRepresentations(23n,3n).matches.map(m => m.form)).toEqual(expect.arrayContaining([[3n,-2n,8n],[3n,2n,8n]]))
    expect(primeRepresentations(23n,59n).matches.map(m => m.form)).toEqual([[1n,0n,23n]])
  })

  it('agrees with exhaustive unit residues modulo the discriminant, including nonfundamental orders', () => {
    for (const n of [1n,2n,3n,4n,5n,8n,9n,14n,16n,18n,21n,23n,25n,32n,35n]) {
      const table = primeClassTable(n)
      const d = -table.d
      for (const group of table.groups) for (const f of group.forms) {
        const direct = new Set<bigint>()
        for (let x=0n; x<d; x++) for (let y=0n; y<d; y++) direct.add(evaluate(f,[x,y]) % d)
        for (let r=1n; r<d; r++) {
          if (gcd(r,d)===1n) expect(group.residues.includes(r % group.modulus)).toBe(direct.has(r))
        }
      }
    }
  })

  it('distinguishes an inert prime and the separate cases at primes dividing 2n', () => {
    expect(primeRepresentations(5n,11n)).toEqual({ roots:[], matches:[] })
    expect(primeRepresentations(5n,2n).matches[0].form).toEqual([2n,2n,3n])
    expect(primeRepresentations(5n,5n).matches[0].form).toEqual([1n,0n,5n])
    expect(primeRepresentations(1n,2n).matches[0].form).toEqual([1n,0n,1n])
    expect(primeRepresentations(3n,2n)).toEqual({ roots:[1n], matches:[] })
    expect(primeRepresentations(9n,3n)).toEqual({ roots:[0n], matches:[] })
  })

  it('agrees with direct evaluation for all primes through 97 and n through 40', () => {
    const primes = [2n,3n,5n,7n,11n,13n,17n,19n,23n,29n,31n,37n,41n,43n,47n,53n,59n,61n,67n,71n,73n,79n,83n,89n,97n]
    for (let n=1n; n<=40n; n++) {
      const table = primeClassTable(n)
      const expected = new Map<bigint, Form[]>()
      for (const group of table.groups) for (const f of group.forms) {
        const values = new Set<bigint>()
        // A reduced form satisfies f(x,y) ≥ a(x²+y²)/2, so this box suffices.
        for (let x=0n; x<=14n; x++) for (let y=-14n; y<=14n; y++) values.add(evaluate(f,[x,y]))
        for (const p of primes.filter(p => values.has(p))) {
          expected.set(p,[...(expected.get(p) ?? []),f])
          if (2n*n % p) expect(group.residues).toContain(p % group.modulus)
        }
      }
      for (const p of primes) {
        const { matches } = primeRepresentations(n,p)
        expect(matches.map(m => m.form.toString()).sort()).toEqual((expected.get(p) ?? []).map(String).sort())
        for (const m of matches) {
          expect(evaluate(m.form,m.vector)).toBe(p)
          expect(apply(m.matrix,[1n,0n])).toEqual(m.vector)
          expect(det(m.matrix)).toBe(1n)
          expect(transform(m.form,m.matrix)).toEqual(m.candidate)
        }
      }
    }
  })

  it('walks from the well by adjacent superbases until the witnessing face is first reached', () => {
    for (const [n,p] of [[5n,29n],[23n,59n],[1n,9973n],[1250n,1259n],[5n,2n]]) {
      for (const {form, walk, vector} of primeRepresentations(n,p).matches) {
        expect(descend(form,walk[0]).steps).toBe(0n)
        for (let i=1; i<walk.length; i++) {
          const previous = walk[i-1]
          expect(SIDES.map(s => vertexKey(crossEdge(previous,s)))).toContain(vertexKey(walk[i]))
          expect(faces(previous)).not.toContainEqual(vector)
        }
        expect(faces(walk[walk.length-1])).toContainEqual(vector)
      }
    }
    expect(primeRepresentations(5n,29n).matches[0].walk.length).toBeGreaterThan(1)
  })

  it('validates the positive definite range and prime input', () => {
    for (const n of [0n,-1n,1251n]) expect(() => primeClassTable(n)).toThrow()
    for (const p of [-3n,0n,1n,9n,10000n,10007n]) expect(() => primeRepresentations(5n,p)).toThrow()
    expect(primeClassTable(1250n).d).toBe(-5000n)
  })
})
