import { formTeX, parseForm, type Selection } from '../explorer-state'
import { abs, apply, content, det, discriminant, evaluate, ID, inverse, isSquare, mul, sqrtFloor, transform, type Form, type Mat, type Vec } from '../math/core'
import { descend, faces } from '../math/topology'
import { classNumbers, enumerateClasses, equivalence, reduceForm, riverPeriod, splitRiver } from '../math/reduction'
import { hasSolutions, representations, type PrimitiveSolutions } from '../math/representations'
import { column, matrix } from '../notation'
import { basisAtFace, turnInDiagram } from '../topograph/radial-layout'
import { bindPager, explorer, faceLink, integer, link, landmarkName, landscapeWalk, markAt, math, pager, pathMarks, plate, polynomial, signed, stepNumber, triple } from './common'

import { renderPrimeTool } from './primes'

const T=String.raw
const FORM_LIMIT=1000n, D_LIMIT=5000n, TARGET_LIMIT=10000n
const reflect:Mat=[1n,0n,0n,-1n]
type Tool='equivalence'|'representations'|'class'|'primes'
const names:Record<Tool,string>={equivalence:'Equivalence',representations:'Representations',class:'Class numbers',primes:'Prime forms'}
const descriptions:Record<Tool,string>={
  equivalence:'Walk two labeled trees to their wells, rivers, or lakes. Compare the labels there and recover the change of basis.',
  representations:'Enter a form and an integer. Find a lattice witness, or use the landscape to exhaust the possible faces.',
  primes:'Choose n to see which forms can represent a prime. Enter a prime to follow its representation from a well to a labeled face.',
  class:'Enter a discriminant to see one labeled landscape from every primitive proper class.',
}

function checkedForm(value:string):Form {
  if(value.length>200)throw new Error('Enter a shorter polynomial or its three coefficients.')
  const f=parseForm(value)
  if(f.some(c=>abs(c)>FORM_LIMIT) || abs(discriminant(f))>D_LIMIT)throw new Error('For these tools use coefficients of magnitude at most 1000 and |D| ≤ 5000.')
  return f
}
function pairProof(f:Form,g:Form,params:URLSearchParams,root:HTMLElement) {
  const forms=[f,g]
  const walks=forms.map(landscapeWalk)
  const count=Math.max(...walks.map(w=>w.path.length)), i=stepNumber(params,'step',count)
  const tracks=walks.map(w=>w.path[Math.min(i,w.path.length-1)])
  const end=walks.map(w=>w.path[w.path.length-1])
  const periodic=walks.some(w=>w.mark.kind==='river')
  const split=forms.some(q=>discriminant(q)>0n && isSquare(discriminant(q)))
  const left=transform(f,end[0]), right=transform(g,end[1])
  const match=equivalence(left,right)
  let verdict:string, proof:string
  if(match.kind==='none') {
    verdict='Inequivalent'
    if(discriminant(f)!==discriminant(g))proof=`The discriminants differ: ${math(String(discriminant(f)))} and ${math(String(discriminant(g)))}. A unimodular basis change preserves the discriminant.`
    else if(content(f)!==content(g))proof=`The coefficient contents ${content(f)} and ${content(g)} differ. A unimodular substitution preserves their greatest common divisor.`
    else {
      proof=`The canonical representative of the first landscape is ${triple(reduceForm(left).form)}. Reflecting it gives canonical representative ${triple(reduceForm(transform(left,reflect)).form)}. The second gives ${triple(reduceForm(right).form)}. Neither orientation matches.`
    }
  } else {
    const K=match.matrix, M=mul(mul(end[0],K),inverse(end[1]))
    if(transform(f,M).join()!==g.join() || abs(det(M))!==1n) throw new Error('The matrix witness failed verification.')
    verdict=match.kind==='proper'?'Properly equivalent':'Equivalent only after reflection'
    proof=`The walk ends in bases ${math('P='+matrix(end[0]))} and ${math('Q='+matrix(end[1]))}. The forms in those bases are ${triple(left)} and ${triple(right)}. They have the common canonical representative ${triple(reduceForm(right).form)} ${match.kind==='proper'?'in the same orientation':'after reflection'}, giving the local match ${math('K='+matrix(K))}.
      <div class="display-math">${math(T`M=PKQ^{-1}=${matrix(M)},\qquad\det M=${det(M)}`)}</div>
      Substituting its columns gives ${math(T`f\circ M=${formTeX(transform(f,M))}=g`)}.`
  }
  root.innerHTML=`<div class="answer"><h2>${verdict}</h2><p>${walks[0].name} and ${walks[1].name}. Compare both walks from their initial superbases. ${periodic?'Follow the periodic river to the oriented edge with the least coefficient triple in its cycle. ':''}${split?'The split form’s walk ends on the shore in its canonical null basis.':''}</p></div>
    <div class="paired-plates">${forms.map((q,j)=>`<figure><div class="study-plate-head"><b>${j?'Second':'First'} form</b>${polynomial(q)}</div><div data-plot="${j}"></div><figcaption>${i>=walks[j].path.length-1?`At the ${walks[j].name}`:'Walking toward the '+walks[j].name} · basis ${math(matrix(tracks[j]))}<br>In these coordinates ${triple(transform(q,tracks[j]))}.</figcaption></figure>`).join('')}</div>
    ${pager(i,count,'Position')}${count>2?`<a class="minor-link" href="${link('equivalence',params,'step',count)}">Go to the features</a>`:''}
    <section class="reason"><h3>${match.kind==='none'?'What distinguishes the trees':'The change of basis'}</h3><div>${proof}</div></section>`
  forms.forEach((q,j)=>{
    const path=walks[j].path
    let selected:Selection = {kind:'vertex',basis:tracks[j]}
    if (i >= path.length-1) {
      selected = walks[j].mark.kind==='river' ? {kind:'edge',basis:end[j],side:2} : markAt(q,end[j])
    }
    plate(root.querySelector('[data-plot="'+j+'"]')!,q,tracks[j],selected,pathMarks(path.slice(Math.max(0,i-4),i+1)),2)
  })
  bindPager(root,'equivalence',params,'step',i)
}

function witness(s:PrimitiveSolutions):Vec|undefined {
  if(s.kind==='all-primitive')return [1n,0n]
  if(s.kind==='line')return apply(s.basis,[s.x,1n])
  return s.faces[0]
}
function solutionDescription(f:Form,s:PrimitiveSolutions,k:bigint) {
  if(s.kind==='all-primitive')return 'Every primitive lattice direction.'
  if(s.kind==='line')return math(T`\pm ${k===1n?'':k}${matrix(s.basis)}\binom{${s.x}}{t},\qquad t\in\mathbb Z,\quad\gcd(${s.x},t)=1`)
  if(!s.faces.length)return 'None.'
  const seeds=s.faces.map(v=>{
    const scaled:Vec=[k*v[0],k*v[1]]
    return `<a href="${faceLink(f,v)}">${math(column(scaled))}</a>`
  }).join(' ')
  return (s.kind==='orbits'?`Apply any integral power of ${math(matrix(s.shift))} to these seeds. `:'')+seeds
}
function representationProof(f:Form,n:bigint,root:HTMLElement) {
  const r=representations(f,n)
  const hasPrimitive=hasSolutions(r.primitive)
  const yes=hasPrimitive || !!r.imprimitive.length || r.includesOrigin
  const group=r.imprimitive[0], k=hasPrimitive?1n:group?.scale??1n
  const v=hasPrimitive?witness(r.primitive):group?witness(group.solutions):undefined
  const w:Vec=v?[v[0]*k,v[1]*k]:[0n,0n]
  if(yes && evaluate(f,w)!==n)throw new Error('The representation witness failed verification.')
  const search={well:'Start at the well and exhaust the outward branches through the target magnitude. Each further face climbs.',
    river:'Inspect one entire river period and its bounded side branches. A period shift generates every translate of the resulting seeds.',
    lakes:'In a null basis the form factors as x(ax + by). For a nonzero target, its signed divisors exhaust the possibilities; the two null lines cover zero.',
    lake:'In a null basis the form is kx². Check whether the target divided by k is an integral square.',
    everywhere:'The zero form takes exactly one value, zero.'}[r.region.kind]
  const focus=v?basisAtFace(v):descend(f).basis
  root.innerHTML=`<div class="answer"><h2>${yes?'Yes':'No'} · ${signed(n)} is ${yes?'':'not '}represented</h2><p>${yes?`A witness is ${math(column(w,false))}, giving ${math(T`f(${w[0]},${w[1]})=${n}`)}.`:'The exact search exhausted the primitive faces and all possible square divisors of the target.'}</p></div>
  <div class="results-grid"><figure><div class="study-plate-head">${polynomial(f)}<a href="${explorer(f,focus,v?{kind:'face',vector:v}:null)}">Open in explorer</a></div><div data-rep-plot></div><figcaption>${v?(k>1n?'The highlighted primitive direction gives the witness after scaling.':'The highlighted face supplies a primitive witness.'):'The search landscape for this form.'}</figcaption></figure>
  <section class="reason"><h3>Primitive ${r.primitive.kind==='orbits'?'orbits':'representations'}</h3><div class="solution-list">${solutionDescription(f,r.primitive,1n)}</div>
  <h3>Imprimitive representations</h3>${r.imprimitive.map(s=>`<p>Scale ${s.scale} from value ${signed(s.primitiveValue)}.</p><div class="solution-list">${solutionDescription(f,s.solutions,s.scale)}</div>`).join('') || (r.allZeroScales?'Every integer multiple of a primitive zero vector is a zero.':'No nonzero imprimitive solutions.')}
  ${r.includesOrigin?'<p>The origin also represents zero.</p>':''}<h3>Why the search ends</h3><p>${search} For a nonzero target, a common factor of the two coordinates must have its square dividing the target.</p></section></div>`
  const marks:Selection[]=(r.primitive.kind==='faces'||r.primitive.kind==='orbits')?r.primitive.faces.map(vector=>({kind:'face',vector})):[]
  plate(root.querySelector('[data-rep-plot]')!,f,focus,v?{kind:'face',vector:v}:null,marks,3)
}

function describeClass(f:Form,d:bigint) {
  if(d===0n)return 'One lake, with constant shore value '+signed(f[0])+'.'
  if(d<0n) {
    const w=descend(f)
    return `${landmarkName(f,w.landmark)} · adjacent face values ${faces(w.basis).map(v=>signed(evaluate(f,v))).join(', ')}.`
  }
  if(isSquare(d)) {
    const r=splitRiver(f)
    return `Lakes ${r.lakes.map(v=>math(column(v))).join(' and ')}. Finite river length ${r.edges.length}.`
  }
  const r=riverPeriod(f)
  return `River period of ${r.edges.length} edges. <details><summary>Read the cycle</summary><p class="cycle">${r.edges.map(e=>turnInDiagram(e.turn)).join('')}</p><p class="cycle">${r.edges.map(e=>'['+e.form.map(signed).join(', ')+']').join(' · ')}</p></details>`
}
function classProof(d:bigint,params:URLSearchParams,root:HTMLElement) {
  if((d%4n+4n)%4n>1n)throw new Error('An integral form has discriminant congruent to 0 or 1 modulo 4.')
  let classes:Form[], headline:string, note:string
  if(d===0n) {
    classes=[[1n,0n,0n],[-1n,0n,0n]]
    headline='Two signed primitive semidefinite classes'
    note='Every nonzero form here reduces to kx². The sign and content determine k. Including imprimitive forms gives one class for every nonzero integer k. The zero form is an additional class with every face zero. A quadratic-order class number is undefined at D = 0.'
  } else if(isSquare(d)) {
    classes=enumerateClasses(d)
    headline=classes.length+' primitive proper '+(classes.length===1?'class':'classes')
    note=`For n = √D = ${sqrtFloor(d)}, the two lakes select a normal form [a, n, 0]. The primitive classes are exactly the unit residues a modulo n. This counts split forms.`
  } else {
    const numbers=classNumbers(d); classes=numbers.classes
    headline=(d<0n?'Class number ':'Proper class number ')+numbers.narrow
    note=d<0n?'Each well below is one reduced, primitive positive definite class under determinant-one changes of basis.':
      `Each oriented river cycle gives one primitive proper class. The ordinary class number is ${numbers.ordinary}. A unit of norm −1 ${numbers.negativeNormUnit?'exists, so narrow and ordinary classes agree':'does not exist, so every ordinary class gives two narrow classes'}.`
  }
  const size=6, pages=Math.ceil(classes.length/size), page=stepNumber(params,'page',pages)
  const shown=classes.slice(page*size,(page+1)*size)
  root.innerHTML=`<div class="answer"><h2>${headline}</h2><p>${note}</p></div>
  <div class="class-grid">${shown.map((f,i)=>`<figure><div class="study-plate-head"><a href="${explorer(f,descend(f).basis)}">${triple(f)}</a>${polynomial(f)}</div><div data-class="${i}"></div><figcaption>${describeClass(f,d)}</figcaption></figure>`).join('')}</div>
  ${pages>1?pager(page,pages,'Page'):''}${d===0n?'<a href="#/explore?f=0,0,0">Explore the zero form</a>':''}
  <p class="tool-reading"><a href="#/proofs/${d===0n?'lakes':isSquare(d)?'reducible':d>0n?'rivers':'classes'}">Read the classification</a> · <a href="#/proofs/unbounded">Why class numbers are unbounded</a></p>`
  shown.forEach((f,i)=>{const b=descend(f).basis;plate(root.querySelector('[data-class="'+i+'"]')!,f,b,markAt(f,b),[],1)})
  if(pages>1)bindPager(root,'class',params,'page',page)
}

export function calculator(root:HTMLElement,tool:Tool,params:URLSearchParams) {
  const header=`<header class="study-head"><p class="eyebrow">Quadratic form tools</p><h1 tabindex="-1">${tool==='primes'?'Primes of the form x² + ny²':names[tool]}</h1><p>${descriptions[tool]}</p></header>
    <nav class="tool-tabs" aria-label="Mathematical tools">${(Object.keys(names) as Tool[]).map(key=>`<a href="#/${key}" ${key===tool?'aria-current="page"':''}>${names[key]}</a>`).join('')}</nav>`
  document.title=names[tool]+' · The Topograph'
  if(tool==='primes') {
    root.innerHTML=header+'<div data-primes></div>'
    renderPrimeTool(root.querySelector<HTMLElement>('[data-primes]')!,params)
    return
  }
  const eq=tool==='equivalence', cls=tool==='class'
  const examples=eq?[['A common well','f=1,4,5&g=2,6,5'],['Different wells','f=1,0,5&g=2,2,3'],['Reflected classes','f=2,1,3&g=2,-1,3'],['River match','f=1,0,-2&g=1,4,2']]:
    cls?[['Four wells','D=-84'],['River cycles','D=60'],['Pairs of lakes','D=16'],['Semidefinite','D=0']]:
    [['Four faces','f=1,0,1&n=25'],['Pell orbits','f=1,0,-61&n=-1'],['Scale a vector','f=1,0,5&n=4'],['A missing value','f=1,0,1&n=3']]
  const input=(id:string,label:string)=>`<label>${label}<input id="arg-${id}" name="${id}" type="text" required maxlength="200" autocomplete="off" spellcheck="false"></label>`
  root.innerHTML=header+`
    <form class="calc-form">${cls?input('D','Discriminant D'):input('f',eq?'First form f':'Quadratic form f')+(eq?input('g','Second form g'):input('n','Target integer n'))}<button class="primary-action">${eq?'Compare forms':cls?'Count classes':'Find representations'}</button></form>
    <p class="calc-hint">${cls?'Use |D| ≤ 5000.':'Enter [a, b, c] or a polynomial. Coefficients ≤ 1000 in magnitude and |D| ≤ 5000.'}${tool==='representations'?' Use |n| ≤ 10,000.':''}</p>
    <div class="inline-examples">Try ${examples.map(([label,q])=>`<a href="#/${tool}?${q}">${label}</a>`).join('')}</div><div data-answer aria-live="polite"></div>`
  const form=root.querySelector('form')!, result=root.querySelector<HTMLElement>('[data-answer]')!
  const keys=cls?['D']:eq?['f','g']:['f','n']
  const defaults:Record<string,string>={f:eq?'[1, 4, 5]':'x² + y²',g:'[2, 6, 5]',D:'−84',n:'25'}
  const field=(key:string)=>form.elements.namedItem(key) as HTMLInputElement
  for(const key of keys)field(key).value=params.get(key)??defaults[key]
  function calculate() {
    try {
      if(cls)classProof(integer(field('D').value,'D',D_LIMIT),params,result)
      else {
        const f=checkedForm(field('f').value)
        if(eq)pairProof(f,checkedForm(field('g').value),params,result)
        else representationProof(f,integer(field('n').value,'n',TARGET_LIMIT),result)
      }
    } catch(error) {
      const message=document.createElement('p')
      message.className='error calc-error'; message.setAttribute('role','alert')
      message.textContent=error instanceof Error?error.message:'Unable to calculate this input.'
      result.replaceChildren(message)
    }
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const p=new URLSearchParams(keys.map(key=>[key,field(key).value.trim()]))
    const hash='#/'+tool+'?'+p
    if(hash===location.hash)calculate()
    else location.hash=hash
  }
  calculate()
}
