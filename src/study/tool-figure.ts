import { MAX_ZOOM, MIN_ZOOM, type Camera, type Selection } from '../explorer-state'
import type { Form, Mat } from '../math/core'
import { createCamera } from '../topograph/camera'
import { basisForEdge } from '../topograph/edge-notation'
import { renderRadial } from '../topograph/radial'
import { renderFigureLegend } from '../topograph/legend'
import { basisAtFace, radialLayout } from '../topograph/radial-layout'
import { explorer } from './common'

export interface ToolFigureView {
  position?: Mat
  inspection?: {focus:Mat; selected:Selection}
  camera: Camera
}

interface ToolFigureOptions {
  name:string
  selected:Selection|null
  highlights?:Selection[]
  view?:ToolFigureView
  viewBox?:string
}

export function toolFigureHelp(resetText = 'Recenter restores the original view.') {
  return `<div class="figure-guide"><p id="tool-figure-help" class="calc-hint">Drag to pan. Scroll or pinch to zoom. Select a face to center it. ${resetText}</p>
    <div class="legend" role="group" aria-label="Diagram key"></div></div>`
}

export function toolFigure(host:HTMLElement, form:Form, position:Mat, options:ToolFigureOptions) {
  const {name,selected:initialSelection,highlights=[],viewBox='-395 -210 790 420'} = options
  const depth = 4
  const view:ToolFigureView = options.view ?? {camera:{x:0,y:0,zoom:1}}
  if (!view.position || view.position.some((value,i)=>value!==position[i])) {
    view.position = position
    view.inspection = undefined
    view.camera = {x:0,y:0,zoom:view.camera.zoom}
  }
  host.innerHTML = `<svg class="study-graph tool-graph" tabindex="0" viewBox="${viewBox}" aria-describedby="tool-figure-help"></svg>
    <div class="tool-figure-controls" role="group" aria-label="View controls for the ${name}">
      <button type="button" data-out aria-label="Zoom out on the ${name}">−</button>
      <span data-scale></span>
      <button type="button" data-in aria-label="Zoom in on the ${name}">+</button>
      <button type="button" data-reset aria-label="Recenter the ${name}">Recenter</button>
      <a>Open in explorer</a>
    </div>`
  const svg = host.querySelector('svg')!
  const diagrams = host.closest('[data-figure-group]') ?? host.closest('figure')!
  const legend = diagrams.querySelector<HTMLElement>('.figure-guide .legend')!
  const minus = host.querySelector<HTMLButtonElement>('[data-out]')!
  const plus = host.querySelector<HTMLButtonElement>('[data-in]')!
  const scale = host.querySelector('[data-scale]')!
  const reset = host.querySelector<HTMLButtonElement>('[data-reset]')!
  const link = host.querySelector('a')!
  svg.addEventListener('keydown',event=>{
    if (event.key==='Home') { event.preventDefault(); recenter() }
  })
  const camera = createCamera(svg,{onChange(next) {
    view.camera = next
    scale.textContent = Math.round(100*next.zoom)+'%'
    minus.disabled = next.zoom<=MIN_ZOOM
    plus.disabled = next.zoom>=MAX_ZOOM
    reset.disabled = !view.inspection && !next.x && !next.y && next.zoom===1
  }})
  function draw() {
    const focus = view.inspection?.focus ?? position
    const selected = view.inspection?.selected ?? initialSelection
    const world = renderRadial(svg,{form,focus,selected,depth,labels:true,highlights,onSelect(picked) {
      const zoom = view.camera.zoom
      const next = picked.kind==='face' ? basisAtFace(picked.vector,radialLayout(focus,depth)) :
        picked.kind==='edge' ? basisForEdge(picked.basis,picked.side) : picked.basis
      view.inspection = {focus:next,selected:picked}
      draw()
      const anchor = svg.querySelector<SVGGElement>('.is-selected')!
      camera.setCamera({x:-Number(anchor.dataset.anchorX)*zoom,y:-Number(anchor.dataset.anchorY)*zoom,zoom})
    }})
    camera.setWorld(world)
    renderFigureLegend(legend, diagrams)
    svg.setAttribute('aria-label','Topograph of the '+name)
    link.href = explorer(form,focus,selected,depth)
    link.setAttribute('aria-label','Open the '+name+' in the explorer')
  }
  function recenter() {
    view.inspection = undefined
    draw()
    camera.reset(false)
  }
  minus.onclick = ()=>camera.zoomBy(.8)
  plus.onclick = ()=>camera.zoomBy(1.25)
  reset.onclick = recenter
  draw()
  camera.setCamera(view.camera)
}
