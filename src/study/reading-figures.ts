import { formText, type Selection } from '../explorer-state'
import { apply, det, evaluate, ID, inverse, mul, transform, type Form, type Mat } from '../math/core'
import { faceAddress, faces, laxVector } from '../math/topology'
import { createCamera } from '../topograph/camera'
import { column } from '../notation'
import { renderRadial } from '../topograph/radial'
import { renderFigureLegend } from '../topograph/legend'
import { diagramForm, explorer, faceLink, math, renderInlineMath } from './common'
import { edgeDiagramLabels } from '../topograph/edge-notation'
import type { Frame, Lesson } from './lesson'

interface ReadingDiagram {
  form: Form
  select?: Selection
  marks?: Selection[]
  labelBasis?: Mat
}

/** A vertex appears as soon as its three faces do. For an edge only its two side faces are needed. */
function depthFromHome(mark: Selection): number {
  const vectors = mark.kind === 'face' ? [mark.vector] :
    faces(mark.basis).filter((_,i) => mark.kind === 'vertex' || i !== mark.side)
  return Math.max(...vectors.map(vector => {
    const address = faceAddress(vector)
    return address.kind === 'root' ? 0 : Number(address.runs.reduce((depth,run) => depth+run.count,1n))
  }))
}

export function readingExtent(diagram: ReadingDiagram) {
  let depth = 4
  let distant: Selection | undefined
  const marks = diagram.marks ?? []
  for (const mark of diagram.select ? [diagram.select,...marks] : marks) {
    const needed = depthFromHome(mark)
    // The radial tree doubles at each level. Open more distant lesson features directly in the explorer.
    if (needed > 6) distant ??= mark
    else depth = Math.max(depth,needed)
  }
  return { depth, distant }
}

export function readingDiagrams(lessonForm: Form, frame: Frame, labelHomeEdge: Lesson['labelHomeEdge'] = false): ReadingDiagram[] {
  const labelBasis = frame.labelBasis ?? (labelHomeEdge ? ID : undefined)
  const first: ReadingDiagram = { form: frame.form ?? lessonForm, select: frame.select, marks: frame.marks, labelBasis }
  if (frame.focus && !first.select && !first.marks?.length) first.select = { kind:'vertex', basis:frame.focus }
  const matrix = frame.compareInBasis
  if (!matrix) return frame.compareWith ? [first,frame.compareWith] : [first]

  const toNew = inverse(matrix)
  const reflected = det(matrix) < 0n
  function basisInNewCoordinates(basis: Mat): Mat {
    const mapped = mul(toNew, basis)
    // Keep the explorer's positive basis orientation. Swapping the columns
    // preserves the three lax faces and reverses their cyclic order.
    const [a,b,c,d] = mapped
    return reflected ? [b,a,d,c] : mapped
  }
  function corresponding(mark: Selection): Selection {
    if (mark.kind === 'face') return { kind:'face', vector:laxVector(apply(toNew,mark.vector)) }
    const basis = basisInNewCoordinates(mark.basis)
    if (mark.kind === 'vertex') return { kind:'vertex', basis }
    const side = reflected ? ([1,0,2] as const)[mark.side] : mark.side
    return { kind:'edge', basis, side }
  }
  return [first, {
    form:transform(first.form,matrix),
    labelBasis:labelBasis && mul(toNew,labelBasis),
    select:first.select && corresponding(first.select), marks:first.marks?.map(corresponding),
  }]
}

export function renderReadingFigures(host: HTMLElement, form: Form, frame: Frame, labelHomeEdge: Lesson['labelHomeEdge'] = false) {
  const diagrams = readingDiagrams(form,frame,labelHomeEdge)
  const paired = diagrams.length === 2
  const panels = diagrams.map(({form},i) => {
    const symbol = i === 0 ? 'f' : 'g'
    const graphId = 'reading-graph-'+i
    const heading = renderInlineMath(diagramForm(form,paired ? symbol : undefined,frame.expandDiscriminant))
    return `<div class="reading-panel"><div class="study-plate-head">${heading}
      <a></a></div><svg id="${graphId}" class="study-graph" tabindex="0" aria-describedby="reading-pan-help"></svg>
      <button class="reading-recenter" type="button" aria-controls="${graphId}" aria-label="Recenter ${paired ? 'topograph of '+symbol : 'diagram'}" disabled>Recenter</button></div>`
  }).join('')
  host.innerHTML = `<div class="reading-diagrams">${panels}</div>
    <p id="reading-pan-help">${paired ? 'Drag, scroll, or use the arrow keys to pan each diagram independently.' : 'Drag the diagram or use the arrow keys to pan.'} Press Home to recenter.</p>
    <div class="legend" role="group" aria-label="Diagram key"></div>`

  let halfWidth = paired ? 280 : 395
  const aspect = paired ? 560/316 : 790/420
  const windows = Array.from(host.querySelectorAll('.reading-panel'), (panel,i) => {
    const diagram = diagrams[i]
    const { depth, distant } = readingExtent(diagram)
    const svg = panel.querySelector<SVGSVGElement>('svg.study-graph')!
    const labels = diagram.labelBasis && edgeDiagramLabels(diagram.form,diagram.labelBasis)
    const world = renderRadial(svg,{
      form:diagram.form, focus:ID, depth, labels:true,
      selected:diagram.select ?? null, highlights:diagram.marks,
      valueLabels:labelHomeEdge === 'faces' ? labels?.filter(label => label.at.kind === 'face') : labels,
    })
    const link = panel.querySelector('a')!
    const unlabeledFace = diagram.select?.kind === 'face' && !world.querySelector('.is-selected .topo-value') ? diagram.select : undefined
    if (unlabeledFace) {
      const readout = document.createElement('span')
      readout.className = 'reading-selection'
      const value = evaluate(diagram.form,unlabeledFace.vector)
      const symbol = i===0 ? 'f' : 'g'
      readout.innerHTML = 'Selected face '+math(symbol+'\\!\\left('+column(unlabeledFace.vector)+'\\right)='+value)
      panel.querySelector('.diagram-form')!.append(readout)
    }
    const detail = unlabeledFace ?? distant
    if (detail?.kind === 'face') {
      link.href = faceLink(diagram.form,detail.vector)
      link.textContent = unlabeledFace ? 'Explore selected face' : 'Explore face of value '+evaluate(diagram.form,detail.vector)
    } else if (detail) {
      link.href = explorer(diagram.form,detail.basis,detail)
      link.textContent = 'Explore distant '+detail.kind
    } else {
      link.href = explorer(diagram.form,ID,diagram.select,depth)
      link.textContent = 'Open in explorer'
    }
    link.setAttribute('aria-label',link.textContent+' · '+formText(diagram.form))
    // Only lesson highlights affect the opening zoom. All diagram objects are reachable by panning.
    let contentHalfWidth = 0, contentHalfHeight = 0
    for (const item of world.querySelectorAll<SVGElement>('[data-anchor-x]')) {
      const x = Math.abs(Number(item.dataset.anchorX)) + 32
      const y = Math.abs(Number(item.dataset.anchorY)) + 28
      contentHalfWidth = Math.max(contentHalfWidth,x)
      contentHalfHeight = Math.max(contentHalfHeight,y)
      if (item.matches('.is-selected, .is-highlighted')) halfWidth = Math.max(halfWidth,x,y*aspect)
    }
    svg.setAttribute('aria-label','Topograph of '+formText(diagram.form))
    const reset = panel.querySelector<HTMLButtonElement>('.reading-recenter')!
    return {svg, world, reset, contentHalfWidth, contentHalfHeight}
  })

  renderFigureLegend(host.querySelector<HTMLElement>('.legend')!, host)
  const halfHeight = halfWidth/aspect
  windows.forEach(({svg,world,reset,contentHalfWidth,contentHalfHeight}) => {
    svg.setAttribute('viewBox',[-halfWidth,-halfHeight,2*halfWidth,2*halfHeight].join(' '))
    const camera = createCamera(svg,{
      panOnly:true, scrollToPan:paired,
      panLimit:{x:Math.max(68,contentHalfWidth-halfWidth), y:Math.max(38,contentHalfHeight-halfHeight)},
      onChange({x,y}) { reset.disabled = x === 0 && y === 0 },
    })
    camera.setWorld(world)
    reset.onclick = () => camera.reset(false)
  })
}
