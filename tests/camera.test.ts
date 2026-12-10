import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCamera } from '../src/topograph/camera'

class TestSVG extends EventTarget {
  style = { touchAction: '', userSelect: '' }
  classList = { add: vi.fn(), remove: vi.fn() }
  viewBox = { baseVal: { x: -430, y: -235, width: 860, height: 470 } }
  clientHeight = 940
  // Two screen pixels per SVG unit, with the origin at screen pixel (40,80).
  getScreenCTM() {
    return { inverse: () => ({ a: 0.5, b: 0, c: 0, d: 0.5, e: -20, f: -40 }) }
  }
}

function dispatch(svg: TestSVG, name: string, properties: object = {}) {
  const event = Object.assign(new Event(name, { cancelable: true }), properties)
  svg.dispatchEvent(event)
  return event
}

function setup(options: Parameters<typeof createCamera>[1] = {}) {
  const svg = new TestSVG()
  const events = { onChange: vi.fn(), onCommit: vi.fn() }
  const controller = createCamera(svg as unknown as SVGSVGElement, { ...events, ...options })
  const group = { setAttribute: vi.fn() }
  controller.setWorld(group as unknown as SVGGElement)
  const pointer = (name: string, id: number, x: number, y: number) =>
    dispatch(svg, name, { pointerId: id, clientX: x, clientY: y, button: 0 })
  return { svg, events, controller, group, pointer }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', {
    cancelAnimationFrame: vi.fn(),
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    matchMedia: () => ({ matches: true }),
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('graph camera input', () => {
  it('limits a reading diagram’s drag and leaves page scrolling and zoom gestures available', () => {
    const { svg, controller, pointer } = setup({panOnly:true,panLimit:{x:68,y:38}})
    pointer('pointerdown',1,40,80)
    pointer('pointermove',1,800,-400)
    pointer('pointerup',1,800,-400)
    expect(controller.getCamera()).toEqual({x:68,y:-38,zoom:1})
    expect(dispatch(svg,'wheel',{deltaY:50}).defaultPrevented).toBe(false)
    expect(dispatch(svg,'keydown',{key:'+'}).defaultPrevented).toBe(false)
    expect(svg.style.touchAction).toBe('pan-y pinch-zoom')
    dispatch(svg,'keydown',{key:'Home'})
    expect(controller.getCamera()).toEqual({x:0,y:0,zoom:1})
  })

  it('anchors wheel zoom to the cursor in viewBox coordinates and commits after a gesture', () => {
    const { svg, group, controller, events } = setup()
    controller.setCamera({ x: 12, y: -4, zoom: 2 })
    expect(events.onCommit).not.toHaveBeenCalled()
    const event = dispatch(svg, 'wheel', { clientX: 240, clientY: 180, deltaY: -50, deltaMode: 0 })
    expect(event.defaultPrevented).toBe(true)
    const { x, y, zoom } = controller.getCamera()
    expect((100 - x) / zoom).toBeCloseTo((100 - 12) / 2)
    expect((50 - y) / zoom).toBeCloseTo((50 + 4) / 2)
    expect(zoom).toBeGreaterThan(2)
    expect(group.setAttribute).toHaveBeenLastCalledWith('transform', `translate(${x} ${y}) scale(${zoom})`)
    vi.advanceTimersByTime(200)
    expect(events.onCommit).toHaveBeenCalledExactlyOnceWith(controller.getCamera())
  })

  it('pans a comparison diagram with the wheel and lets scrolling continue at its boundary', () => {
    const { svg, controller } = setup({panOnly:true,scrollToPan:true,panLimit:{x:50,y:40}})
    const wheel = {deltaX:12,deltaY:16,deltaMode:0}
    expect(dispatch(svg,'wheel',wheel).defaultPrevented).toBe(true)
    expect(controller.getCamera()).toEqual({x:-6,y:-8,zoom:1})
    expect(dispatch(svg,'wheel',{...wheel,ctrlKey:true}).defaultPrevented).toBe(false)
    expect(controller.getCamera()).toEqual({x:-6,y:-8,zoom:1})
    const down = {deltaX:0,deltaY:8,deltaMode:1}
    expect(dispatch(svg,'wheel',down).defaultPrevented).toBe(true)
    expect(controller.getCamera()).toEqual({x:-6,y:-40,zoom:1})
    expect(dispatch(svg,'wheel',down).defaultPrevented).toBe(false)
  })

  it('pans in SVG units, consumes drag clicks, and allows a following tap', () => {
    const { svg, pointer, controller, events } = setup()
    const click = vi.fn()
    svg.addEventListener('click', click)
    pointer('pointerdown', 1, 40, 80)
    pointer('pointermove', 1, 41, 81)
    expect(events.onChange).not.toHaveBeenCalled()
    pointer('pointermove', 1, 60, 60)
    pointer('pointerup', 1, 60, 60)
    dispatch(svg, 'click', { detail: 1 })
    expect(click).not.toHaveBeenCalled()
    expect(controller.getCamera()).toEqual({ x: 10, y: -10, zoom: 1 })
    expect(events.onCommit).toHaveBeenCalledTimes(1)
    pointer('pointerdown', 1, 60, 60)
    pointer('pointerup', 1, 60, 60)
    dispatch(svg, 'click', { detail: 1 })
    expect(click).toHaveBeenCalledTimes(1)
    expect(events.onCommit).toHaveBeenCalledTimes(1)
  })

  it('tracks a pinch midpoint and transitions into a one-finger pan without a jump', () => {
    const { pointer, controller, events } = setup()
    pointer('pointerdown', 1, 40, 80)
    pointer('pointerdown', 2, 240, 80)
    pointer('pointermove', 2, 440, 80)
    expect(controller.getCamera()).toEqual({ x: 0, y: 0, zoom: 2 })
    pointer('pointermove', 1, 80, 80)
    expect(controller.getCamera()).toEqual({ x: 20, y: 0, zoom: 1.8 })
    pointer('pointerup', 2, 440, 80)
    expect(events.onCommit).not.toHaveBeenCalled()
    pointer('pointermove', 1, 100, 120)
    pointer('pointerup', 1, 100, 120)
    expect(controller.getCamera()).toEqual({ x: 30, y: 20, zoom: 1.8 })
    expect(events.onCommit).toHaveBeenCalledTimes(1)
  })

  it('supports keyboard and button zoom, reduced motion, and listener cleanup', () => {
    const { svg, controller } = setup()
    controller.zoomBy(1.25)
    dispatch(svg, 'keydown', { key: 'ArrowLeft' })
    expect(controller.getCamera()).toEqual({ x: 36, y: 0, zoom: 1.25 })
    expect(dispatch(svg, 'keydown', { key: 'Enter' }).defaultPrevented).toBe(false)
    dispatch(svg, 'keydown', { key: 'Home' })
    expect(controller.getCamera()).toEqual({ x: 0, y: 0, zoom: 1 })
    expect(svg.style.touchAction).toBe('none')
    controller.destroy()
    expect(svg.style.touchAction).toBe('')
    expect(dispatch(svg, 'keydown', { key: '+' }).defaultPrevented).toBe(false)
    expect(controller.getCamera().zoom).toBe(1)
  })

  it('eases between view positions and commits a reset at its final frame', () => {
    let frame: FrameRequestCallback | undefined
    window.requestAnimationFrame = callback => { frame = callback; return 1 }
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false } as MediaQueryList)
    const { controller, events } = setup()
    controller.setCamera({ x: 180, y: -90, zoom: 2 })
    const start = performance.now()
    controller.reset()
    frame!(start + 120)
    expect(controller.getCamera().x).toBeGreaterThan(0)
    expect(controller.getCamera().x).toBeLessThan(180)
    expect(events.onCommit).not.toHaveBeenCalled()
    frame!(start + 250)
    expect(controller.getCamera()).toEqual({ x: 0, y: 0, zoom: 1 })
    expect(events.onCommit).toHaveBeenCalledExactlyOnceWith({ x: 0, y: 0, zoom: 1 })
  })
})
