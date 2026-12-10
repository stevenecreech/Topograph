import katex from 'katex'
import { defaultState, formTeX, toHash, type Selection } from '../explorer-state'
import { abs, discriminant, ID, inverse, transform, type Form, type Mat, type Vec } from '../math/core'
import { crossEdge, descend, faces, SIDES, vertexKey } from '../math/topology'
import { reduceForm } from '../math/reduction'
import { basisAtFace } from '../topograph/radial-layout'
import { renderRadial } from '../topograph/radial'

export const math = (tex: string) => katex.renderToString(tex)
export const polynomial = (f: Form) => math(formTeX(f))
export const triple = (f: Form) => math(`[${f.join(',\\,')}]`)
export const signed = (n: bigint) => String(n).replace('-', '−')
export function explorer(f: Form, focus: Mat = ID, selection: Selection | null = null, depth?: number) {
  const state = defaultState('explore')
  return toHash({ ...state, form:f, focus, selection, depth:depth ?? state.depth })
}
export function faceLink(f:Form, v:Vec) {
  return explorer(f,basisAtFace(v),{kind:'face',vector:v})+'&center=face'
}

export function plate(host: Element, form: Form, focus: Mat = ID, selected: Selection | null = null,
                      highlights: Selection[] = [], depth = 2) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','-395 -210 790 420')
  svg.classList.add('study-graph')
  host.replaceChildren(svg)
  const world = renderRadial(svg,{ form,focus,selected,highlights,depth,labels:true,onSelect(s) {
    location.hash = s.kind === 'face' ? faceLink(form,s.vector) : explorer(form,s.basis,s)
  } })
  return { svg, world }
}

export function pathMarks(path: Mat[]): Selection[] {
  const result: Selection[] = []
  for (let i=1; i<path.length; i++) {
    const basis = path[i-1], next = vertexKey(path[i])
    const side = SIDES.find(s => vertexKey(crossEdge(basis,s)) === next)
    if (side !== undefined) result.push({kind:'edge',basis,side})
  }
  return result
}

export function landmarkName(f: Form, mark: ReturnType<typeof descend>['landmark']) {
  switch (mark.kind) {
    case 'simple-well': return f[0]<0n ? 'simple well of −f' : 'simple well'
    case 'double-well': return f[0]<0n ? 'double well of −f' : 'double well'
    case 'river': return 'river'
    case 'lake': return mark.lakeFaces.length === 2 ? 'adjacent lakes' : 'lake shore'
    case 'zero': return 'zero form'
  }
}

export function markAt(f:Form,basis:Mat): Selection {
  const {landmark} = descend(f,basis)
  if (landmark.kind==='river') return {kind:'edge',basis,side:landmark.riverEdges[0]}
  if (landmark.kind==='double-well') return {kind:'edge',basis,side:landmark.edge}
  if (landmark.kind==='lake') return {kind:'face',vector:faces(basis)[landmark.lakeFaces[0]]}
  return {kind:'vertex',basis}
}

export function landscapeWalk(f:Form) {
  const descent = descend(f)
  const path = [...descent.path]
  let mark = descent.landmark
  if (discriminant(f) > 0n) {
    const target = reduceForm(f).matrix
    // [1,-1,1] has its unique simple well at the identity vertex. Moving
    // that well to target lets descent trace the intervening tree edges,
    // even when two reductions enter the river at different vertices.
    const guide = transform([1n,-1n,1n],inverse(target))
    const alignment = descend(guide,descent.basis)
    const [, ...shoreOrRiver] = alignment.path
    path.push(...shoreOrRiver)
    if (path.length > 1) path[path.length-1] = target
    else if (target.join() !== ID.join()) path.push(target)
    mark = descend(f,target).landmark
  }
  return {path, mark, name:landmarkName(f,mark)}
}

export function integer(text:string, name:string, bound:bigint) {
  const raw=text.trim().replace(/−/g,'-')
  if (!/^[+-]?\d+$/.test(raw)) throw new Error(`Enter an integer for ${name}.`)
  if (raw.length>100 || abs(BigInt(raw))>bound) throw new Error(`Use |${name}| ≤ ${bound} for this browser calculation.`)
  return BigInt(raw)
}
export function pager(index:number,count:number,noun='Step') {
  return `<div class="stepper"><button type="button" data-back ${index===0?'disabled':''}>Back</button><span>${noun} ${index+1} of ${count}</span><button type="button" data-next ${index+1===count?'disabled':''}>Next</button></div>`
}
export function stepNumber(params:URLSearchParams,key:string,count:number) {
  const n=Number(params.get(key)??1)
  return Math.max(0,Math.min(count-1,Number.isSafeInteger(n)?n-1:0))
}
export function link(tool:string,params:URLSearchParams,key:string,value:number) {
  const p=new URLSearchParams(params)
  p.set(key,String(value))
  return '#/'+tool+'?'+p
}
export function bindPager(root:HTMLElement,tool:string,params:URLSearchParams,key:string,i:number) {
  root.querySelector<HTMLButtonElement>('[data-back]')!.onclick=()=>{location.hash=link(tool,params,key,i)}
  root.querySelector<HTMLButtonElement>('[data-next]')!.onclick=()=>{location.hash=link(tool,params,key,i+2)}
}
