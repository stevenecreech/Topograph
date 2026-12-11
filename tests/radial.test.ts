import { describe, expect, it } from 'vitest'
import { ID, type Form, type Mat } from '../src/math/core'
import { crossEdge, descend, edgeAt, faceAddress, faces, vertexKey } from '../src/math/topology'
import { pointInRegion, radialLayout, radialValues, turnInDiagram } from '../src/topograph/radial-layout'
import { descentTrail } from '../src/topograph/walk'

describe('radial topograph geometry', () => {
  it('places the first coordinate face above the home edge and the second below it', () => {
    const { regions } = radialLayout(ID, 4)
    const faceAt = (x: number, y: number) => regions.find(r => pointInRegion({ x, y }, r.polygon))?.vector
    expect(faceAt(-20, -10)).toEqual([1n, 0n])
    expect(faceAt(-20, 10)).toEqual([0n, 1n])
    expect(faceAt(20, 0)).toEqual([1n, 1n])
  })

  it('gives face-address turns as seen when walking away from the center', () => {
    const { edges } = radialLayout(ID, 2)
    for (const first of edges.filter(e => e.start.depth === 0)) {
      for (const next of edges.filter(e => e.start === first.end)) {
        const target = faces(crossEdge(next.start.basis, next.side))[2]
        const address = faceAddress(target)
        if (address.kind !== 'branch') throw new Error('Expected a face beyond the home vertex')
        const dx = next.end.x - next.start.x, dy = next.end.y - next.start.y
        const clockwise = first.end.x * dy - first.end.y * dx > 0 // SVG y increases down the screen.
        expect(turnInDiagram(address.runs[0].turn)).toBe(clockwise ? 'R' : 'L')
      }
    }
  })

  it('tiles the plate with one connected region per face at each depth', () => {
    for (const depth of [1, 3, 5, 8]) {
      const layout = radialLayout(ID, depth)
      expect(layout.nodes).toHaveLength(3 * 2 ** depth - 2)
      expect(layout.regions).toHaveLength(layout.nodes.length + 2)
      expect(new Set(layout.regions.map(region => String(region.vector))).size).toBe(layout.regions.length)
      expect(layout.edges.filter(edge => edge.boundary)).toHaveLength(layout.regions.length)
      for (const region of layout.regions) {
        expect(region.polygon.length).toBeGreaterThanOrEqual(3)
        expect(region.anchors.some(anchor => pointInRegion(anchor, region.polygon))).toBe(true)
      }
      for (const x of [-137.2, -20.1, 142.1]) {
        for (const y of [-82.1, 9.7, 122.2]) {
          expect(layout.regions.filter(region => pointInRegion({ x, y }, region.polygon))).toHaveLength(1)
        }
      }
      expect(radialLayout(ID, depth)).toBe(layout)
    }
  })

  it('uses the signed edge rule for arrows, river colors, and zero-edge wells', () => {
    const focus = crossEdge(ID, 2)
    const layout = radialLayout(focus, 3)
    const forms: Form[] = [[1n, 0n, 1n], [1n, 1n, 1n], [1n, 0n, -2n], [0n, 1n, 0n], [1n, 0n, 0n], [0n, 0n, 0n]]
    for (const f of forms) {
      const { edges } = radialValues(f, layout)
      for (const { edge, signed, magnitude, river } of edges) {
        const expected = edgeAt(f, edge.start.basis, edge.side)
        expect([signed, magnitude, river]).toEqual([expected.signedLabel, expected.label, expected.river])
      }
    }
    expect(radialValues(forms[0], layout).edges.filter(edge => edge.well)).toHaveLength(1)
    expect(radialValues(forms[1], layout).nodes.filter(node => node.well)).toHaveLength(1)
    expect(radialValues(forms[2], layout).edges.some(edge => edge.river)).toBe(true)
    expect([...radialValues(forms[3], layout).values.values()].filter(value => value === 0n)).toHaveLength(2)
    expect([...radialValues(forms[4], layout).values.values()].filter(value => value === 0n)).toHaveLength(1)
    expect(radialValues(forms[5], layout).edges.every(edge => !edge.well && !edge.river)).toBe(true)
  })

  it('traces the edges incident to a lake, including the shared edge of adjacent lakes', () => {
    const layout = radialLayout(ID, 4)
    const singleLake = radialValues([2n,0n,0n], layout)
    for (const {edge, shore} of singleLake.edges) {
      const bordersLake = edge.start.vectors.some(([x], i) => i !== edge.side && x === 0n)
      expect(shore).toBe(bordersLake)
    }
    const adjacent = radialValues([0n,1n,0n], layout)
    expect(adjacent.edges.find(({edge}) => edge.start.depth === 0 && edge.side === 2)?.shore).toBe(true)
    expect(radialValues([0n,0n,0n], layout).edges.some(e => e.shore)).toBe(false)
    expect(radialValues([1n,0n,-2n], layout).edges.some(e => e.shore)).toBe(false)
  })
})

describe('the selected face’s descent trail', () => {
  it('draws consecutive edges from the starting vertex through the arrival landmark on either bank', () => {
    const start: Mat = [1n, 4n, 0n, 1n]
    const forms: Form[] = [[1n,0n,1n], [-1n,0n,-1n], [1n,1n,1n], [1n,0n,-2n], [-1n,0n,2n], [1n,0n,0n], [1n,0n,-1n]]
    for (const f of forms) {
      const walk = descend(f, start)
      const trail = descentTrail(f, start, 8)
      expect(walk.steps).toBeGreaterThan(0n)
      expect(trail.arrivalVisible).toBe(true)
      let current = start
      const edges = trail.marks.filter(mark => mark.kind === 'edge')
      expect(BigInt(edges.length)).toBe(walk.steps)
      for (const mark of edges) {
        expect(vertexKey(mark.basis)).toBe(vertexKey(current))
        current = crossEdge(current, mark.side)
      }
      expect(vertexKey(current)).toBe(vertexKey(walk.basis))
      expect(trail.marks.at(-1)).toEqual({kind:'vertex', basis:walk.basis})
    }
  })

  it('marks an immediate arrival and leaves the zero form without a trail', () => {
    const weir = descentTrail([0n,1n,0n], ID, 1)
    expect(weir.name).toBe('weir (or double lake)')
    expect(weir.marks).toEqual([{kind:'vertex', basis:ID}])
    expect(descentTrail([0n,0n,0n], ID, 1).marks).toEqual([])
  })

  it('draws through the boundary stub and can locate a distant well without expanding the entire walk', () => {
    const n = 10n ** 60n
    const trail = descentTrail([n*n + 1n,-2n*n,1n], ID, 4)
    expect(trail.arrivalVisible).toBe(false)
    expect(trail.marks.map(mark => mark.kind)).toEqual(Array(5).fill('edge'))
    expect(trail.feature.kind).toBe('edge')
    expect(trail.basis).toEqual([1n,0n,n-1n,1n])
    expect(trail.caption).toContain(String(n-1n) + ' edges')
  })
})
