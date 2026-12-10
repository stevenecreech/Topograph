import { assert, describe, expect, it } from 'vitest'
import { abs, bilinear, det, evaluate, gcd, ID, transform, type Form, type Mat, type Vec } from '../src/math/core'
import {
  boundaryAt, crossEdge, descend, edgeAt, faceAddress, faceFromAddress, faces, laxVector,
  SIDES, vertexKey, vertexRule, walkSubtree, walkToFace, type Side,
} from '../src/math/topology'

function seededRandom(seed: number) {
  let state = seed >>> 0
  return (limit: number) => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) % limit
  }
}

function randomVertex(random: (limit: number) => number, depth: number) {
  let basis = ID
  for (let i = 0; i < depth; i++) basis = crossEdge(basis, random(i === 0 ? 3 : 2) as Side)
  return basis
}

describe('lax superbases and their face addresses', () => {
  it('reaches each lax primitive vector in the coordinate box of radius 50 exactly once', () => {
    const limit = 50n
    const expected = new Set<string>()
    for (let x = -limit; x <= limit; x++) {
      for (let y = -limit; y <= limit; y++) {
        if (gcd(x, y) !== 1n) continue
        const v = laxVector([x, y])
        expected.add(v.join(','))
        assert.deepEqual(faceFromAddress(faceAddress([x, y])), v)
      }
    }

    const actual = new Set(faces(ID).map(v => v.join(',')))
    const pending = SIDES.map(side => crossEdge(ID, side))
    while (pending.length) {
      const basis = pending.pop()!
      const v = faces(basis)[2]
      // In each of the three root sectors both absolute coordinates of a mediant
      // can only increase along its children. This includes the negative slopes.
      if (abs(v[0]) > limit || abs(v[1]) > limit) continue
      const key = v.join(',')
      assert.isFalse(actual.has(key), `Two paths introduced face ${key}`)
      actual.add(key)
      const route = [...walkToFace(faceAddress(v))]
      assert.deepEqual(route[route.length - 1], basis)
      pending.push(crossEdge(basis, 0), crossEdge(basis, 1))
    }
    expect(actual).toEqual(expected)
  })

  it('uses Euclidean quotients for very long face addresses', () => {
    const n = 10n ** 100n
    for (const vector of [[n, 1n], [1n, n], [n, -1n]] as const) {
      const address = faceAddress(vector)
      assert.equal(address.kind, 'branch')
      if (address.kind === 'branch') assert.equal(address.runs.length, 1)
      assert.deepEqual(faceFromAddress(address), vector)
    }
    expect(() => faceAddress([6n, 9n])).toThrow(RangeError)
    expect(() => faceAddress([0n, 0n])).toThrow(RangeError)
  })

  it('walks every vertex of a finite trivalent tree once from an arbitrary focus', () => {
    const start = randomVertex(seededRandom(22), 7)
    const nodes = [...walkSubtree(start, 8)]
    const keySet = new Set(nodes.map(node => vertexKey(node.basis)))
    expect(keySet.size).toBe(3 * 2 ** 8 - 2)
    expect(nodes.length).toBe(keySet.size)
    for (const node of nodes) {
      assert.equal(det(node.basis), 1n)
      if (node.parent) assert.equal(vertexKey(crossEdge(node.basis, 2)), vertexKey(node.parent))
    }
  })
})

describe('identities on a live topograph', () => {
  it('checks the edge, face and vertex rules on 10,000 seeded random examples', () => {
    const random = seededRandom(0xc0a1)
    const coefficient = () => BigInt(random(201) - 100)
    for (let i = 0; i < 10_000; i++) {
      const f: Form = [coefficient(), coefficient(), coefficient()]
      const basis = randomVertex(random, random(24))
      const side = random(3) as Side
      const edge = edgeAt(f, basis, side)
      const rule = vertexRule(f, basis)
      const [a, h, b] = edge.form
      const d = evaluate(f, edge.endFaces[0]), c = evaluate(f, edge.endFaces[1])
      assert.equal(c + d, 2n * (a + b))
      assert.equal(c - (a + b), h)
      assert.equal((a + b) - d, h)
      assert.equal(rule.outwardLabels[side], h)
      assert.equal(edge.label, abs(h))
      assert.equal(edge.arrow, c > d ? 'out' : c < d ? 'in' : 'none')
      assert.equal(edge.river, a * b < 0n)

      const v: Vec = [basis[0], basis[2]], w: Vec = [basis[1], basis[3]]
      const n = BigInt(random(101) - 50)
      const around = boundaryAt(f, v, w, n)
      const next = boundaryAt(f, v, w, n + 1n)
      assert.equal(around.value, evaluate(f, w) + n * bilinear(f, w, v) + n * n * evaluate(f, v))
      assert.equal(next.signedLabel - around.signedLabel, 2n * evaluate(f, v))
      assert.equal(next.value - around.value, around.signedLabel + evaluate(f, v))
      assert.equal(around.label, abs(around.signedLabel))
    }
  })

  it('distinguishes signed slopes from displayed magnitudes and handles lake shores', () => {
    const v: Vec = [1n, 0n], w: Vec = [0n, 1n]
    const samples = (f: Form) => [-1n, 0n, 1n].map(n => boundaryAt(f, v, w, n))
    expect(samples([1n, 0n, 1n]).map(s => s.signedLabel)).toEqual([-2n, 0n, 2n])
    expect(samples([1n, 0n, 1n]).map(s => s.label)).toEqual([2n, 0n, 2n])
    expect(samples([0n, -5n, 2n]).map(s => [s.label, s.value])).toEqual([[5n, 7n], [5n, 2n], [5n, -3n]])
    expect(samples([0n, 0n, -17n]).map(s => s.value)).toEqual([-17n, -17n, -17n])
  })
})

describe('descent and climbing', () => {
  it('replays the same vertices as independent one-edge descent, including both signs and zero edges', () => {
    const random = seededRandom(0x1a4e)
    for (let trial = 0; trial < 1500; trial++) {
      const shift = BigInt(random(101) - 50)
      const core: Form = [BigInt(random(11) - 5), BigInt(random(11) - 5), BigInt(random(11) - 5)]
      const f = transform(core, trial % 2 ? [1n, shift, 0n, 1n] : [1n, 0n, shift, 1n])
      const start = randomVertex(random, random(12))
      let current = start
      const expected = [start]
      while (true) {
        const values = faces(current).map(v => evaluate(f, v))
        if (values.some(x => x === 0n) || (values.some(x => x > 0n) && values.some(x => x < 0n))) break
        const edge = SIDES.find(i => {
          const newFace = faces(crossEdge(current, i))[2]
          return abs(evaluate(f, newFace)) < abs(values[i])
        })
        if (edge === undefined) break
        current = crossEdge(current, edge)
        expected.push(current)
      }
      const result = descend(f, start)
      assert.deepEqual([...result.path], expected)
      assert.equal(result.steps, BigInt(expected.length - 1))
      assert.deepEqual(result.basis, current)
    }
  })

  it('finds the first landmark on an enormous shear without materializing the path', () => {
    const n = 10n ** 72n
    for (const sign of [1n, -1n]) {
      for (const [offset, distance, kind] of [[1n, n - 1n, 'double-well'], [-2n, n - 2n, 'river'], [-25n, n - 6n, 'lake']] as const) {
        const result = descend([sign * (n*n + offset), -2n*n * sign, sign])
        assert.equal(result.landmark.kind, kind)
        assert.equal(result.steps, distance)
        assert.deepEqual(result.basis, [1n, 0n, distance, 1n])
        const replay = result.path[Symbol.iterator]()
        assert.deepEqual(replay.next().value, ID)
        assert.deepEqual(replay.next().value, crossEdge(ID, 0))
      }
    }
  })

  it('distinguishes simple and double wells, adjacent lakes, river edges and the zero form', () => {
    expect(descend([1n, 1n, 1n]).landmark).toEqual({ kind: 'simple-well' })
    expect(descend([1n, 0n, 1n]).landmark).toEqual({ kind: 'double-well', edge: 2 })
    expect(descend([0n, 1n, 0n]).landmark).toEqual({ kind: 'lake', lakeFaces: [0, 1], riverEdges: [] })
    expect(descend([1n, 0n, -1n]).landmark).toEqual({ kind: 'lake', lakeFaces: [2], riverEdges: [2] })
    expect(descend([1n, 0n, -2n]).landmark).toEqual({ kind: 'river', riverEdges: [1, 2] })
    expect(descend([0n, 0n, 0n]).landmark).toEqual({ kind: 'zero' })
  })

  it('strictly decreases the sum of absolute values on each descent step, from either sign', () => {
    const random = seededRandom(0x0b11)
    const forms: Form[] = [[1n,0n,-61n], [2n,3n,-8n], [1n,0n,-1n], [0n,1n,0n], [1n,0n,0n], [-4n,0n,0n]]
    for (const f of forms) {
      for (let trial = 0; trial < 40; trial++) {
        const result = descend(f, randomVertex(random, 1 + random(16)))
        let previous: bigint | undefined
        for (const basis of result.path) {
          const size = faces(basis).reduce((sum, v) => sum + abs(evaluate(f, v)), 0n)
          if (previous !== undefined) assert.isTrue(size < previous)
          previous = size
        }
        assert.include(['lake', 'river'], result.landmark.kind)
      }
    }
  })

  it('climbs from random definite wells through depth seven, including beyond depth three', () => {
    const random = seededRandom(0x805)
    for (let trial = 0; trial < 64; trial++) {
      const a = BigInt(1 + random(40)), c = a + BigInt(random(28))
      const b = BigInt(random(Number(2n * a + 1n))) - a
      const f = transform([a, b, c], randomVertex(random, random(12)))
      const well = descend(f, randomVertex(random, random(10)))
      assert.include(['simple-well', 'double-well'], well.landmark.kind)
      const wellMaximum = faces(well.basis).reduce((m, v) => evaluate(f, v) > m ? evaluate(f, v) : m, 0n)
      for (const {basis, depth, parent, parentSide} of walkSubtree(well.basis, 7)) {
        if (parent === null || parentSide === null) continue
        const edge = edgeAt(f, parent, parentSide)
        assert.isTrue(edge.signedLabel >= 0n)
        if (depth > 1) assert.isTrue(edge.signedLabel > 0n)
        if (depth > 3) assert.isTrue(evaluate(f, faces(basis)[2]) > wellMaximum)
      }
      const opposite: Form = [-f[0], -f[1], -f[2]]
      assert.equal(vertexKey(descend(opposite).basis), vertexKey(descend(f).basis))
    }
  })
})
