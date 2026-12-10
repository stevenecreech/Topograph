import { MAX_PAN, MAX_ZOOM, MIN_ZOOM, type Camera } from '../explorer-state'

interface Point { x: number; y: number }
interface Pointer { point: Point; start: Point; clientStart: Point }
interface CameraOptions {
  /** Immediate visual changes, including intermediate animation frames. */
  onChange?(camera: Camera): void
  /** A reader has finished moving the camera. Suitable for updating the URL. */
  onCommit?(camera: Camera): void
  panLimit?: Point
  panOnly?: boolean
  /** Route wheel and one-finger scrolling gestures to a pan-only diagram. */
  scrollToPan?: boolean
}

const HOME: Camera = { x: 0, y: 0, zoom: 1 }
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** Keep the world point under the old anchor directly beneath the new one. */
function anchored(camera: Camera, from: Point, to: Point, factor: number): Camera {
  const zoom = clamp(camera.zoom * factor, MIN_ZOOM, MAX_ZOOM)
  const ratio = zoom / camera.zoom
  return {
    x: to.x - (from.x - camera.x) * ratio,
    y: to.y - (from.y - camera.y) * ratio,
    zoom,
  }
}

/** Camera translation is in outer SVG coordinates, independent of pixel density or zoom. */
export function createCamera(svg: SVGSVGElement, options: CameraOptions) {
  const { panLimit = { x: MAX_PAN, y: MAX_PAN }, panOnly = false, scrollToPan = false } = options
  let camera = { ...HOME }
  let world: SVGGElement | undefined
  let frame = 0
  let wheelTimer = 0
  let dragged = false
  let blockPointerClick = false
  const pointers = new Map<number, Pointer>()
  const listeners = new AbortController()
  const { signal } = listeners
  const originalTouchAction = svg.style.touchAction
  const originalUserSelect = svg.style.userSelect
  svg.style.touchAction = panOnly ? (scrollToPan ? 'pinch-zoom' : 'pan-y pinch-zoom') : 'none'
  svg.style.userSelect = 'none'

  function paint() {
    world?.setAttribute('transform', `translate(${camera.x} ${camera.y}) scale(${camera.zoom})`)
  }

  function update(next: Camera) {
    camera = {
      x: clamp(next.x, -panLimit.x, panLimit.x),
      y: clamp(next.y, -panLimit.y, panLimit.y),
      zoom: panOnly ? 1 : clamp(next.zoom, MIN_ZOOM, MAX_ZOOM),
    }
    paint()
    options.onChange?.({ ...camera })
  }

  function stopTiming() {
    window.cancelAnimationFrame(frame)
    window.clearTimeout(wheelTimer)
    frame = 0
    wheelTimer = 0
  }

  function moveTo(next: Camera, animate: boolean, commit: boolean) {
    stopTiming()
    if (!Number.isFinite(next.x) || !Number.isFinite(next.y) || !Number.isFinite(next.zoom)) return
    if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update(next)
      if (commit) options.onCommit?.({ ...camera })
      return
    }
    const start = camera
    const started = performance.now()
    function tick(time: number) {
      const t = clamp((time - started) / 240, 0, 1)
      const eased = 1 - (1 - t) ** 3
      update({
        x: start.x + (next.x - start.x) * eased,
        y: start.y + (next.y - start.y) * eased,
        zoom: start.zoom + (next.zoom - start.zoom) * eased,
      })
      if (t < 1) frame = window.requestAnimationFrame(tick)
      else {
        frame = 0
        if (commit) options.onCommit?.({ ...camera })
      }
    }
    frame = window.requestAnimationFrame(tick)
  }

  function svgPoint(event: MouseEvent): Point | undefined {
    const matrix = svg.getScreenCTM()?.inverse()
    if (!matrix || !Number.isFinite(matrix.a)) return
    return {
      x: matrix.a * event.clientX + matrix.c * event.clientY + matrix.e,
      y: matrix.b * event.clientX + matrix.d * event.clientY + matrix.f,
    }
  }

  function zoomBy(factor: number) {
    if (panOnly || !Number.isFinite(factor) || factor <= 0) return
    const { x, y, width, height } = svg.viewBox.baseVal
    const center = { x: x + width / 2, y: y + height / 2 }
    moveTo(anchored(camera, center, center, factor), false, true)
  }

  function startPointer(event: PointerEvent) {
    if (event.button !== 0) return
    const point = svgPoint(event)
    if (!point) return
    // Commit any pending wheel gesture before starting an independent click or drag.
    if (wheelTimer) options.onCommit?.({ ...camera })
    stopTiming()
    if (!pointers.size) {
      dragged = false
      blockPointerClick = false
    }
    pointers.set(event.pointerId, {
      point, start: point, clientStart: { x: event.clientX, y: event.clientY },
    })
    if (pointers.size > 1) {
      dragged = true
      blockPointerClick = true
    }
    // Keeping capture on the original graph element preserves a tap's click target.
    if (event.isTrusted) (event.target as Element).setPointerCapture(event.pointerId)
  }

  function movePointer(event: PointerEvent) {
    const pointer = pointers.get(event.pointerId)
    const next = pointer && svgPoint(event)
    if (!pointer || !next) return
    if (pointers.size > 1) {
      const [a, b] = pointers.values()
      const before = middle(a.point, b.point)
      const span = distance(a.point, b.point)
      pointer.point = next
      const after = middle(a.point, b.point)
      const newSpan = distance(a.point, b.point)
      update(anchored(camera, before, after, !panOnly && span && newSpan ? newSpan / span : 1))
    } else {
      const previous = dragged ? pointer.point : pointer.start
      pointer.point = next
      if (!dragged && distance(pointer.clientStart, { x: event.clientX, y: event.clientY }) < 4) return
      update(anchored(camera, previous, next, 1))
    }
    dragged = true
    blockPointerClick = true
    svg.classList.add('is-panning')
    event.preventDefault()
  }

  function endPointer(event: PointerEvent) {
    if (!pointers.delete(event.pointerId) || pointers.size) return
    svg.classList.remove('is-panning')
    if (dragged) options.onCommit?.({ ...camera })
    dragged = false
  }

  function wheel(event: WheelEvent) {
    const point = svgPoint(event)
    if (!point || event.deltaY === 0) return
    event.preventDefault()
    stopTiming()
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? svg.clientHeight : 1
    const delta = clamp(event.deltaY * units, -600, 600)
    update(anchored(camera, point, point, Math.exp(-delta * 0.0025)))
    wheelTimer = window.setTimeout(() => {
      wheelTimer = 0
      options.onCommit?.({ ...camera })
    }, 140)
  }

  function panWheel(event: WheelEvent) {
    if (!event.cancelable || event.ctrlKey || event.metaKey) return
    const matrix = svg.getScreenCTM()?.inverse()
    if (!matrix || !Number.isFinite(matrix.a)) return
    const horizontal = event.shiftKey && event.deltaX === 0
    const dx = horizontal ? event.deltaY : event.deltaX
    const dy = horizontal ? 0 : event.deltaY
    const unit = event.deltaMode === 1 ? 16 : 1
    const px = dx * (event.deltaMode === 2 ? svg.clientWidth : unit)
    const py = dy * (event.deltaMode === 2 ? svg.clientHeight : unit)
    const x = clamp(camera.x - matrix.a*px - matrix.c*py, -panLimit.x, panLimit.x)
    const y = clamp(camera.y - matrix.b*px - matrix.d*py, -panLimit.y, panLimit.y)
    if (x === camera.x && y === camera.y) return // Let the page scroll at the boundary.
    event.preventDefault()
    moveTo({ x, y, zoom:camera.zoom }, false, true)
  }

  function keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    const step = event.shiftKey ? 100 : 36
    switch (event.key) {
      case '+': case '=': case '-': case '_':
        if (panOnly) return
        zoomBy(event.key === '-' || event.key === '_' ? 1 / 1.25 : 1.25)
        break
      case 'Home': moveTo(HOME, !panOnly, true); break
      case 'ArrowLeft': case 'ArrowRight': case 'ArrowUp': case 'ArrowDown': {
        if (event.target !== svg) return // Graph elements use these keys for inspection.
        const x = event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0
        const y = event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0
        moveTo({ ...camera, x: camera.x + x, y: camera.y + y }, false, true)
        break
      }
      default: return
    }
    event.preventDefault()
  }

  svg.addEventListener('pointerdown', startPointer, { signal })
  svg.addEventListener('pointermove', movePointer, { passive: false, signal })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    svg.addEventListener(name, endPointer, { signal })
  }
  svg.addEventListener('click', event => {
    if (blockPointerClick && event.detail > 0) {
      event.stopImmediatePropagation()
      event.preventDefault()
    }
  }, { capture: true, signal })
  if (!panOnly) svg.addEventListener('wheel', wheel, { passive: false, signal })
  else if (scrollToPan) svg.addEventListener('wheel', panWheel, { passive: false, signal })
  svg.addEventListener('keydown', keydown, { signal })

  return {
    setWorld(group: SVGGElement) { world = group; paint() },
    getCamera(): Camera { return { ...camera } },
    setCamera(next: Camera, animate = false) { moveTo(next, animate, false) },
    zoomBy,
    reset(animate = true) { moveTo(HOME, animate, true) },
    destroy() {
      stopTiming()
      listeners.abort()
      pointers.clear()
      svg.classList.remove('is-panning')
      svg.style.touchAction = originalTouchAction
      svg.style.userSelect = originalUserSelect
    },
  }
}
