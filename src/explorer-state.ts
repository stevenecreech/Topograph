import { abs, det, gcd, ID, type Form, type Mat, type Vec } from './math/core'
import { laxVector, type Side } from './math/topology'

export type Route = 'home' | 'explore'
export type Selection =
  | { kind: 'face'; vector: Vec }
  | { kind: 'edge'; basis: Mat; side: Side }
  | { kind: 'vertex'; basis: Mat }

export interface Camera {
  x: number
  y: number
  zoom: number
}

export interface ExplorerState {
  route: Route
  form: Form
  focus: Mat
  depth: number
  labels: boolean
  selection: Selection | null
  camera: Camera
}

export const MIN_ZOOM = 0.35
export const MAX_ZOOM = 6
export const MAX_PAN = 1_000_000

export interface Preset {
  name: string
  form: Form
  caption: string
}

export const presets: readonly Preset[] = [
  { name: 'Sum of two squares', form: [1n, 0n, 1n],
    caption: 'The two faces of value 1 meet along the edge at the well.' },
  { name: 'Hexagonal form', form: [1n, 1n, 1n],
    caption: 'Three faces of value 1 meet at a single well vertex.' },
  { name: 'Squares with weight five', form: [1n, 0n, 5n],
    caption: 'The coordinate faces have values 1 and 5. Their shared edge marks the well.' },
  { name: 'Second class of discriminant −20', form: [2n, 2n, 3n],
    caption: 'This form has discriminant −20 and minimum value 2.' },
  { name: 'Pell form for 2', form: [1n, 0n, -2n],
    caption: 'Follow the river between the positive and negative faces.' },
  { name: 'Pell form for 3', form: [1n, 0n, -3n],
    caption: 'The river passes between the coordinate faces of values 1 and −3.' },
  { name: 'Pell form for 61', form: [1n, 0n, -61n],
    caption: 'The negative Pell equation has a solution along this river at x = 29718 and y = 3805.' },
  { name: 'Product of coordinates', form: [0n, 1n, 0n],
    caption: 'The two coordinate lakes share an edge, forming a weir (or double lake).' },
  { name: 'Difference of squares', form: [1n, 0n, -1n],
    caption: 'The two diagonals give the lakes at the ends of a finite river.' },
  { name: 'A single square', form: [1n, 0n, 0n],
    caption: 'The vertical coordinate face is a lake. Every neighboring face has value 1.' },
  { name: 'Discriminant 73', form: [3n, 7n, -2n],
    caption: 'At the coordinate edge, the two end faces have values 8 and −6.' },
]

export function defaultState(route: Route = 'home'): ExplorerState {
  return {
    route, form: presets[0].form, focus: ID, depth: 4, labels: true,
    selection: null, camera: { x: 0, y: 0, zoom: 1 },
  }
}

const integer = /^[+-]?\d+$/

function integers(source: string, length: number): bigint[] | null {
  const parts = source.split(',').map(part => part.trim())
  if (parts.length !== length || !parts.every(part => integer.test(part))) return null
  return parts.map(part => BigInt(part))
}

/** Parses homogeneous quadratic monomials, repeated terms and standalone zero. */
export function parseForm(input: string): Form {
  let source = input.trim().toLowerCase()
    .replace(/^f\s*\(\s*x\s*,\s*y\s*\)\s*=\s*/, '')
    .replace(/−/g, '-').replace(/²/g, '^2').replace(/[×·⋅]/g, '*')
  if (source.includes(',')) {
    if (source.startsWith('[') && source.endsWith(']') || source.startsWith('(') && source.endsWith(')')) {
      source = source.slice(1, -1)
    }
    const values = integers(source, 3)
    if (values) return [values[0], values[1], values[2]]
    throw new Error('Enter three integer coefficients, such as [3, 2, −5].')
  }

  const coefficients: [bigint, bigint, bigint] = [0n, 0n, 0n]
  const term = /([+-]?)\s*(?:(?:(\d+)\s*(?:\*\s*)?)?(x\s*\^\s*2|y\s*\^\s*2|[xy]\s*\*?\s*[xy])|0+)\s*/gy
  let position = 0
  while (position < source.length) {
    const match = term.exec(source)
    if (!match || position > 0 && match[1] === '') break
    if (match[3]) {
      const variables = match[3].replace(/[\s*]/g, '')
      const index = variables === 'xy' || variables === 'yx' ? 1 : variables.startsWith('x') ? 0 : 2
      const magnitude = BigInt(match[2] ?? '1')
      coefficients[index] += match[1] === '-' ? -magnitude : magnitude
    }
    position = term.lastIndex
  }
  if (position === 0 || position !== source.length) {
    throw new Error('Use integer multiples of x², xy and y², such as 3x² + 2xy − 5y².')
  }
  return coefficients
}

function polynomial(f: Form, variables: readonly string[], minus: string): string {
  let result = ''
  f.forEach((coefficient, index) => {
    if (coefficient === 0n) return
    if (result) result += coefficient > 0n ? ' + ' : ` ${minus} `
    else if (coefficient < 0n) result = minus
    const magnitude = abs(coefficient)
    if (magnitude !== 1n || variables[index] === '') result += magnitude.toString()
    result += variables[index]
  })
  return result || '0'
}

export function formText(f: Form): string {
  return polynomial(f, ['x²', 'xy', 'y²'], '−')
}

export function formTeX(f: Form): string {
  return polynomial(f, ['x^2', 'xy', 'y^2'], '-')
}

/** The equation for a finite zero direction z = x/y uses f(z,1). */
export function slopePolynomialTeX(f: Form): string {
  return polynomial(f, ['z^2', 'z', ''], '-')
}

function basisFrom(text: string): Mat | null {
  const entries = integers(text, 4)
  if (!entries) return null
  const basis: Mat = [entries[0], entries[1], entries[2], entries[3]]
  return det(basis) === 1n ? basis : null
}

function selectionFrom(text: string): Selection | null {
  const [kind, coordinates, side, extra] = text.split(':')
  if (!coordinates || extra !== undefined) return null
  if (kind === 'face' && side === undefined) {
    const entries = integers(coordinates, 2)
    if (!entries || gcd(entries[0], entries[1]) !== 1n) return null
    return { kind, vector: laxVector([entries[0], entries[1]]) }
  }
  const basis = basisFrom(coordinates)
  if (!basis) return null
  if (kind === 'vertex' && side === undefined) return { kind, basis }
  if (kind === 'edge' && /^[012]$/.test(side ?? '')) {
    return { kind, basis, side: Number(side) as Side }
  }
  return null
}

function cameraFrom(text: string): Camera | null {
  const parts = text.split(',')
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
  if (parts.length !== 3 || !parts.every(part => decimal.test(part))) return null
  const [x, y, zoom] = parts.map(Number)
  if (Math.abs(x) > MAX_PAN || Math.abs(y) > MAX_PAN || zoom < MIN_ZOOM || zoom > MAX_ZOOM) return null
  return { x, y, zoom }
}

/** A malformed option falls back independently, so the rest of a shared link still works. */
export function parseHash(hash: string): ExplorerState {
  const [path, query] = hash.replace(/^#/, '').split('?')
  const state = defaultState(path === '/explore' ? 'explore' : 'home')
  const params = new URLSearchParams(query)
  const form = integers(params.get('f') ?? '', 3)
  if (form) state.form = [form[0], form[1], form[2]]
  state.focus = basisFrom(params.get('focus') ?? '') ?? ID
  const depth = params.get('depth') ?? ''
  if (/^[1-8]$/.test(depth)) state.depth = Number(depth)
  state.labels = !['0', 'false'].includes(params.get('labels') ?? '')
  state.camera = cameraFrom(params.get('camera') ?? '') ?? state.camera
  state.selection = selectionFrom(params.get('select') ?? '')
  return state
}

export function toHash(state: ExplorerState): string {
  const params = new URLSearchParams()
  const initial = defaultState(state.route)
  if (state.form.join() !== initial.form.join()) params.set('f', state.form.join())
  if (state.focus.join() !== ID.join()) params.set('focus', state.focus.join())
  if (state.depth !== initial.depth) params.set('depth', state.depth.toString())
  if (!state.labels) params.set('labels', '0')
  const { x, y, zoom } = state.camera
  if (x !== 0 || y !== 0 || zoom !== 1) params.set('camera', [x, y, zoom].join())
  const selected = state.selection
  if (selected?.kind === 'face') params.set('select', 'face:' + laxVector(selected.vector).join())
  if (selected?.kind === 'edge') params.set('select', `edge:${selected.basis.join()}:${selected.side}`)
  if (selected?.kind === 'vertex') params.set('select', 'vertex:' + selected.basis.join())
  const query = params.toString().replace(/%2C/g, ',').replace(/%3A/g, ':')
  const path = state.route === 'explore' ? '#/explore' : '#/'
  return query ? path + '?' + query : path
}
