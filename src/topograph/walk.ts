import type { Selection } from '../explorer-state'
import type { Form, Mat } from '../math/core'
import { crossEdge, descend, faces, SIDES, vertexKey, type Landmark } from '../math/topology'

export function pathMarks(path: readonly Mat[]): Selection[] {
  const result: Selection[] = []
  for (let i = 1; i < path.length; i++) {
    const basis = path[i - 1], next = vertexKey(path[i])
    const side = SIDES.find(s => vertexKey(crossEdge(basis, s)) === next)
    if (side !== undefined) result.push({kind:'edge', basis, side})
  }
  return result
}

export function landmarkName(f: Form, mark: Landmark) {
  switch (mark.kind) {
    case 'simple-well': return f[0] < 0n ? 'simple well of −f' : 'simple well'
    case 'double-well': return f[0] < 0n ? 'double well of −f' : 'double well'
    case 'river': return 'river'
    case 'lake': return mark.lakeFaces.length === 2 ? 'weir (or double lake)' : 'lake shore'
    case 'zero': return 'zero form'
  }
}

export function landmarkSelection(basis: Mat, mark: Landmark): Selection {
  switch (mark.kind) {
    case 'double-well': return {kind:'edge', basis, side:mark.edge}
    case 'river': return {kind:'edge', basis, side:mark.riverEdges[0]}
    case 'lake': return {kind:'face', vector:faces(basis)[mark.lakeFaces[0]]}
    case 'zero': return {kind:'face', vector:faces(basis)[0]}
    case 'simple-well': return {kind:'vertex', basis}
  }
}

/** The selected face touches the central vertex. Beyond the last full vertex,
 * the drawing includes one more edge segment leading out of the diagram. */
export function descentTrail(f: Form, start: Mat, depth: number) {
  const {basis, landmark, steps, path} = descend(f, start)
  const name = landmarkName(f, landmark)
  const arrivalVisible = steps <= BigInt(depth)
  const vertices: Mat[] = []
  for (const vertex of path) {
    vertices.push(vertex)
    if (vertices.length === depth + 2) break
  }
  const marks = pathMarks(vertices)
  if (arrivalVisible && landmark.kind !== 'zero') marks.push({kind:'vertex', basis})
  let caption: string
  if (landmark.kind === 'zero') {
    caption = 'Every face has value zero. There is no downhill step.'
  } else if (steps === 0n) {
    caption = 'The marked vertex on this face is already at the ' + name + '.'
  } else {
    caption = 'From a corner of the selected face, the dashed path runs ' + steps +
      (steps === 1n ? ' edge' : ' edges') + ' to the ' + name + '.'
    if (!arrivalVisible) caption += ' The path continues beyond this diagram.'
  }
  return {marks, caption, arrivalVisible, basis, name, feature:landmarkSelection(basis, landmark)}
}
