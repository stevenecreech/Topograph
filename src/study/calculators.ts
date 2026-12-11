import { parseForm, type Selection } from '../explorer-state'
import { abs, apply, discriminant, evaluate, isSquare, sqrtFloor, type Form, type Vec } from '../math/core'
import { descend, faces } from '../math/topology'
import { classNumbers, enumerateClasses, riverPeriod, splitRiver } from '../math/reduction'
import { hasSolutions, representations, type PrimitiveSolutions } from '../math/representations'
import { column, matrix } from '../notation'
import { basisAtFace, turnInDiagram } from '../topograph/radial-layout'
import { bindPager, diagramForm, explorer, faceLink, inlineTeX, integer, link, landmarkName, markAt, pager, renderInlineMath, signed, stepNumber, triple } from './common'
import { toolFigure, toolFigureHelp } from './tool-figure'
import { reflectionCount, riverEnumeration, splitEnumeration, wellEnumeration } from './class-enumeration'

import { renderComparison, renderSimplestForm } from './equivalence-tool'
import { renderPrimeTool } from './primes'

const T=String.raw
const FORM_LIMIT=1000n, D_LIMIT=5000n, TARGET_LIMIT=10000n
type Tool='equivalence'|'simplest'|'representations'|'class'|'primes'
const names:Record<Tool,string>={equivalence:'Equivalence',simplest:'Simplest form',representations:'Representations',class:'Class numbers',primes:'Primes of the form x² + ny²'}
const descriptions:Record<Tool,string>={
  equivalence:'Walk two labeled trees to their wells, rivers, or lakes. Compare the labels there and recover the change of basis.',
  simplest:'Enter one form to find its simplest representative under proper equivalence and the integral change of basis that gives it.',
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
function witness(s:PrimitiveSolutions):Vec|undefined {
  if(s.kind==='all-primitive')return [1n,0n]
  if(s.kind==='line')return apply(s.basis,[s.x,1n])
  return s.faces[0]
}
function solutionDescription(f:Form,s:PrimitiveSolutions,k:bigint) {
  if(s.kind==='all-primitive')return 'Every primitive lattice direction.'
  if(s.kind==='line')return inlineTeX(T`\pm ${k===1n?'':k}${matrix(s.basis)}\binom{${s.x}}{t},\qquad t\in\mathbb Z,\quad\gcd(${s.x},t)=1`)
  if(!s.faces.length)return 'None.'
  const seeds=s.faces.map(v=>{
    const scaled:Vec=[k*v[0],k*v[1]]
    return `<a href="${faceLink(f,v)}">${inlineTeX(column(scaled))}</a>`
  }).join(' ')
  return (s.kind==='orbits'?`Apply any integral power of ${inlineTeX(matrix(s.shift))} to these seeds. `:'')+seeds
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
  root.innerHTML=renderInlineMath(`<div class="answer"><h2>${yes?'Yes':'No'} · ${signed(n)} is ${yes?'':'not '}represented</h2><p>${yes?`A witness is ${inlineTeX(column(w,false))}, giving ${inlineTeX(T`f(${w[0]},${w[1]})=${n}`)}.`:'The exact search exhausted the primitive faces and all possible square divisors of the target.'}</p></div>
  <div class="results-grid"><figure><div class="study-plate-head">${diagramForm(f)}</div><div data-rep-plot></div>${toolFigureHelp()}<figcaption>${v?(k>1n?'The highlighted primitive direction gives the witness after scaling.':'The highlighted face supplies a primitive witness.'):'The search landscape for this form.'}</figcaption></figure>
  <section class="reason"><h3>Primitive ${r.primitive.kind==='orbits'?'orbits':'representations'}</h3><div class="solution-list">${solutionDescription(f,r.primitive,1n)}</div>
  <h3>Imprimitive representations</h3>${r.imprimitive.map(s=>`<p>Scale ${s.scale} from value ${signed(s.primitiveValue)}.</p><div class="solution-list">${solutionDescription(f,s.solutions,s.scale)}</div>`).join('') || (r.allZeroScales?'Every integer multiple of a primitive zero vector is a zero.':'No nonzero imprimitive solutions.')}
  ${r.includesOrigin?'<p>The origin also represents zero.</p>':''}<h3>Why the search ends</h3><p>${search} For a nonzero target, a common factor of the two coordinates must have its square dividing the target.</p></section></div>`)
  const marks:Selection[]=(r.primitive.kind==='faces'||r.primitive.kind==='orbits')?r.primitive.faces.map(vector=>({kind:'face',vector})):[]
  toolFigure(root.querySelector('[data-rep-plot]')!,f,focus,{
    name:'representation diagram',selected:v?{kind:'face',vector:v}:null,highlights:marks,
  })
}

function describeClass(f:Form,d:bigint) {
  if(d===0n)return 'One lake, with constant shore value '+signed(f[0])+'.'
  if(d<0n) {
    const w=descend(f)
    return `${landmarkName(f,w.landmark)} · adjacent face values ${faces(w.basis).map(v=>signed(evaluate(f,v))).join(', ')}.`
  }
  if(isSquare(d)) {
    const r=splitRiver(f)
    return `Lakes ${r.lakes.map(v=>inlineTeX(column(v))).join(' and ')}. Finite river length ${r.edges.length}.`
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
    note=d<0n?'We count primitive positive definite forms up to proper equivalence (determinant +1). Each diagram shows the well of one such class.':
      `Each oriented river cycle gives one primitive proper class (determinant +1). This is the narrow class number. The ordinary ideal class number is ${numbers.ordinary}. A unit of norm −1 ${numbers.negativeNormUnit?'exists, so narrow and ordinary ideal classes agree':'does not exist, so each ordinary ideal class gives two narrow classes'}.`
  }
  const size=6, pages=Math.ceil(classes.length/size), page=stepNumber(params,'page',pages)
  const shown=classes.slice(page*size,(page+1)*size)
  let enumeration=''
  if(d<0n) enumeration=wellEnumeration(d)
  if(d>0n) enumeration=isSquare(d)?splitEnumeration(d,classes):riverEnumeration(d,classes)
  root.innerHTML=renderInlineMath(`<div class="answer"><h2>${headline}</h2><p>${note}</p></div>
  <div class="class-count-proof">${enumeration}${reflectionCount(classes)}</div>
  <div class="class-grid" data-figure-group>${shown.map((f,i)=>`<figure><div class="study-plate-head"><a href="${explorer(f,descend(f).basis)}">${triple(f)}</a>${diagramForm(f)}</div><div data-class="${i}"></div>${i===0?toolFigureHelp():''}<figcaption>${describeClass(f,d)}</figcaption></figure>`).join('')}</div>
  ${pages>1?pager(page,pages,'Page'):''}${d===0n?'<a href="#/explore?f=0,0,0">Explore the zero form</a>':''}
  <p class="tool-reading"><a href="#/proofs/class-number">What is the class number?</a> · <a href="#/proofs/${d===0n?'lakes':isSquare(d)?'reducible-classes':d>0n?'rivers':'classes'}">Read the classification</a> · <a href="#/proofs/unbounded">Why class numbers are unbounded</a></p>`)
  shown.forEach((f,i)=>{
    const basis=descend(f).basis
    toolFigure(root.querySelector('[data-class="'+i+'"]')!,f,basis,{
      name:'diagram for class '+(page*size+i+1),selected:markAt(f,basis),
    })
  })
  if(pages>1)bindPager(root,'class',params,'page',page)
}

export function calculator(root:HTMLElement,tool:Tool,params:URLSearchParams) {
  const header=`<header class="study-head"><p class="eyebrow">Quadratic form tools</p><h1 tabindex="-1">${names[tool]}</h1><p>${descriptions[tool]}</p></header>
    <nav class="tool-tabs" aria-label="Mathematical tools">${(Object.keys(names) as Tool[]).map(key=>`<a href="#/${key}" ${key===tool?'aria-current="page"':''}>${names[key]}</a>`).join('')}</nav>`
  document.title=names[tool]+' · The Topograph'
  if(tool==='primes') {
    root.innerHTML=header+'<div data-primes></div>'
    renderPrimeTool(root.querySelector<HTMLElement>('[data-primes]')!,params)
    return
  }
  const eq=tool==='equivalence', cls=tool==='class', simple=tool==='simplest'
  const examples=eq?[['A common well','f=1,4,5&g=2,6,5'],['Different wells','f=1,0,5&g=2,2,3'],['Reflected classes','f=2,1,3&g=2,-1,3'],['River match','f=1,0,-2&g=1,4,2'],['Lake and shore','f=2,4,2&g=2,0,0'],['Two lakes','f=3,16,21&g=1,2,0']]:
    simple?[['Well','f=1,4,5'],['Constant shore','f=2,4,2'],['Two lakes','f=3,16,21'],['Periodic river','f=1,4,2']]:
    cls?[['Four wells','D=-84'],['Reflected wells','D=-23'],['River cycles','D=60'],['Pairs of lakes','D=16'],['Semidefinite','D=0']]:
    [['Four faces','f=1,0,1&n=25'],['Pell orbits','f=1,0,-61&n=-1'],['Scale a vector','f=1,0,5&n=4'],['A missing value','f=1,0,1&n=3']]
  const input=(id:string,label:string)=>`<label>${label}<input id="arg-${id}" name="${id}" type="text" required maxlength="200" autocomplete="off" spellcheck="false"></label>`
  root.innerHTML=header+`
    <form class="calc-form">${cls?input('D','Discriminant D'):input('f',eq?'First form f':'Quadratic form f')+(eq?input('g','Second form g'):simple?'':input('n','Target integer n'))}<button class="primary-action">${eq?'Compare forms':simple?'Reduce form':cls?'Count classes':'Find representations'}</button></form>
    <p class="calc-hint">${cls?'Use |D| ≤ 5000.':'Enter [a, b, c] or a polynomial. Coefficients ≤ 1000 in magnitude and |D| ≤ 5000.'}${tool==='representations'?' Use |n| ≤ 10,000.':''}</p>
    <div class="inline-examples">Try ${examples.map(([label,q])=>`<a href="#/${tool}?${q}">${label}</a>`).join('')}</div><div data-answer aria-live="polite"></div>`
  const form=root.querySelector('form')!, result=root.querySelector<HTMLElement>('[data-answer]')!
  const keys=cls?['D']:eq?['f','g']:simple?['f']:['f','n']
  const defaults:Record<string,string>={f:eq||simple?'[1, 4, 5]':'x² + y²',g:'[2, 6, 5]',D:'−84',n:'25'}
  const field=(key:string)=>form.elements.namedItem(key) as HTMLInputElement
  for(const key of keys)field(key).value=params.get(key)??defaults[key]
  function calculate() {
    try {
      if(cls)classProof(integer(field('D').value,'D',D_LIMIT),params,result)
      else {
        const f=checkedForm(field('f').value)
        if(eq)renderComparison(result,f,checkedForm(field('g').value),params)
        else if(simple)renderSimplestForm(result,f)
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
