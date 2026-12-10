import katex from 'katex'
import { defaultState, formTeX, toHash, type Selection } from '../explorer-state'
import { abs, det, discriminant, ID, inverse, mul, transform, type Form, type Mat, type Vec } from '../math/core'
import { crossEdge, descend, faces, laxVector, SIDES, vertexKey } from '../math/topology'
import { reduceForm } from '../math/reduction'
import { basisAtFace } from '../topograph/radial-layout'

export const math = (tex: string) => katex.renderToString(tex)
// Compose tool prose with the same inline TeX delimiters as the reading chapters.
export const inlineTeX = (tex: string) => '$' + tex + '$'
export const polynomial = (f: Form) => inlineTeX(formTeX(f))
export const triple = (f: Form) => inlineTeX(`[${f.join(',\\,')}]`)

export function diagramForm(form: Form, symbol?: 'f'|'g', expandDiscriminant = false) {
  const equation = (symbol ? symbol+'(x,y)=' : '') + formTeX(form)
  let label = symbol ? `D(${symbol})=` : 'D='
  if (expandDiscriminant) {
    const [a,b,c] = form.map(n => n<0n ? `(${n})` : String(n))
    label += `${b}^2-4\\cdot${a}\\cdot${c}=`
  }
  return `<span class="diagram-form">${inlineTeX(equation)}<span class="form-discriminant">Discriminant ${inlineTeX(label+discriminant(form))}</span></span>`
}

export function renderInlineMath(text: string) {
  // Typeset adjacent punctuation with the end of the formula. KaTeX can still
  // break a long expression at its internal operators.
  return text.replace(/([([“‘]*)\$([^$]+)\$([.,;:!?)\]…’”]*)/g,
    (_, opening: string, tex: string, closing: string) => {
      const before = opening ? `\\text{${opening}}` : ''
      const after = closing ? `\\text{${closing}}` : ''
      return math(before + tex + after)
    })
}
export const signed = (n: bigint) => String(n).replace('-', '−')
export function explorer(f: Form, focus: Mat = ID, selection: Selection | null = null, depth?: number) {
  const state = defaultState('explore')
  return toHash({ ...state, form:f, focus, selection, depth:depth ?? state.depth })
}
export function faceLink(f:Form, v:Vec) {
  return explorer(f,basisAtFace(v),{kind:'face',vector:v})+'&center=face'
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

export function landscapeWalk(f:Form, basis:Mat = reduceForm(f).matrix) {
  // A reduced definite basis gives a well edge or an edge incident to the well.
  // Pick the well vertex in reduced coordinates, identically for both forms.
  const at = discriminant(f)<0n ? mul(basis,descend(transform(f,basis)).basis) : basis
  // Swapping columns preserves a reflected lax superbase in the oriented drawing.
  const target:Mat = det(at)>0n ? at : [at[1],at[0],at[3],at[2]]
  // The guide has its unique well at target. Its descent visits the adjacent
  // vertices from home, including every turn along a shore or river.
  const guide = transform([1n,-1n,1n],inverse(target))
  const path = [...descend(guide).path]
  path[path.length-1] = target
  const mark = descend(f,target).landmark
  let feature:Selection
  if (mark.kind==='lake') feature={kind:'face',vector:laxVector([basis[1],basis[3]])}
  else if (mark.kind==='river') feature={kind:'edge',basis:target,side:2}
  else if (mark.kind==='double-well') feature={kind:'edge',basis:target,side:mark.edge}
  else feature={kind:'vertex',basis:target}
  return {path, mark, feature, name:landmarkName(f,mark)}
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
