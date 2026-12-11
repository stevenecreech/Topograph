import type { Selection } from '../explorer-state'
import { faces, vertexKey, type Side } from '../math/topology'
import type { Form, Mat, Vec } from '../math/core'
import { pointInRegion, radialLayout, radialValues, type Point, type RadialEdge, type RadialFace } from './radial-layout'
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

function edgeArrow({ start, end, depth }: RadialEdge, signed: bigint, river: boolean) {
  const dx = end.x - start.x, dy = end.y - start.y
  const length = Math.hypot(dx, dy)
  if (signed === 0n || length < 20) return
  const direction = signed > 0n ? 1 : -1
  // Leave clearance for the vertex at the tip of a short edge.
  const t = 0.5 + direction * Math.min(0.21, Math.max(0, 0.5 - 13 / length))
  const center = { x: start.x + dx * t, y: start.y + dy * t }
  const angle = Math.atan2(direction * dy, direction * dx) * 180 / Math.PI
  const size = river ? 1.14 : Math.max(0.8, 1.13 - 0.05 * depth)
  return {
    transform: `translate(${rounded(center.x)},${rounded(center.y)}) rotate(${rounded(angle)}) scale(${rounded(size)})`,
    bounds: boxAt(center, 18 * size, 18 * size),
  }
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
  // Keep outlines above neighboring fills and below the mathematical edges.
  const faceMarks = element('g', { 'pointer-events': 'none', 'aria-hidden': 'true' })
  const edgeLayer = element('g', { class: 'topo-edges' })
  const nodeLayer = element('g', { class: 'topo-nodes' })
  content.append(faceLayer, faceMarks, edgeLayer, nodeLayer)
  const items: { group: SVGGElement; selection: Selection; point: Point }[] = []
  let selectedIndex = -1, oldFocusIndex = -1
  const diagramEdges = edges.map(rule => ({ ...rule, arrow: edgeArrow(rule.edge, rule.signed, rule.river) }))
  // Place labels around every arrowhead, including those drawn on later branches.
  const boxes: Box[] = labels ? diagramEdges.flatMap(({ arrow }) => arrow ? [arrow.bounds] : []) : []

  function item(parent: SVGGElement, selection: Selection, point: Point, className: string, description: string) {
    const key = selectionKey(selection)
    const active = selectedKey === key
    const marked = highlighted.has(key)
    const label = [description, marked && 'marked', active && 'selected'].filter(Boolean).join(', ')
    const group = element('g', {
      class: className + (marked ? ' is-highlighted' : '') + (active ? ' is-selected' : ''),
      'data-anchor-x': point.x, 'data-anchor-y': point.y,
      'data-key': key, 'aria-label': label, role: onSelect ? 'button' : 'group',
    })
    if (onSelect) {
      group.setAttribute('tabindex', '-1')
      group.setAttribute('aria-pressed', String(active))
      group.dataset.pick = String(items.length)
      if (active) selectedIndex = items.length
      if (oldFocus === key) oldFocusIndex = items.length
      items.push({ group, selection, point })
    }
    svgText(group, 'title', label)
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
    const d = pathData(region.polygon)
    group.append(element('path', { d, class: 'topo-region' }))
    if (group.classList.contains('is-selected')) {
      faceMarks.append(element('path', { d, class: 'topo-face-selection' }))
    } else if (group.classList.contains('is-highlighted')) {
      faceMarks.prepend(element('path', { d, class: 'topo-face-mark' }))
    }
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
  function wellMarker(group: SVGGElement, point: Point, normal: Point = { x: 0, y: 1 }) {
    const { x, y } = point
    group.append(element('circle', { cx: x, cy: y, r: 9, class: 'topo-well-ring' }))
    group.append(element('circle', { cx: x, cy: y, r: 3.4, class: 'topo-well-dot' }))
    boxes.push(boxAt(point, 22, 22))
    if (!labels) return
    const width = wellName.length * 8.5
    // Keep the caption clear of the marker and, for a double well, the edge itself.
    const gap = 13 + Math.abs(normal.x) * width / 2 + Math.abs(normal.y) * 9
    const shift = 12 + width / 2
    for (const along of [0, shift, -shift]) {
      for (const across of [gap, -gap]) {
        const p = { x: x + across * normal.x - along * normal.y, y: y + across * normal.y + along * normal.x }
        const b = boxAt(p, width, 18)
        if (boxes.some(box => overlaps(box, b))) continue
        svgText(group, 'text', wellName, { x: rounded(p.x), y: rounded(p.y + 3), class: 'topo-well-label' })
        boxes.push(b)
        return
      }
    }
  }

  for (const { edge, arrow, signed, magnitude, river, shore, well } of diagramEdges) {
    const { start, end, side } = edge
    const dx = end.x - start.x, dy = end.y - start.y
    const length = Math.hypot(dx, dy)
    const middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }
    const normal = { x: -dy / length, y: dx / length }
    if (normal.y > 0 || (normal.y === 0 && normal.x < 0)) {
      normal.x *= -1
      normal.y *= -1
    }
    const selection: Selection = { kind: 'edge', basis: start.basis, side }
    const namedLabel = valueLabels?.get(selectionKey(selection))
    const display = namedLabel ?? numberText(magnitude)
    const description = `${well ? wellName : river ? 'River edge' : shore ? 'Shore edge' : 'Edge'}, label ${display}`
    const className = 'topo-edge' + (river ? ' is-river' : '') + (shore ? ' is-shore' : '') + (well ? ' is-well' : '') + (edge.boundary ? ' is-boundary' : '')
    const group = item(edgeLayer, selection, middle, className, description)
    const line = { x1: rounded(start.x), y1: rounded(start.y), x2: rounded(end.x), y2: rounded(end.y) }
    group.append(element('line', { ...line, class: 'topo-edge-hit' }))
    const marked = group.classList.contains('is-highlighted')
    if (marked) {
      // Trace the walk beside the edge, opposite its preferred label position.
      group.append(element('line', {
        ...line, class: 'topo-edge-mark', transform: `translate(${rounded(-7 * normal.x)} ${rounded(-7 * normal.y)})`,
      }))
    }
    group.append(element('line', {
      ...line, class: 'topo-line', 'stroke-width': river ? 4.6 : well ? 3.5 : Math.max(0.85, 2 - 0.17 * edge.depth),
    }))
    if (well) wellMarker(group, middle, normal)
    if (arrow) {
      const borderingFaces = start.vectors.filter((_, i) => i !== side).map(vector => selectionKey({ kind: 'face', vector }))
      const faceAccent = borderingFaces.includes(selectedKey) ? ' on-selected-face'
        : borderingFaces.some(key => highlighted.has(key)) ? ' on-marked-face' : ''
      group.append(element('path', {
        class: 'topo-arrow' + faceAccent, d: 'M6.5,0 L-5,-5.4 L-3.8,0 L-5,5.4 Z', transform: arrow.transform,
      }))
    }
    if (!labels || length < 36) continue
    const font = Math.max(9, 13.8 - edge.depth * 0.9)
    const w = display.length * font * 0.65 + 3
    if (w > length * 0.78) continue
    // On a diagonal, a horizontal teaching label needs room for its width as well as its height.
    const clearance = (Math.abs(normal.x)*w + Math.abs(normal.y)*(font+1))/2 + 6
    const offset = Math.max(well ? 21 : 10, namedLabel ? clearance : 0)
    const offsets = [offset, marked ? -Math.max(offset,17) : -offset]
    // If the midpoint is crowded, try toward the tail first so the label clears the head.
    const shift = signed > 0n ? -.22 : .22
    const positions = [0, shift, -shift].flatMap(along => offsets.map(across => ({
      x: middle.x + dx * along + normal.x * across, y: middle.y + dy * along + normal.y * across,
    })))
    if (well && namedLabel) {
      // A teaching label can sit closer to the line once clear of the double-well marker.
      for (const along of [.27, -.27]) for (const across of [clearance, -clearance]) {
        positions.push({ x: middle.x + dx * along + normal.x * across, y: middle.y + dy * along + normal.y * across })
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
    const group = item(nodeLayer, { kind: 'vertex', basis: node.basis }, node, 'topo-node' + (focusNode ? ' is-focus' : '') + (well ? ' is-well' : ''), description)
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
