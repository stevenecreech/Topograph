import type { Selection } from '../explorer-state'
import { faces, vertexKey, type Side } from '../math/topology'
import type { Form, Mat, Vec } from '../math/core'
import { pointInRegion, radialLayout, radialValues, type Point, type RadialFace } from './radial-layout'
import './radial.css'

export interface DiagramLabel { at: Selection; text: string }

interface Options {
  form: Form
  focus: Mat
  depth: number
  labels: boolean
  selected: Selection | null
  highlights?: readonly Selection[]
  valueLabels?: readonly DiagramLabel[]
  onSelect?: (selection: Selection, point: Point) => void
}

const NS = 'http://www.w3.org/2000/svg'
const rounded = (n: number) => Math.round(n * 100) / 100
const numberText = (n: bigint) => String(n).replace('-', '−')
const vectorText = (v: Vec) => `column ${numberText(v[0])} over ${numberText(v[1])}`

function element<K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string | number> = {}) {
  const el = document.createElementNS(NS, name)
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value))
  return el
}
function svgText(parent: SVGElement, tag: 'text' | 'title' | 'desc', value: string, attributes: Record<string, string | number> = {}) {
  const el = element(tag, attributes)
  el.textContent = value
  parent.append(el)
  return el
}
function pathData(points: Point[]) {
  return 'M' + points.map(p => `${rounded(p.x)},${rounded(p.y)}`).join('L') + 'Z'
}

interface Box { left: number; right: number; top: number; bottom: number }
function boxAt(p: Point, width: number, height: number): Box {
  return { left: p.x - width / 2, right: p.x + width / 2, top: p.y - height / 2, bottom: p.y + height / 2 }
}
function overlaps(a: Box, b: Box) {
  return a.left < b.right + 2 && a.right + 2 > b.left && a.top < b.bottom + 2 && a.bottom + 2 > b.top
}
function fitsRegion(box: Box, region: RadialFace) {
  return [box.left, box.right].every(x => [box.top, box.bottom].every(y => pointInRegion({ x, y }, region.polygon)))
}

function edgeKey(basis: Mat, side: Side) {
  return faces(basis).filter((_, i) => i !== side).map(v => v.join(',')).sort().join('/')
}

export function renderRadial(svg: SVGSVGElement, options: Options): SVGGElement {
  const { form, focus, depth, labels, selected, onSelect } = options
  const layout = radialLayout(focus, depth)
  const { values, nodes, edges } = radialValues(form, layout)
  const oldFocus = document.activeElement instanceof SVGElement && svg.contains(document.activeElement)
    ? document.activeElement.getAttribute('data-key') : null
  const selectionKey = (s: Selection) => {
    if (s.kind === 'face') return 'face/' + s.vector.join(',')
    if (s.kind === 'vertex') return 'vertex/' + vertexKey(s.basis)
    return 'edge/' + edgeKey(s.basis, s.side)
  }
  const selectedKey = selected ? selectionKey(selected) : ''
  const highlighted = new Set(options.highlights?.map(selectionKey))
  const valueLabels = options.valueLabels && new Map(options.valueLabels.map(label => [selectionKey(label.at), label.text]))
  const content = element('g', { class: 'topograph-world' })
  const faceLayer = element('g', { class: 'topo-faces' })
  const edgeLayer = element('g', { class: 'topo-edges' })
  const nodeLayer = element('g', { class: 'topo-nodes' })
  content.append(faceLayer, edgeLayer, nodeLayer)
  const items: { group: SVGGElement; selection: Selection; point: Point }[] = []
  let selectedIndex = -1, oldFocusIndex = -1
  const boxes: Box[] = []

  function item(parent: SVGGElement, selection: Selection, point: Point, className: string, description: string) {
    const key = selectionKey(selection)
    const active = selectedKey === key
    const group = element('g', {
      class: className + (highlighted.has(key) ? ' is-highlighted' : '') + (active ? ' is-selected' : ''),
      'data-anchor-x': point.x, 'data-anchor-y': point.y,
      'data-key': key, 'aria-label': description, role: onSelect ? 'button' : 'group',
    })
    if (onSelect) {
      group.setAttribute('tabindex', '-1')
      group.setAttribute('aria-pressed', String(active))
      group.dataset.pick = String(items.length)
      if (active) selectedIndex = items.length
      if (oldFocus === key) oldFocusIndex = items.length
      items.push({ group, selection, point })
    }
    svgText(group, 'title', description)
    parent.append(group)
    return group
  }

  for (const region of layout.regions) {
    const value = values.get(region.vector.join(','))!
    const sign = value === 0n ? 'zero' : value < 0n ? 'negative' : 'positive'
    const vector = vectorText(region.vector)
    const selection: Selection = { kind: 'face', vector: region.vector }
    const displayValue = valueLabels?.get(selectionKey(selection)) ?? numberText(value)
    const description = `${value === 0n ? 'Lake' : 'Face'} at lax primitive vector ±${vector}, value ${displayValue}`
    const firstAnchor = region.anchors[0]
    const group = item(faceLayer, selection, firstAnchor, 'topo-face ' + sign, description)
    group.append(element('path', { d: pathData(region.polygon), class: 'topo-region' }))
    if (!labels) continue
    const large = Math.max(12, 25 - 2.9 * region.depth)
    const small = Math.max(9, 13 - 0.7 * region.depth)
    const digits = region.vector.map(numberText)
    const half = Math.max(...digits.map(d => d.length)) * small * .33 + 2
    const lake = value === 0n
    const width = Math.max(displayValue.length * large * .66, 2 * half + small * (lake ? 4.7 : 1.9)) + 6
    const height = large * 1.1 + small * 2.2 + 4
    const anchor = region.anchors.find(p => {
      const bounds = boxAt(p, width, height)
      return fitsRegion(bounds, region) && !boxes.some(box => overlaps(box, bounds))
    })
    if (!anchor) continue
    group.dataset.anchorX = String(anchor.x)
    group.dataset.anchorY = String(anchor.y)
    boxes.push(boxAt(anchor, width, height))
    if (onSelect) items[items.length - 1].point = anchor
    svgText(group, 'text', displayValue, {
      x: rounded(anchor.x), y: rounded(anchor.y - small * .6), 'font-size': rounded(large), class: 'topo-value',
    })
    const cy = anchor.y + large * .5 + 1
    const cx = anchor.x + small * (lake ? 1.85 : .46)
    const vec = element('g', { class:'topo-vector', transform:`translate(${cx} ${cy})`, 'font-size':small })
    group.append(vec)
    svgText(vec, 'text', lake ? 'lake  ±' : '±', {x: -half - small*(lake ? 1.75 : .88), y: small*.32})
    svgText(vec, 'text', digits[0], {x:0, y:-small*.12})
    svgText(vec, 'text', digits[1], {x:0, y:small*.88})
    const h = small*1.05
    vec.append(element('path', {class:'column-brackets', d:`M${-half},${-h} Q${-half-small*.55},0 ${-half},${h} M${half},${-h} Q${half+small*.55},0 ${half},${h}`}))

  }

  const wellName = form[0] < 0n ? 'well of −f' : 'well'
  function wellMarker(group: SVGGElement, point: Point) {
    const { x, y } = point
    group.append(element('circle', { cx: x, cy: y, r: 6.3, class: 'topo-well-ring' }))
    group.append(element('circle', { cx: x, cy: y, r: 2.4, class: 'topo-well-dot' }))
    boxes.push(boxAt(point, 15, 15))
    if (!labels) return
    const width = wellName.length * 7.4
    for (const offset of [{ x: 0, y: 19 }, { x: 0, y: -20 }, { x: 22, y: 12 }]) {
      const p = { x: x + offset.x, y: y + offset.y }
      const b = boxAt(p, width, 15)
      if (boxes.some(box => overlaps(box, b))) continue
      svgText(group, 'text', wellName, { x: rounded(p.x), y: rounded(p.y + 3), class: 'topo-well-label' })
      boxes.push(b)
      break
    }
  }

  for (const { edge, signed, magnitude, river, well } of edges) {
    const { start, end, side } = edge
    const dx = end.x - start.x, dy = end.y - start.y
    const length = Math.hypot(dx, dy)
    const middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }
    const selection: Selection = { kind: 'edge', basis: start.basis, side }
    const namedLabel = valueLabels?.get(selectionKey(selection))
    const display = namedLabel ?? numberText(magnitude)
    const description = `${well ? wellName : river ? 'River edge' : 'Edge'}, label ${display}`
    const className = 'topo-edge' + (river ? ' is-river' : '') + (well ? ' is-well' : '') + (edge.boundary ? ' is-boundary' : '')
    const group = item(edgeLayer, selection, middle, className, description)
    const line = { x1: rounded(start.x), y1: rounded(start.y), x2: rounded(end.x), y2: rounded(end.y) }
    group.append(element('line', { ...line, class: 'topo-edge-hit' }))
    group.append(element('line', {
      ...line, class: 'topo-line', 'stroke-width': river ? 4.6 : well ? 2.2 : Math.max(0.85, 2 - 0.17 * edge.depth),
    }))
    if (well) wellMarker(group, middle)
    if (signed !== 0n && length >= 20) {
      const t = signed > 0n ? 0.65 : 0.35
      const rotation = Math.atan2(dy, dx) * 180 / Math.PI + (signed < 0n ? 180 : 0)
      const size = river ? 1.14 : Math.max(0.55, 1.08 - 0.075 * edge.depth)
      const arrow = element('path', {
        class: 'topo-arrow', d: 'M-4.7,-2.9 L1.3,0 L-4.7,2.9',
        transform: `translate(${rounded(start.x + dx * t)},${rounded(start.y + dy * t)}) rotate(${rounded(rotation)}) scale(${rounded(size)})`,
      })
      group.append(arrow)
    }
    if (!labels || length < 36) continue
    const font = Math.max(9, 13.8 - edge.depth * 0.9)
    const w = display.length * font * 0.65 + 3
    if (w > length * 0.78) continue
    const normal = { x: -dy / length, y: dx / length }
    if (normal.y > 0 || (normal.y === 0 && normal.x < 0)) {
      normal.x *= -1
      normal.y *= -1
    }
    const offset = well ? 21 : 10
    const positions = [1, -1].map(sign => ({ x: middle.x + normal.x * offset * sign, y: middle.y + normal.y * offset * sign }))
    // A well marker and its caption can occupy the midpoint of a named edge.
    if (well && namedLabel) {
      for (const along of [.25, -.25]) {
        positions.push({ x: middle.x + dx * along + normal.x * 11, y: middle.y + dy * along + normal.y * 11 })
      }
    }
    for (const p of positions) {
      const b = boxAt(p, w, font + 1)
      if (boxes.some(box => overlaps(box, b))) continue
      svgText(group, 'text', display, { x: rounded(p.x), y: rounded(p.y + font * 0.32), 'font-size': rounded(font), class: 'topo-weight' })
      boxes.push(b)
      break
    }
  }

  for (const { node, well } of nodes) {
    const focusNode = node.depth === 0
    const description = (well ? wellName + ', ' : '') + 'Vertex with faces ' + node.vectors.map(v => '±' + vectorText(v)).join(', ')
    const group = item(nodeLayer, { kind: 'vertex', basis: node.basis }, node, 'topo-node' + (focusNode ? ' is-focus' : ''), description)
    group.append(element('circle', { cx: node.x, cy: node.y, r: 8, class: 'topo-node-hit' }))
    if (well) wellMarker(group, node)
    else {
      group.append(element('circle', {
        cx: rounded(node.x), cy: rounded(node.y), r: focusNode ? 4.6 : Math.max(1.35, 3.5 - node.depth * 0.35), class: 'topo-dot',
      }))
    }
  }

  svg.replaceChildren()
  if (!svg.hasAttribute('viewBox')) svg.setAttribute('viewBox', '-430 -235 860 470')
  svg.setAttribute('role', 'group')
  svg.setAttribute('aria-label', onSelect ? 'Interactive radial topograph' : 'Radial topograph')
  svgText(svg, 'title', 'Radial topograph')
  if (onSelect) svgText(svg, 'desc', 'Use the arrow keys on an object to choose another. Press Enter to inspect it.')
  svg.append(content)
  svg.dataset.vertices = String(nodes.length)
  svg.dataset.edges = String(edges.length)
  svg.dataset.faces = String(values.size)
  if (!onSelect) return content

  // One tab stop inside the drawing; arrows move between inspectable objects.
  let current = oldFocusIndex >= 0 ? oldFocusIndex : selectedIndex >= 0 ? selectedIndex : 0
  items[current].group.setAttribute('tabindex', '0')
  const picked = (event: Event) => {
    const target = event.target
    if (!(target instanceof Element)) return -1
    const index = target.closest('[data-pick]')?.getAttribute('data-pick')
    return index == null ? -1 : Number(index)
  }
  content.addEventListener('click', event => {
    const index = picked(event)
    if (index >= 0) onSelect(items[index].selection, items[index].point)
  })
  content.addEventListener('keydown', event => {
    const index = picked(event)
    if (index < 0) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(items[index].selection, items[index].point)
      return
    }
    if (!['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    current = (index + (event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length
    items[index].group.setAttribute('tabindex', '-1')
    items[current].group.setAttribute('tabindex', '0')
    items[current].group.focus({ preventScroll: true })
  })
  if (oldFocus !== null) items[current].group.focus({ preventScroll: true })
  return content
}
