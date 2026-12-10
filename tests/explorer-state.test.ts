import { describe, expect, it } from 'vitest'
import { defaultState, formTeX, formText, parseForm, parseHash, presets, toHash, type ExplorerState, type Selection } from '../src/explorer-state'
import { ID, type Form } from '../src/math/core'

describe('form entry and mathematical display', () => {
  it('accepts coefficient triples, Unicode and ordinary typed expressions', () => {
    const expected = [3n, 2n, -5n]
    for (const input of [
      '[3, 2, −5]', '3,2,-5', '(+3,2,-5)', '3x^2 + 2xy - 5y^2',
      'f(x, y) = 3x² + 2·x·y − 5y²', '  -5 * y*y + 3 * x ^ 2 + 2 yx   ',
      'x² + 2x² + 4xy - 2xy - 5y² + 0',
    ]) expect(parseForm(input)).toEqual(expected)
    expect(parseForm('x² - x²')).toEqual([0n, 0n, 0n])
    expect(parseForm('0')).toEqual([0n, 0n, 0n])
  })

  it('rejects trailing material, malformed signs and nonquadratic or noninteger terms', () => {
    for (const input of [
      'x² + y² trailing', 'x² y²', 'x² + -y²', 'x² +', 'x^3', '1.5xy',
      '1 2x²', '2x', 'x² + 3', 'x² * y²', 'alert(1)', '[1,0,1)', '1,2', '', '2e3xy',
    ]) expect(() => parseForm(input)).toThrow()
  })

  it('round-trips arbitrary coefficients without converting them through Number', () => {
    const huge = 3n ** 150n
    const forms: Form[] = [[-huge, huge + 1n, -1n], [0n, -1n, 1n], [0n, 0n, 0n]]
    for (const form of [...forms, ...presets.map(preset => preset.form)]) {
      expect(parseForm(formText(form))).toEqual(form)
      expect(parseForm(formTeX(form))).toEqual(form)
      expect(parseForm(form.join(','))).toEqual(form)
    }
    expect(presets).toHaveLength(11)
    expect(new Set(presets.map(preset => preset.form.join())).size).toBe(11)
    expect(formText([-1n, 0n, 1n])).toBe('−x² + y²')
    expect(formTeX([0n, -1n, -3n])).toBe('-xy - 3y^2')
  })
})

describe('shareable explorer state', () => {
  it('opens either route, omits defaults and accepts the brief’s example', () => {
    expect(parseHash('')).toEqual(defaultState())
    expect(toHash(defaultState())).toBe('#/')
    expect(toHash(defaultState('explore'))).toBe('#/explore')
    const state = parseHash('#/explore?f=1,0,-2')
    expect(state.form).toEqual([1n, 0n, -2n])
    expect(toHash(state)).toBe('#/explore?f=1,0,-2')
  })

  it('round-trips every selection and preserves high-precision coefficients and camera values', () => {
    const huge = 5n ** 100n
    const focus = [1n, huge, 0n, 1n] as const
    const selections: Selection[] = [
      { kind: 'edge', basis: ID, side: 2 },
      { kind: 'vertex', basis: focus },
      { kind: 'face', vector: [huge, -1n] },
    ]
    for (const route of ['home', 'explore'] as const) {
      for (const selection of selections) {
        const state: ExplorerState = {
          ...defaultState(route), form: [-huge, 0n, huge + 1n], focus,
          depth: 8, labels: false, camera: { x: -1e-15, y: 3.141592653589793, zoom: 1.23456789 }, selection,
        }
        expect(parseHash(toHash(state))).toEqual(state)
      }
    }
    expect(parseHash('#/explore?select=face:-2,1').selection).toEqual({ kind: 'face', vector: [2n, -1n] })
  })

  it('recovers independently from invalid bases, selections, depths and viewports', () => {
    const state = parseHash('#/explore?f=1,1,1&focus=1,0,0,-1&depth=1e9&camera=0,0,Infinity&labels=0&select=face:3,6')
    expect(state).toEqual({ ...defaultState('explore'), form: [1n, 1n, 1n], labels: false })
    for (const bad of ['face:0,0', 'edge:1,0,0,1:9', 'vertex:1,1,1,1', 'vertex:1,0,0,1:0']) {
      expect(parseHash('#/?select=' + bad).selection).toBeNull()
    }
    for (const camera of ['0,0,0', '1,,1', '0,0,1e999', '1e99,0,1']) {
      expect(parseHash('#/?camera=' + camera).camera).toEqual(defaultState().camera)
    }
    expect(parseHash('#/explore?f=2,broken,3&depth=6')).toEqual({ ...defaultState('explore'), depth: 6 })
  })
})
