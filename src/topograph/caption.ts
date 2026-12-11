import type { Selection } from '../explorer-state'
import { abs, evaluate, transform, type Form, type Mat } from '../math/core'
import { basisForEdge, edgeValues } from './edge-notation'
import { edgeAt, vertexRule } from '../math/topology'

const number = (n: bigint) => String(n).replace('-', '−')

/** Explain one object the reader can locate in the current figure. */
export function figureCaption(f: Form, focus: Mat, selected: Selection | null): string {
  if (selected?.kind === 'face') {
    const v = selected.vector
    const value = evaluate(f, v)
    const pair = 'the displayed column and its negative'
    return value === 0n
      ? `The selected face is a lake because the form vanishes at ${pair}.`
      : `The number ${number(value)} inside the selected face is the value of the form at ${pair}.`
  }
  if (selected?.kind === 'vertex') {
    const { values } = vertexRule(f, selected.basis)
    return `The faces meeting at the selected vertex have values ${number(values[0])}, ${number(values[1])}, and ${number(values[2])}.`
  }
  if (selected?.kind === 'edge') {
    const basis = basisForEdge(selected.basis,selected.side)
    const {C,D,t,middle} = edgeValues(transform(f,basis))
    return `From C to D the progression is ${number(C)}, ${number(middle)}, ${number(D)}. Its signed step is t = ${number(t)}.`
  }
  const edge = edgeAt(f,focus,2)
  const [a, h, b] = edge.form
  if (edge.river) return `The faces valued ${number(a)} and ${number(b)} have opposite signs. The river follows their shared edge.`
  if (a === 0n && b === 0n) {
    return h === 0n ? 'Every face has value zero for this form.' : 'The two lakes share this edge, forming a weir (or double lake).'
  }
  if (a === 0n || b === 0n) return `The zero face is a lake. The neighboring face at this edge has value ${number(a + b)}.`
  if (h === 0n) return `Both end faces have value ${number(a + b)}. Their equal values give the edge its label 0.`
  const step = abs(h)
  return `Across this edge, the end-face values rise from ${number(a + b - step)} to ${number(a + b + step)}. Half their difference gives the edge label ${number(step)}.`
}
