import katex from 'katex'
import 'katex/dist/katex.min.css'
import './appearance'
import { content, discriminant, formType, type Form } from './math/core'
import { descend, faces } from './math/topology'
import {
  defaultState, formTeX, formText, MAX_ZOOM, MIN_ZOOM, parseForm, parseHash,
  presets, toHash, type ExplorerState, type Route, type Selection,
} from './explorer-state'
import { createCamera } from './topograph/camera'
import { basisAtFace, radialLayout } from './topograph/radial-layout'
import { renderStudy } from './study/router'
import './study/study.css'
import { renderRadial } from './topograph/radial'
import { basisForEdge, edgeDiagramLabels } from './topograph/edge-notation'
import { figureCaption } from './topograph/caption'
import { showSelection } from './inspector'

function find<T extends Element = HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector)
  if (!node) throw new Error('Missing element ' + selector)
  return node
}

let state = parseHash(location.hash)
const svg = find<SVGSVGElement>('#figure')
const presetSelect = find<HTMLSelectElement>('#preset')
const editor = find<HTMLInputElement>('#custom-form')
const formError = find('#form-error')
const depth = find<HTMLInputElement>('#depth')
const labels = find<HTMLInputElement>('#labels')
const inspector = find('#inspector')
const heading = find('#page-heading')
const narrow = matchMedia('(max-width: 600px)')
const zoomOut = find<HTMLButtonElement>('#zoom-out')
const zoomIn = find<HTMLButtonElement>('#zoom-in')
const camera = createCamera(svg, {
  onChange(next) {
    find('#zoom-percent').textContent = Math.round(next.zoom * 100) + '%'
    zoomOut.disabled = next.zoom <= MIN_ZOOM
    zoomIn.disabled = next.zoom >= MAX_ZOOM
  },
  onCommit(next) {
    if (!find('#study').hidden) return
    state = { ...state, camera: next }
    updateAddress('replace')
    updateLinks()
  },
})

function updateAddress(method: 'push' | 'replace') {
  const next = toHash(state)
  if (next !== location.hash) {
    if (method === 'push') history.pushState(null, '', next)
    else history.replaceState(null, '', next)
  }
}

function updateLinks() {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-route]')) {
    const route = link.dataset.route as Route
    link.href = toHash(route === 'home' ? defaultState() : { ...state, route })
    if (route === state.route) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
}

function navigate(next: ExplorerState, method: 'push' | 'replace' = 'push') {
  const formChanged = next.form.join() !== state.form.join()
  state = next
  updateAddress(method)
  render(formChanged)
}

function setForm(f: Form) {
  clearError()
  navigate({ ...state, form: f, focus: descend(f).basis, selection: null, camera: defaultState().camera })
  editor.value = formText(f)
}

function restoreFocus(element: HTMLElement | SVGSVGElement, reveal = false) {
  element.focus({ preventScroll: true })
  if (reveal) element.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}

function selectedAnchor() {
  const face = svg.querySelector<SVGGElement>('.topo-face.is-selected')
  return { x:Number(face?.dataset.anchorX ?? 0), y:Number(face?.dataset.anchorY ?? 0) }
}

function centerCamera(zoom: number, animate = false) {
  const { x, y } = selectedAnchor()
  state = { ...state, camera:{ x:-x * zoom, y:-y * zoom, zoom } }
  camera.setCamera(state.camera, animate)
  updateAddress('replace')
  updateLinks()
}

function inspect(selection: Selection, point?: {x:number; y:number}) {
  const previous = camera.getCamera()
  const recenter = selection.kind !== 'edge'
  const focus = selection.kind === 'vertex' ? selection.basis : selection.kind === 'face'
    ? basisAtFace(selection.vector, radialLayout(state.focus, state.depth)) : state.focus
  navigate({
    ...state, selection, focus,
    camera: recenter ? {x:0, y:0, zoom:previous.zoom} : previous,
  })
  if (recenter) {
    const { x, y } = selectedAnchor()
    if (point) camera.setCamera({ x: previous.x + (point.x-x)*previous.zoom, y: previous.y + (point.y-y)*previous.zoom, zoom:previous.zoom })
    centerCamera(previous.zoom, !!point)
  }
  if (selection.kind === 'face' && point) {
    svg.querySelector<SVGElement>('.topo-face.is-selected')?.focus({ preventScroll:true })
  } else {
    restoreFocus(find('#inspector-title'), narrow.matches)
  }
}

function inspectLandmark() {
  const { basis, landmark } = descend(state.form, state.focus)
  let selection: Selection
  if (landmark.kind === 'double-well') selection = { kind:'edge', basis, side:landmark.edge }
  else if (landmark.kind === 'river') selection = { kind:'edge', basis, side:landmark.riverEdges[0] }
  else if (landmark.kind === 'lake') selection = { kind:'face', vector: faces(basis)[landmark.lakeFaces[0]] }
  else if (landmark.kind === 'zero') selection = { kind:'face', vector: faces(basis)[0] }
  else selection = { kind:'vertex', basis }
  navigate({ ...state, selection, focus:basis, camera:defaultState().camera })
  restoreFocus(find('#inspector-title'), narrow.matches)
}

const typeLabels = {
  'positive definite': 'Positive definite', 'negative definite': 'Negative definite',
  'indefinite nonsquare': 'Indefinite', 'split': 'Square discriminant',
  'semidefinite': 'Semidefinite', 'zero': 'Zero form',
}

function renderFigure() {
  const { form, focus, depth, labels, selection } = state
  const namedBasis = selection?.kind === 'edge' ? basisForEdge(selection.basis,selection.side) :
    selection?.kind === 'vertex' ? selection.basis : undefined
  const world = renderRadial(svg, { form, focus, depth, labels, selected:selection, onSelect:inspect,
    valueLabels:namedBasis && edgeDiagramLabels(form,namedBasis) })
  camera.setWorld(world)
  camera.setCamera(state.camera)
}

function render(formChanged = true) {
  const { form, selection } = state
  find('#study').hidden = true
  find('#app').hidden = false
  for (const link of document.querySelectorAll('[data-section]')) link.removeAttribute('aria-current')
  const home = state.route === 'home'
  const type = formType(form)
  const definite = type === 'positive definite' || type === 'negative definite'
  const preset = presets.find(p => p.form.join() === form.join())
  document.title = home ? 'The Topograph' : 'Explorer · The Topograph'
  find('.workspace').classList.toggle('explorer', !home)
  heading.textContent = home ? 'Conway’s topograph' : 'Explorer'
  find('#intro-text').textContent = home
    ? 'A single quadratic form labels an infinite tree. Explore its faces to uncover wells, rivers, and lakes.'
    : preset?.caption ?? 'Select a face, edge, or vertex to inspect this form.'
  find('#open-explorer').hidden = !home
  find('#landscapes').hidden = !home || !!selection
  find('#settings').hidden = home || !!selection
  inspector.hidden = !selection
  if (selection) showSelection(find('#inspector-title'), find('#inspector-content'), selection, form)
  if (formChanged) {
    editor.value = formText(form)
    clearError()
  }
  presetSelect.value = preset ? preset.form.join() : 'custom'
  depth.value = String(state.depth)
  find('#depth-value').textContent = String(state.depth)
  labels.checked = state.labels
  find('#form-type').textContent = typeLabels[type]
  katex.render('f(x,y)=' + formTeX(form), find('#plate-form'))
  katex.render('D(f)=' + discriminant(form), find('#plate-discriminant'))
  find('#figure-caption').textContent = figureCaption(form, state.focus, selection)
  const common = content(form)
  find('#form-data').textContent = common === 1n ? 'Primitive form · content 1' : 'Imprimitive form · content ' + common
  const water = type === 'split' || type === 'semidefinite' || type === 'zero'
  find('#find-landmark').textContent = definite ? 'Inspect the well' : water ? 'Find a lake' : 'Find the river'
  // A split form such as xy has adjacent zero faces and no mixed-sign edges.
  const hasRiver = type === 'indefinite nonsquare' || (type === 'split' && discriminant(form) !== common * common)
  const keys = [['edge','Edge']]
  if (definite) keys.push(['well','Well'])
  if (hasRiver) keys.push(['river','River'])
  if (water) keys.push(['lake','Lake'])
  find('#legend').replaceChildren(...keys.map(([kind, text]) => {
    const label = document.createElement('span')
    const mark = document.createElement('i')
    mark.className = 'key-' + kind
    label.append(mark, text)
    return label
  }))
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-example]')) {
    button.setAttribute('aria-pressed', String(button.dataset.example === form.join()))
  }
  updateLinks()
  renderFigure()
}

function clearError() {
  formError.textContent = ''
  editor.removeAttribute('aria-invalid')
}

for (const preset of presets) {
  presetSelect.add(new Option(formText(preset.form) + ' · ' + preset.name, preset.form.join()))
}
presetSelect.add(new Option('Custom form…', 'custom'))
presetSelect.onchange = () => {
  const preset = presets.find(p => p.form.join() === presetSelect.value)
  if (preset) setForm(preset.form)
  else { editor.focus(); editor.select() }
}
for (const [index, name] of [[0,'Well'], [4,'River'], [7,'Lakes']] as const) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = name
  button.dataset.example = presets[index].form.join()
  button.addEventListener('click', () => setForm(presets[index].form))
  find('#landscape-choices').append(button)
}
find('#form-editor').addEventListener('submit', event => {
  event.preventDefault()
  let form: Form
  try { form = parseForm(editor.value) }
  catch (error) {
    formError.textContent = error instanceof Error ? error.message : 'Enter an integral binary quadratic form.'
    editor.setAttribute('aria-invalid', 'true')
    return
  }
  setForm(form)
})
editor.addEventListener('input', clearError)
depth.oninput = () => navigate({ ...state, depth:Number(depth.value) }, 'replace')
labels.onchange = () => navigate({ ...state, labels:labels.checked })
zoomOut.onclick = () => camera.zoomBy(.8)
zoomIn.onclick = () => camera.zoomBy(1.25)
find('#reset-camera').onclick = () => centerCamera(1, true)
find('#close-inspector').onclick = () => { navigate({ ...state, selection:null }); restoreFocus(svg) }
find('#find-landmark').onclick = inspectLandmark
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && find('#study').hidden && state.selection) { navigate({ ...state, selection:null }); restoreFocus(svg) }
})
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-inspect]')) {
  button.onclick = () => {
    // Guide examples are the three objects meeting at the current focus.
    state = { ...state, camera:defaultState().camera }
    camera.setCamera(state.camera)
    const kind = button.dataset.inspect
    if (kind === 'face') inspect({kind, vector:faces(state.focus)[0]})
    else if (kind === 'edge') inspect({kind, basis:state.focus, side:2})
    else inspect({kind:'vertex', basis:state.focus})
    find('#rail').scrollIntoView({ block:'nearest' })
  }
}
for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-route]')) {
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(parseHash(link.hash))
    window.scrollTo(0,0)
  }
}
find<HTMLAnchorElement>('.skip-link').onclick = event => {
  event.preventDefault()
  restoreFocus(find('#study').hidden ? svg : find('#study h1'), true)
}
function readRoute() {
  const study = find('#study')
  const oldTitle = document.title
  const focused = document.activeElement
  const stepControl = focused?.matches('[data-next]') ? '[data-next]' : focused?.matches('[data-back]') ? '[data-back]' : ''
  if (renderStudy(study, location.hash)) {
    find('#app').hidden = true
    find('#study').hidden = false
    const section = location.hash.startsWith('#/proofs') ? 'read' : 'tools'
    for (const link of document.querySelectorAll<HTMLAnchorElement>('.masthead nav a')) {
      if (link.dataset.section === section) link.setAttribute('aria-current','page')
      else link.removeAttribute('aria-current')
    }
    if (document.title !== oldTitle) {
      window.scrollTo(0, 0)
      if (focused && focused !== document.body) restoreFocus(find('#study h1'))
    } else if (stepControl) {
      const button = study.querySelector<HTMLButtonElement>(stepControl)
      const next = button?.disabled ? study.querySelector<HTMLButtonElement>('.stepper button:enabled') : button
      next?.focus({ preventScroll:true })
    } else if (focused?.id) {
      study.querySelector<HTMLElement>('#' + CSS.escape(focused.id))?.focus({ preventScroll:true })
    }
    return
  }
  if (!study.hidden) window.scrollTo(0, 0)
  state = parseHash(location.hash)
  render()
  if (state.selection?.kind === 'face' && new URLSearchParams(location.hash.split('?')[1]).get('center') === 'face') {
    centerCamera(state.camera.zoom)
  }
  if (location.hash === '#reading-guide') find('#reading-guide').scrollIntoView()
}
window.addEventListener('hashchange', readRoute)
// Show a smaller part of the same plate on compact screens to keep central
// labels legible. The world coordinates in shared links stay consistent.
const viewport = new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect
  if (width <= 0 || height <= 0) return
  const w = Math.min(860, Math.max(440, width / 0.85))
  const h = w * height / width
  svg.setAttribute('viewBox', [-w/2, -h/2, w, h].join(' '))
})
viewport.observe(find('.graph-window'))
readRoute()
