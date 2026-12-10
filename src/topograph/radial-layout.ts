import { abs, bezout, discriminant, evaluate, type Form, type Mat, type Vec } from '../math/core'
import { crossEdge, faces, SIDES, type Side, type Turn } from '../math/topology'

export interface Point { x: number; y: number }
export interface RadialNode extends Point {
  basis: Mat
  vectors: readonly [Vec, Vec, Vec]
  depth: number
}
export interface RadialEdge {
  start: RadialNode
  end: Point
  side: Side
  depth: number
  boundary: boolean
}
export interface RadialFace {
  vector: Vec
  polygon: Point[]
  anchors: Point[]
  depth: number
}
export interface RadialLayout {
  nodes: RadialNode[]
  edges: RadialEdge[]
  regions: RadialFace[]
}

const TAU = 2 * Math.PI
const cache = new Map<string, RadialLayout>()
const radiusAt = (depth: number) => 1.16 * (1 - 0.69 ** depth) + Math.max(0, depth - 3) * 0.055

// A gently squared ellipse gives the outer branches room on a landscape plate.
function polar(angle: number, radius: number): Point {
  const x = Math.cos(angle), y = Math.sin(angle)
  const scale = radius / (Math.abs(x) ** 3 + Math.abs(y) ** 3) ** (1 / 3)
  return { x: 421 * x * scale, y: -228 * y * scale }
}

/** With the first basis column above the second, algebraic L crosses the right-hand branch. */
export function turnInDiagram(turn: Turn): Turn {
  return turn === 'L' ? 'R' : 'L'
}

interface RegionBuilder {
  vector: Vec
  angle: number
  depth: number
  neighbours: Map<Point, Point[]>
}

/** Each frontier edge ends on an outer contour. The two tips of a region,
 * the unique tree path between them and the intervening contour arc enclose
 * the whole selectable face, including faces whose labels are hidden. */
export function radialLayout(focus: Mat, depth: number): RadialLayout {
  if (!Number.isInteger(depth) || depth < 1 || depth > 8) throw new RangeError('Choose a depth from 1 to 8.')
  const key = focus.join(',') + '/' + depth
  const cached = cache.get(key)
  if (cached) return cached
  const nodes: RadialNode[] = [], edges: RadialEdge[] = []
  const builders = new Map<string, RegionBuilder>()
  const tips: { angle: number; point: Point; region: string }[] = []
  const outer = Math.max(1.22, radiusAt(depth) + 0.23)
  function addRegion(vector: Vec, angle: number, level: number) {
    builders.set(vector.join(','), { vector, angle, depth: level, neighbours: new Map() })
  }
  function makeNode(basis: Mat, point: Point, level: number): RadialNode {
    const node = { ...point, basis, vectors: faces(basis), depth: level }
    nodes.push(node)
    return node
  }
  function branch(start: RadialNode, side: Side, angle: number, halfWidth: number) {
    const level = start.depth + 1
    const boundary = level > depth
    const basis = crossEdge(start.basis, side)
    const position = polar(angle, boundary ? outer : radiusAt(level))
    const child = boundary ? undefined : makeNode(basis, position, level)
    const end = child ?? position
    edges.push({ start, end, side, depth: level, boundary })
    for (const i of SIDES) {
      if (i === side) continue
      const region = builders.get(start.vectors[i].join(','))!
      for (const [from, to] of [[start, end], [end, start]] as const) {
        const neighbours = region.neighbours.get(from)
        if (neighbours) neighbours.push(to)
        else region.neighbours.set(from, [to])
      }
    }
    if (child) {
      addRegion(child.vectors[2], angle, level)
      branch(child, 0, angle - halfWidth / 2, halfWidth / 2)
      branch(child, 1, angle + halfWidth / 2, halfWidth / 2)
    } else {
      tips.push({ angle, point: end, region: start.vectors[(side + 2) % 3].join(',') })
    }
  }
  const root = makeNode(focus, { x: 0, y: 0 }, 0)
  // At home the coordinate faces lie above and below the leftward edge, with their sum on the right.
  const firstAngle = -Math.PI / 3
  for (const i of SIDES) addRegion(root.vectors[i], firstAngle + (i + 1.5) * TAU / 3, 0)
  for (const i of SIDES) branch(root, i, firstAngle + i * TAU / 3, TAU / 6)

  tips.sort((a, b) => a.angle - b.angle)
  const regions: RadialFace[] = []
  tips.forEach((tip, i) => {
    const following = tips[(i + 1) % tips.length]
    const region = builders.get(tip.region)!
    const polygon = [tip.point]
    let last: Point | undefined, at = tip.point
    while (at !== following.point) {
      const next = region.neighbours.get(at)?.find(point => point !== last)
      if (!next) throw new Error('Disconnected topograph face boundary.')
      polygon.push(next)
      last = at
      at = next
    }
    const endAngle = following.angle + (i + 1 === tips.length ? TAU : 0)
    const samples = Math.ceil((endAngle - tip.angle) / 0.08)
    for (let j = 1; j < samples; j++) {
      polygon.push(polar(endAngle - (endAngle - tip.angle) * j / samples, outer))
    }
    const startRadius = radiusAt(region.depth)
    const offsets = region.depth === 0 ? [0.25, 0.32, 0.40, 0.49] : [0.16, 0.22, 0.28, 0.34, 0.40]
    const anchors = offsets.map(offset => polar(region.angle, startRadius + offset))
    regions.push({ vector: region.vector, depth: region.depth, polygon, anchors })
  })
  regions.sort((a, b) => a.depth - b.depth)
  const result = { nodes, edges, regions }
  // A few recent focuses support returning to adjacent vertices without retaining every visit.
  if (cache.size >= 8) cache.delete(cache.keys().next().value!)
  cache.set(key, result)
  return result
}

export function basisAtFace(v: Vec, layout?: RadialLayout): Mat {
  const key = v.join(',')
  let nearest: RadialNode | undefined
  for (const node of layout?.nodes ?? []) {
    if ((!nearest || node.depth < nearest.depth) && node.vectors.some(w => w.join(',') === key)) nearest = node
  }
  if (nearest) return nearest.basis
  const [g, a, b] = bezout(...v)
  if (g !== 1n) throw new RangeError('A face requires a primitive vector.')
  return [v[0], -b, v[1], a]
}

export function radialValues(form: Form, layout: RadialLayout) {
  const nonzeroForm = form.some(coefficient => coefficient !== 0n)
  const root = layout.nodes[0]
  const values = new Map(root.vectors.map(v => [v.join(','), evaluate(form,v)]))
  // Parents precede children. The new end value is 2(side₁ + side₂) − old end.
  for (const { start, end, side, boundary } of layout.edges) {
    if (boundary || !('vectors' in end)) continue
    const [a,b,c] = [side,(side+1)%3,(side+2)%3].map(i => values.get(start.vectors[i].join(','))!)
    const introduced = (end as RadialNode).vectors[2]
    values.set(introduced.join(','), 2n * (b+c) - a)
  }
  const definite = discriminant(form) < 0n
  const wellSign = form[0] > 0n ? 1n : -1n
  const nodes = layout.nodes.map(node => {
    const v = node.vectors.map(vector => values.get(vector.join(','))!)
    const signedLabels = SIDES.map(i => v[(i + 1) % 3] + v[(i + 2) % 3] - v[i])
    return { node, signedLabels, well: definite && signedLabels.every(h => wellSign * h > 0n) }
  })
  const rules = new Map(nodes.map(rule => [rule.node, rule]))
  const edges = layout.edges.map(edge => {
    const signed = rules.get(edge.start)!.signedLabels[edge.side]
    const sides = edge.start.vectors.filter((_, i) => i !== edge.side)
    const sideProduct = values.get(sides[0].join(','))! * values.get(sides[1].join(','))!
    return { edge, signed, magnitude: abs(signed), river: sideProduct < 0n,
      shore: nonzeroForm && sideProduct === 0n, well: definite && signed === 0n }
  })
  return { values, nodes, edges }
}

export function pointInRegion(point: Point, polygon: Point[]): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j]
    if ((a.y > point.y) !== (b.y > point.y) &&
        point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}
