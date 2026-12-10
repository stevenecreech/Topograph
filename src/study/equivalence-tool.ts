import { abs, content, det, discriminant, formType, ID, mul, transform, type Form, type Mat } from '../math/core'
import { equivalence, reduceForm } from '../math/reduction'
import { matrix } from '../notation'
import { formTeX, type Selection } from '../explorer-state'
import { bindPager, diagramForm, inlineTeX, landscapeWalk, link, pager, pathMarks, polynomial, renderInlineMath, stepNumber, triple } from './common'
import { toolFigure, toolFigureHelp, type ToolFigureView } from './tool-figure'

const T = String.raw
const reflect:Mat = [1n,0n,0n,-1n]
const walkViewBox = '-310 -174 620 348'

function comparisonLeg(form:Form, simplest:Form, basis:Mat) {
  const walk = landscapeWalk(form,basis)
  const name = walk.mark.kind==='river' ? 'river edge' : walk.name
  const marks:Selection[] = [...pathMarks(walk.path),{kind:'vertex',basis:ID},walk.feature]
  return {form,simplest,basis,...walk,name,marks}
}

export function compareTopographs(f:Form,g:Form) {
  const first = reduceForm(f), second = reduceForm(g)
  const match = equivalence(f,g)
  if (match.matrix && (abs(det(match.matrix))!==1n || transform(f,match.matrix).some((value,i)=>value!==g[i]))) {
    throw new Error('The change of basis did not carry the first form to the second.')
  }
  // M sends g's columns to f's. Choose corresponding bases even when the
  // two proper classes match only after reversing orientation.
  const P = match.matrix ? mul(match.matrix,second.matrix) : first.matrix
  const legs = [comparisonLeg(f,first.form,P),comparisonLeg(g,second.form,second.matrix)]
  const meeting = legs[0].path.length-1
  const last = match.matrix ? meeting+legs[1].path.length-1 : Math.max(meeting,legs[1].path.length-1)
  return {match,legs,meeting,last}
}
type Comparison = ReturnType<typeof compareTopographs>

function simplestDescription(f:Form) {
  const [a,b] = f
  switch (formType(f)) {
    case 'positive definite': return T`At the well, order the basis so that $|b|\leq a\leq c$. On a tie ($|b|=a$ or $a=c$), take $b\geq0$.`
    case 'negative definite': return 'Reduce the positive form at its well and restore the minus sign.'
    case 'semidefinite': return `The lake supplies the second basis column. Every shore face has value $${a}$.`
    case 'split': return T`Use a lake as the second basis column to obtain $ax^2+nxy$ with $n=\sqrt{D}=${b}$. Choose the shore value $0\le a<n$, here $a=${a}$.`
    case 'indefinite nonsquare': return T`Over one oriented river period, use edges with $a>0>c$. Choose the least triple $[a,b,c]$ in lexicographic order. That triple recurs on each period.`
    case 'zero': return 'Every face has value zero.'
  }
}

function comparisonProof({match,legs}:Comparison) {
  const [left,right] = legs
  if (match.matrix) {
    const M = match.matrix
    const same = transform(left.form,left.basis)
    const orientation = match.kind==='improper' ? 'The simplest forms shown above belong to two different proper classes. The first matching basis reverses orientation. ' : ''
    return `<h3>The change of basis</h3><p>${orientation}In the matching bases $P$ and $Q$, both forms have coefficients ${triple(same)}. To send a column of the second form to the first, apply $Q^{-1}$ and then $P$.</p>
      <div class="display-math">${inlineTeX(T`P=${matrix(left.basis)},\qquad Q=${matrix(right.basis)}`)}</div>
      <div class="display-math">${inlineTeX(T`M=PQ^{-1}=${matrix(M)},\qquad \det M=${det(M)}`)}</div>
      <p>Substitution gives ${inlineTeX(T`f\circ M=${formTeX(transform(left.form,M))}=g`)}.</p>`
  }
  let why:string
  if (discriminant(left.form)!==discriminant(right.form)) {
    why=`The discriminants $${discriminant(left.form)}$ and $${discriminant(right.form)}$ differ. An integral change of basis preserves the discriminant.`
  } else if (content(left.form)!==content(right.form)) {
    why=`The contents $${content(left.form)}$ and $${content(right.form)}$ differ. An integral change of basis preserves the content.`
  } else {
    const mirrored=reduceForm(transform(left.form,reflect)).form
    why=`The two simplest forms differ. After reflecting the first form, its proper representative is ${triple(mirrored)}. This also differs from ${triple(right.simplest)}.`
  }
  return `<h3>What distinguishes the forms</h3><p>${why}</p>`
}

interface Session {
  key:string
  comparison:Comparison
  views:ToolFigureView[]
}
// Retain the two independent views when the step URL changes within a pair.
let session:Session|undefined

export function renderComparison(root:HTMLElement, f:Form, g:Form, params:URLSearchParams) {
  const key = f.join(',')+'/'+g.join(',')
  if (session?.key!==key) {
    session={key,comparison:compareTopographs(f,g),views:[f,g].map(()=>({camera:{x:0,y:0,zoom:1}}))}
  }
  const {comparison,views}=session
  const {match,legs,meeting,last}=comparison
  const i=stepNumber(params,'step',last+1)
  const matched=match.kind!=='none'
  const verdict=match.kind==='proper'?'Properly equivalent':matched?'Equivalent only after reflection':'Inequivalent'
  const indices=matched ? [Math.min(i,meeting),i<meeting?0:last-i] :
    legs.map(leg=>Math.min(i,leg.path.length-1))
  const shared=legs[0].name
  const itinerary = matched ? (last===0 ? 'The home superbases already meet at the matching feature.' :
    `Follow the highlighted edges from the first home vertex to the ${shared}, then back to the second home vertex.`) :
    'Follow each highlighted walk to compare the two features.'
  const status = !matched ? 'Compare the two walks' : i===meeting ? 'At the shared '+shared :
    i<meeting ? 'First home vertex → '+shared : shared+' → second home vertex'
  const destination=matched ? meeting : last
  root.innerHTML=renderInlineMath(`<div class="answer"><h2>${verdict}</h2><p>${itinerary}</p></div>
    <div class="paired-plates comparison-plates" data-figure-group>
      ${legs.map((leg,j)=>`<figure aria-labelledby="comparison-form-${j}" aria-details="comparison-details-${j}">
        <div class="study-plate-head" id="comparison-form-${j}"><b>${j?'Second':'First'} form</b>${diagramForm(leg.form,j?'g':'f')}</div>
        <div data-plot="${j}"></div></figure>`).join('')}
      ${toolFigureHelp('Recenter returns that diagram to its walk position.')}
      ${legs.map((leg,j)=>{
      const position=indices[j], end=leg.path.length-1
      const place=position===end ? 'At the '+leg.name : position===0 ? 'Home vertex' : 'On the walk'
      return `<section class="comparison-details" id="comparison-details-${j}" aria-labelledby="comparison-form-${j}">
        <p><span class="comparison-detail-name">${j?'Second':'First'} form · </span>${place} · vertex ${position+1} of ${end+1} from home</p>
        <p><strong>Simplest form</strong> ${polynomial(leg.simplest)}</p><p>${simplestDescription(leg.simplest)}</p>
        <details><summary>Basis at this walk position</summary>
        <p>${inlineTeX(matrix(position===0?ID:leg.path[position]))} gives ${triple(transform(leg.form,position===0?ID:leg.path[position]))}.</p></details></section>`
    }).join('')}</div>
    <div class="comparison-walk"><p>${status}</p>${pager(i,last+1,'Position')}
    ${i!==destination?`<a href="${link('equivalence',params,'step',destination+1)}">${matched?'Go to the shared feature':'Go to both features'}</a>`:''}</div>
    <section class="reason">${comparisonProof(comparison)}</section>`)
  legs.forEach((leg,j)=>{
    const position=indices[j], basis=position===0 ? ID : leg.path[position]
    const selected:Selection=position===leg.path.length-1 ? leg.feature : {kind:'vertex',basis}
    toolFigure(root.querySelector('[data-plot="'+j+'"]')!,leg.form,basis,{
      name:j?'second form':'first form',selected,highlights:leg.marks,view:views[j],viewBox:walkViewBox,
    })
  })
  bindPager(root,'equivalence',params,'step',i)
}

export function renderSimplestForm(root:HTMLElement, form:Form) {
  const reduced=reduceForm(form)
  const leg=comparisonLeg(form,reduced.form,reduced.matrix)
  const end=leg.path[leg.path.length-1]
  root.innerHTML=renderInlineMath(`<div class="answer"><h2>Simplest form · ${polynomial(reduced.form)}</h2>
    <p>${simplestDescription(reduced.form)}</p></div>
    <div class="results-grid"><figure><div class="study-plate-head"><b>Input form</b>${diagramForm(form)}</div>
      <div data-simple-plot></div>
      ${toolFigureHelp('Recenter returns to the feature.')}
      <figcaption>At the ${leg.name}.</figcaption></figure>
      <section class="reason"><h3>The change of basis</h3>
      <p>The columns of $P$ give a basis in the original coordinates. Substituting them gives the simplest representative under proper equivalence.</p>
      <div class="display-math">${inlineTeX(T`P=${matrix(reduced.matrix)},\qquad \det P=1`)}</div>
      <div class="display-math">${inlineTeX(T`f\circ P=${formTeX(reduced.form)}`)}</div>
      <a href="#/equivalence?f=${form.join()}&amp;g=${reduced.form.join()}">Trace the walk to this form</a></section></div>`)
  toolFigure(root.querySelector('[data-simple-plot]')!,form,end,{
    name:'input form',selected:leg.feature,highlights:leg.marks,viewBox:walkViewBox,
  })
}
