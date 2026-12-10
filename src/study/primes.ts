import { abs, evaluate, type Form } from '../math/core'
import { PRIME_FORM_N_LIMIT, PRIME_LIMIT, primeClassTable, primeRepresentations, type PrimeGenus, type PrimeMatch } from '../math/prime-forms'
import { faces } from '../math/topology'
import { column, matrix } from '../notation'
import { bindPager, diagramForm, explorer, faceLink, inlineTeX, integer, link, markAt, pager, pathMarks, polynomial, renderInlineMath, signed, stepNumber, triple } from './common'
import { toolFigure, toolFigureHelp, type ToolFigureView } from './tool-figure'

const T = String.raw
type ClassTable = ReturnType<typeof primeClassTable>
type PrimeResult = ReturnType<typeof primeRepresentations>

function primeUrl(n: bigint, p: bigint) {
  return `#/primes?n=${n}&amp;p=${p}`
}

function localConditions(group: PrimeGenus) {
  if (group.residues.length <= 6) {
    return inlineTeX(T`p\equiv ${group.residues.join(',')} \pmod{${group.modulus}}`)
  }
  const atTwo = group.twoModulus === 2n ? 'p is odd' : inlineTeX(T`p\equiv ${group.twoResidues.join(',')} \pmod{${group.twoModulus}}`)
  return [atTwo, ...group.oddConditions.map(({ prime, square }) =>
    `p is a quadratic ${square ? 'residue' : 'nonresidue'} modulo ${prime}`)].join(' and ')
}

function classList(n: bigint, table: ClassTable, p?: bigint, result?: PrimeResult) {
  const groups = table.groups.map(group => {
    const inGenus = p !== undefined && (2n*n) % p !== 0n && group.residues.includes(p % group.modulus)
    const forms = group.forms.map(form => {
      const match = result?.matches.find(m => m.form.toString() === form.toString())
      return `<li><a href="${explorer(form)}">${polynomial(form)}</a>
        <span>${triple(form)}${form[0] === 1n ? ' · Principal' : ''}${match ? ' · Represents '+p : ''}</span></li>`
    }).join('')
    return `<section class="prime-genus"><div><h3>${localConditions(group)}</h3>
      ${inGenus ? `<p>${p} satisfies these conditions.</p>` : ''}</div><ul>${forms}</ul></section>`
  }).join('')
  const exceptions = table.exceptional.map(q => {
    const { matches } = primeRepresentations(n, q)
    return `<li><a href="${primeUrl(n, q)}">${q}</a><span>${matches.length ? matches.map(m => polynomial(m.form)).join(' and ') : 'No primitive class represents this prime.'}</span></li>`
  }).join('')
  return `<section class="prime-classes"><div class="answer"><h2>Class number ${table.classNumber} at discriminant ${signed(table.d)}</h2>
    <p>Here ${inlineTeX(T`D=-4n=${table.d}`)}. Each polynomial below represents one primitive positive definite class under determinant-one changes of basis. The principal class contains ${polynomial([1n, 0n, n])}.</p></div>
    <h3>Local conditions for primes coprime to ${2n*n}</h3>
    <p class="prime-note">Forms in the same genus share these congruences. If a genus has a single class, its congruences decide exactly which of these primes it represents. If several classes share a genus, follow the prime to its well to identify the matching classes.</p>
    ${groups}
    <h3>Primes dividing ${2n*n}</h3><p class="prime-note">These primes require a separate test. Select one to see its calculation.</p><ul class="prime-exceptions">${exceptions}</ul>
    <details class="reason"><summary>How the local conditions are computed</summary><p>At 2, evaluate each form on pairs modulo 8 and collect its odd values. Every odd unit congruent to 1 modulo 8 is a square in the 2-adic integers, so scaling both coordinates gives every unit in the same residue class. At each odd prime dividing n, the form reduces to a nonzero constant times the square of a linear form. If the constant is a square modulo that prime, the nonzero values are precisely the quadratic residues. Otherwise they are the nonresidues. Square roots of units lift from an odd prime to all its powers. The Chinese remainder theorem combines these independent conditions.</p></details>
    <p class="tool-reading"><a href="#/proofs/prime-forms">Read the primes chapter</a> · <a href="#/class?D=${table.d}">See all the wells at this discriminant</a> · <a href="https://www.math.uni-hamburg.de/personen/charlton/publications/project4/proj_report.pdf">Genus theory and primes represented by forms</a></p></section>`
}

function substitution(match: PrimeMatch, p: bigint) {
  const [a, b, c] = match.form
  const [x, y] = match.vector
  const squareTerm = (k: bigint, v: bigint) => (k === 1n ? '' : k+T`\cdot `)+abs(v)+'^2'
  const cross = b === 0n ? '' : (b < 0n ? '-' : '+')+(abs(b) === 1n ? '' : abs(b))+T`\left(${x}\right)\left(${y}\right)`
  return inlineTeX(`${p}=${squareTerm(a,x)}${cross}+${squareTerm(c,y)}`)
}

let walkView: {key:string; view:ToolFigureView}|undefined

function primeWalk(host: HTMLElement, match: PrimeMatch, p: bigint, params: URLSearchParams) {
  const { form, walk, vector } = match
  const step = stepNumber(params, 'step', walk.length)
  const basis = walk[step]
  const last = step === walk.length-1
  const caption = walk.length === 1 ? `The face labeled ${p} already meets the well.` :
    step === 0 ? `Start at the well. Follow ${walk.length-1} ${walk.length===2 ? 'edge' : 'edges'} to the face labeled ${p}.` :
    last ? `The highlighted face represents ${p}.` : 'The highlighted edges follow the walk through this superbase.'
  host.innerHTML = renderInlineMath(`<div class="results-grid prime-walk"><figure><div class="study-plate-head">${diagramForm(form)}<a href="${faceLink(form,vector)}">Open the prime face</a></div>
    <div data-prime-plot></div>${toolFigureHelp('Recenter returns to this walk position.')}<figcaption>${caption} The three face values here are ${faces(basis).map(v => evaluate(form,v)).join(', ')}.</figcaption>
    ${walk.length>1 ? pager(step,walk.length,'Position') : ''}${!last && walk.length>2 ? `<a class="minor-link" href="${link('primes',params,'step',walk.length)}">Jump to the prime face</a>` : ''}</figure>
    <section class="reason"><h3>From the root to the well</h3>
    <p>The root ${inlineTeX('r='+match.root)} of ${inlineTeX(T`r^2\equiv -n\pmod p`)} gives the form ${inlineTeX(T`g=[p,2r,(r^2+n)/p]`)}. Its first coordinate face carries ${p}. Walking downhill finds the well of the reduced form ${polynomial(form)}, denoted by ${inlineTeX('f')}.</p>
    <div class="display-math">${inlineTeX(T`g=[${match.candidate.join(',')}]=f\circ M,\quad M=${matrix(match.matrix)}`)}</div>
    <p>The first column of ${inlineTeX('M')} locates the lax primitive vector ${inlineTeX(column(vector))} on this topograph. The walk retraces the path from the well to that face.</p></section></div>`)
  const selected = last ? {kind:'face' as const,vector} : step === 0 ? markAt(form,basis) : {kind:'vertex' as const,basis}
  const key=[p,form.join(),vector.join()].join('/')
  if (walkView?.key!==key) walkView={key,view:{camera:{x:0,y:0,zoom:1}}}
  toolFigure(host.querySelector('[data-prime-plot]')!,form,basis,{
    name:'prime representation diagram',selected,highlights:pathMarks(walk.slice(Math.max(0,step-1),step+2)),
    view:walkView.view,
  })
  if (walk.length>1) bindPager(host,'primes',params,'step',step)
}

function showPrime(host: HTMLElement, n: bigint, p: bigint, table: ClassTable, result: PrimeResult, params: URLSearchParams) {
  const { roots, matches } = result
  const principal: Form = [1n,0n,n]
  const isPrincipal = matches.some(m => m.form[0]===1n)
  const title = isPrincipal ? `${p} is represented by ${polynomial(principal)}` :
    matches.length ? `${p} is represented by ${matches.length===1 ? 'another class' : 'two other classes'}` :
    `No primitive class of discriminant ${signed(-4n*n)} represents ${p}`
  const genus = table.groups.find(g => g.residues.includes(p % g.modulus))
  let local = ''
  if ((2n*n) % p === 0n) {
    local = `Since ${p} divides ${2n*n}, we check the roots directly. `
  } else if (genus) {
    local = inlineTeX(T`${p}\equiv ${p % genus.modulus} \pmod{${genus.modulus}}`) +
      (genus.forms.length===1 ? ' selects a genus with one class. ' : ` is compatible with all ${genus.forms.length} classes in its genus. `)
  }
  const why = !roots.length ? `The congruence ${inlineTeX(T`r^2\equiv -${n}\pmod{${p}}`)} has no root.` :
    !matches.length ? `The root ${inlineTeX('r='+roots[0])} gives ${triple([p,2n*roots[0],(roots[0]**2n+n)/p])}. All three coefficients are divisible by ${p}, so this form is imprimitive.` :
    (isPrincipal ? '' : `The principal form ${polynomial(principal)} misses ${p}. `) +
    (matches.length===2 ? 'The two roots lead to distinct proper classes. Reflecting one coordinate exchanges their forms.' : '')
  const index = stepNumber(params,'match',matches.length)
  const choices = matches.map((m,i) => {
    const choice = new URLSearchParams(params)
    choice.delete('step')
    const selector = matches.length>1 ? ` <a href="${link('primes',choice,'match',i+1)}" ${i===index ? 'aria-current="true"' : ''}>Show walk ${i+1}</a>` : ''
    return `<li>${polynomial(m.form)} at ${inlineTeX(column(m.vector,false))}<span class="prime-identity">${substitution(m,p)}</span>${selector}</li>`
  }).join('')
  host.innerHTML = renderInlineMath(`<div class="answer"><h2>${title}</h2><p>${local}${why}</p>
    ${choices ? `<ul class="prime-witnesses" aria-label="Representations">${choices}</ul>` : ''}</div><div data-walk></div>
    <details class="reason"><summary>Why checking the roots finds every class</summary><p>A vector representing a prime is primitive, so it extends to a determinant-one basis. In that basis the form is ${inlineTeX(T`[p,2r,c]`)}. Its discriminant forces ${inlineTeX(T`pc=r^2+n`)}. Adding a multiple of the first basis vector to the second changes r by a multiple of p. Checking every root modulo p and reducing each primitive form therefore finds every possible class.</p></details>`)
  if (matches.length) primeWalk(host.querySelector<HTMLElement>('[data-walk]')!,matches[index],p,params)
}

export function renderPrimeTool(root: HTMLElement, params: URLSearchParams) {
  root.innerHTML = `<form class="calc-form">
    <label>Coefficient n<input name="n" required maxlength="100" inputmode="numeric" autocomplete="off"></label>
    <label>Prime p (optional)<input name="p" maxlength="100" inputmode="numeric" autocomplete="off" placeholder="e.g. 29"></label>
    <button id="compute-primes" class="primary-action">Calculate</button></form>
    <p class="calc-hint">Use 1 ≤ n ≤ ${PRIME_FORM_N_LIMIT} and p ≤ ${PRIME_LIMIT.toLocaleString('en-US')}. Leave p empty to explore the classes.</p>
    <div class="inline-examples">Try <a href="#/primes?n=5&amp;p=29">29 in the principal class</a>
    <a href="#/primes?n=5&amp;p=3">3 in another class</a><a href="#/primes?n=23&amp;p=3">Three classes in one genus</a></div>
    <div data-prime-result aria-live="polite"></div><div data-class-list></div>`
  const form = root.querySelector('form')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement
  field('n').value = params.get('n') ?? '5'
  field('p').value = params.get('p') ?? ''
  form.onsubmit = event => {
    event.preventDefault()
    const next = new URLSearchParams({ n:field('n').value.trim() })
    if (field('p').value.trim()) next.set('p',field('p').value.trim())
    location.hash = '#/primes?'+next
  }
  const output = root.querySelector<HTMLElement>('[data-prime-result]')!
  const list = root.querySelector<HTMLElement>('[data-class-list]')!
  try {
    const n = integer(field('n').value,'n',PRIME_FORM_N_LIMIT)
    const table = primeClassTable(n)
    let result: PrimeResult | undefined
    let p: bigint | undefined
    try {
      if (field('p').value.trim()) {
        p = integer(field('p').value,'p',PRIME_LIMIT)
        result = primeRepresentations(n,p)
        showPrime(output,n,p,table,result,params)
      }
    } finally {
      list.innerHTML = renderInlineMath(classList(n,table,result ? p : undefined,result))
    }
  } catch (error) {
    const alert = document.createElement('p')
    alert.className = 'error calc-error'
    alert.setAttribute('role','alert')
    alert.textContent = error instanceof Error ? error.message : 'Unable to calculate this input.'
    output.replaceChildren(alert)
  }
}
