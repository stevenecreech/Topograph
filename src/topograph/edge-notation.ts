import { transform, type Form, type Mat } from '../math/core'
import { crossEdge, faces, laxVector, type Side } from '../math/topology'
import type { DiagramLabel } from './radial'

/** In the signed basis u,v, read the edge from u−v (C) to u+v (D). */
export function edgeValues([A,t,B]: Form) {
  const middle = A+B
  return {A, B, C:middle-t, D:middle+t, t, middle}
}

/** Retain the displayed basis on its own edge, including the standard home edge. */
export function basisForEdge(basis: Mat, side: Side): Mat {
  return side === 2 ? basis : crossEdge(basis,side)
}

export function edgeDiagramLabels(form: Form, basis: Mat): DiagramLabel[] {
  const [u,v,sum] = faces(basis)
  const [p,q,r,s] = basis
  const difference = laxVector([p-q,r-s])
  const values = edgeValues(transform(form,basis))
  const label = (name: 'A'|'B'|'C'|'D'|'t') => name+' = '+String(values[name]).replace('-', '−')
  return [
    {at:{kind:'face',vector:u},text:label('A')}, {at:{kind:'face',vector:v},text:label('B')},
    {at:{kind:'face',vector:difference},text:label('C')}, {at:{kind:'face',vector:sum},text:label('D')},
    {at:{kind:'edge',basis,side:2},text:label('t')},
  ]
}
