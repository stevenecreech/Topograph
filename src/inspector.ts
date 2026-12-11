import katex from 'katex'
import { type Form, evaluate, transform, abs } from './math/core'
import { basisForEdge, edgeValues } from './topograph/edge-notation'
import { faceAddress, faces, vertexRule } from './math/topology'
import { type Selection, formTeX } from './explorer-state'
import { column, matrix } from './notation'
import { turnInDiagram } from './topograph/radial-layout'

/** All TeX in the inspector is composed from integer coefficients and fixed templates. */
export function showSelection(title: HTMLElement, body: HTMLElement, selection: Selection, f: Form) {
  const list = document.createElement('dl')
  const note = document.createElement('p')
  function row(label: string, value: string, math = true) {
    const term = document.createElement('dt')
    const definition = document.createElement('dd')
    term.textContent = label
    if (math) katex.render(value, definition)
    else definition.textContent = value
    list.append(term, definition)
  }
  if (selection.kind === 'face') {
    const v = selection.vector
    const address = faceAddress(v)
    const route = address.kind === 'root' ? 'Root face' : [
      ['Across the edge opposite the horizontal axis', 'Across the edge opposite the vertical axis', 'Across the edge opposite their sum'][address.branch],
      ...address.runs.map(({ turn, count }) => turnInDiagram(turn) + (count === 1n ? '' : ' × ' + count)),
    ].join(' · ')
    const [x, y] = v
    const value = evaluate(f, v)
    title.textContent = value === 0n ? 'Lake face' : 'Face details'
    row('Lax primitive vector', column(v))
    row('Value', `f\\!${column(v,false)}=${value}`)
    row('Farey fraction', y === 0n ? '\\infty' : `\\tfrac{${y < 0n ? -x : x}}{${y < 0n ? -y : y}}`)
    row('Address from home', route, false)
    note.textContent = 'Opposite vectors give the same face and the same value.'
  } else if (selection.kind === 'edge') {
    const basis = basisForEdge(selection.basis,selection.side)
    const [p,q,r,s] = basis
    const form = transform(f,basis)
    const {A,B,C,D,t} = edgeValues(form)
    title.textContent = A*B < 0n ? 'River edge' : 'Edge details'
    row('Lax basis', `${column([p,r])},\\;${column([q,s])}`)
    row('Basis change', `M=${matrix(basis)}`)
    row('Coefficients in this basis', `f\\circ M=[A,t,B]=[${form.join(',\\,')}]`)
    row('In this basis', formTeX(form))
    row('Side faces', `A=${A},\\quad B=${B}`)
    row('End faces', `C=${C},\\quad D=${D}`)
    row('Signed edge label', `t=${t},\\quad |t|=${abs(t)}`)
    note.textContent = t === 0n ? 'C and D have equal values, so this edge has no arrow.' :
      t > 0n ? 'Read from C to D. The positive step points the arrow toward D.' :
        'Read from C to D. The negative step points the arrow toward C.'
  } else {
    const vectors = faces(selection.basis)
    const { values, outwardLabels } = vertexRule(f, selection.basis)
    title.textContent = 'Vertex details'
    row('Lax superbase', vectors.map(v => column(v)).join(',\\;'))
    const names = ['A','B','D'] as const
    row('Face values', values.map((value,i) => names[i]+'='+value).join(',\\;'))
    for (const i of [0, 1, 2] as const) {
      const h = outwardLabels[i]
      const b = values[(i+1)%3], c = values[(i+2)%3], a = values[i]
      const n = (v: bigint) => v < 0n ? `(${v})` : String(v)
      row('Opposite ' + names[i],
        `t_{${names[i]}}=${n(b)}+${n(c)}-${n(a)}=${h}\\;\\text{${h > 0n ? 'out' : h < 0n ? 'in' : 'level'}}`)
    }
    note.textContent = 'A positive difference points away from this vertex. A negative difference points toward it.'
  }
  body.replaceChildren(list, note)
}
