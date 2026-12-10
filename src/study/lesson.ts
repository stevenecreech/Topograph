import { discriminant, ID, isSquare, type Form, type Mat, type Vec } from '../math/core'
import type { Selection } from '../explorer-state'

export const T=String.raw
export const squares:Form=[1n,0n,1n], hex:Form=[1n,1n,1n], pell:Form=[1n,0n,-2n]
export const face=(vector:Vec):Selection=>({kind:'face',vector})
export const edge=(basis:Mat=ID,side:0|1|2=2):Selection=>({kind:'edge',basis,side})
export const vertex=(basis:Mat=ID):Selection=>({kind:'vertex',basis})
export const positive=(f:Form)=>discriminant(f)<0n && f[0]>0n
export const river=(f:Form)=>discriminant(f)>0n && !isSquare(discriminant(f))
export interface Frame {
  title:string; text:string; tex:string; focus?:Mat; select?:Selection; marks?:Selection[]; form?:Form
  /** Draw a second panel for g = f ∘ M, with all marked objects in the new coordinates. */
  compareInBasis?: Mat
  /** Draw another form with its own markings when no change of basis is given. */
  compareWith?: {form:Form; marks:Selection[]; select?:Selection; labelBasis?:Mat}
  detail?: {title:string; paragraphs:readonly string[]}
  expandDiscriminant?: boolean
  labelBasis?: Mat
}
export interface Lesson {
  slug:string; title:string; form:Form
  bigIdea: readonly string[]
  result?: { title: string; statement: string; figure?: string }
  labelHomeEdge?: boolean | 'faces'
  definitions?: readonly {
    title: string
    entries: readonly (readonly [term:string, meaning:string])[]
  }[]
  accepts?:(f:Form)=>boolean
  proof?:(f:Form)=>Frame[]
  frames:(f:Form,parameter:number)=>Frame[]
}
