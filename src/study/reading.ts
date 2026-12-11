import { presets, parseForm, formText } from '../explorer-state'
import { lessons, type Lesson } from './lessons'
import { math, pager, renderInlineMath } from './common'
import { renderReadingFigures } from './reading-figures'

function chapterLink(chapter: Lesson | undefined, direction: 'prev' | 'next') {
  if (!chapter) return ''
  const previous = direction === 'prev'
  const title = `<span class="chapter-destination">${chapter.title}</span>`
  const arrow = `<span aria-hidden="true">${previous ? '←' : '→'}</span>`
  return `<a rel="${direction}" href="#/proofs/${chapter.slug}" aria-label="${chapter.title} (${previous ? 'previous' : 'next'} chapter)">
    ${previous ? arrow+' '+title : title+' '+arrow}</a>`
}

export function reading(root:HTMLElement, slug:string, params:URLSearchParams) {
  const index=Math.max(0,lessons.findIndex(l=>l.slug===slug))
  const lesson=lessons[index]
  let f=lesson.form
  const examples = [...presets.map(p => p.form), [0n,0n,0n] as const]
  const options = lesson.accepts ? examples.filter(lesson.accepts) : []
  if (lesson.accepts && !options.some(q=>q.join()===lesson.form.join())) options.unshift(lesson.form)
  if(lesson.accepts && params.has('f')) {
    try { const chosen=parseForm(params.get('f')!); if(lesson.accepts(chosen) && chosen.every(c=>c>=-100n && c<=100n)) f=chosen } catch { /* Use the chapter example. */ }
  }
  const parameters=lesson.slug==='two-squares'?[5,13,17,29,37,41,53,61,73,89,97]:lesson.slug==='unbounded'?[1,2,3,4,5,6,7,8]:[]
  const supplied=Number(params.get('example'))
  const example=parameters.includes(supplied)?supplied:lesson.slug==='two-squares'?13:4
  const mode=lesson.proof && params.get('mode')==='proof' ? 'proof' : 'example'
  const frames=mode==='proof' && lesson.proof ? lesson.proof(f) : lesson.frames(f,example)
  const n=Number(params.get('step') ?? 1)
  const i=Math.max(0,Math.min(frames.length-1,Number.isInteger(n)?n-1:0))
  const s=frames[i]
  const url=(step:number,source=f,parameter=example,activity=mode)=>{
    const p=new URLSearchParams({step:String(step+1)})
    if(lesson.accepts)p.set('f',source.join())
    if(parameters.length)p.set('example',String(parameter))
    if(lesson.proof)p.set('mode',activity)
    return '#/proofs/'+lesson.slug+'?'+p
  }
  const paragraphs = (parts: readonly string[]) => parts.map(p => `<p>${renderInlineMath(p)}</p>`).join('')
  const overview = paragraphs(lesson.bigIdea)
  const detail = s.detail ? `<details class="frame-detail"><summary>${s.detail.title}</summary>
    ${paragraphs(s.detail.paragraphs)}</details>` : ''
  const result = lesson.result ? `<div class="chapter-result"><h3>${lesson.result.title}</h3>
    ${lesson.result.figure ?? ''}<p>${renderInlineMath(lesson.result.statement)}</p></div>` : ''
  const glossaryOpen = root.querySelector('.preface-definitions[open]') !== null
  const glossary = lesson.definitions ? `<details class="preface-definitions" ${glossaryOpen ? 'open' : ''}>
    <summary>Definitions and notation</summary>
    ${lesson.definitions.map(group => `<section><h3>${group.title}</h3>
      <dl>${group.entries.map(([term, meaning]) => `<div><dt>${term}</dt><dd>${renderInlineMath(meaning)}</dd></div>`).join('')}</dl></section>`).join('')}
  </details>` : ''
  const chapterNav = `<nav class="chapter-nav" aria-label="Chapter navigation">
    ${chapterLink(lessons[index-1],'prev')}${chapterLink(lessons[index+1],'next')}</nav>`
  root.innerHTML=`<header class="study-head">${index ? `<p class="eyebrow">Chapter ${index}</p>` : ''}<h1 tabindex="-1">${lesson.title}</h1>${chapterNav}</header>
    <section class="chapter-overview" aria-labelledby="big-idea"><h2 id="big-idea">Big idea</h2>${overview}${result}</section>
    <div class="reader-grid"><aside class="contents"><label for="chapter">Chapter</label><select id="chapter">${lessons.map((l,j)=>`<option value="${l.slug}" ${j===index?'selected':''}>${j ? j+'. ' : ''}${l.title}</option>`).join('')}</select>
    ${lesson.proof?`<fieldset class="reading-modes"><legend>Activity</legend>${(['example','proof'] as const).map(value=>`<label><input type="radio" name="reading-mode" id="mode-${value}" value="${value}" ${mode===value?'checked':''}>${value==='proof'?'Proof':'Example'}</label>`).join('')}</fieldset>`:''}
    ${options.length?'<label for="reading-form">Worked form</label><select id="reading-form"></select>':''}
    ${parameters.length?`<label for="reading-example">${lesson.slug==='two-squares'?'Prime p':'Number of prime factors'}</label><select id="reading-example">${parameters.map(v=>`<option ${v===example?'selected':''}>${v}</option>`).join('')}</select>`:''}
    <details class="chapter-list"><summary>All chapters</summary><a href="#/proofs/preface" ${index===0?'aria-current="page"':''}>Preface</a><ol>${lessons.slice(1).map(l=>`<li><a href="#/proofs/${l.slug}" ${l===lesson?'aria-current="page"':''}>${l.title}</a></li>`).join('')}</ol></details></aside>
    <article class="proof-plate">${glossary}<figure><div data-reading-figures></div>
    <figcaption><h2>${s.title}</h2>${paragraphs(s.text.split('\n\n'))}<div class="display-math">${math(s.tex)}</div>${detail}</figcaption></figure>
    ${pager(i,frames.length)}${chapterNav}
    <p class="study-sources">Further reading · <a href="https://pi.math.cornell.edu/~hatcher/TN/TNpage.html">Hatcher, <i>Topology of Numbers</i></a> · <a href="https://arxiv.org/abs/2408.14405">O’Sullivan on topographs and class numbers</a>${lesson.slug==='river-bounds'?' · <a href="https://arxiv.org/pdf/1809.04181#page=4">Milea, Shelley, and Weissman on the riverbend bound</a>':''}${lesson.slug==='two-squares'?' · <a href="https://crypto.stanford.edu/pbc/notes/numbertheory/form.html">The discriminant −4 argument</a>':''}${lesson.slug==='prime-forms'?' · <a href="https://math.uchicago.edu/~may/REU2018/REUPapers/Skenderi.pdf">Skenderi on primes represented by quadratic forms</a>':''}</p></article></div>`
  renderReadingFigures(root.querySelector<HTMLElement>('[data-reading-figures]')!,f,s,lesson.labelHomeEdge)
  root.querySelector<HTMLSelectElement>('#chapter')!.onchange=e=>{location.hash='#/proofs/'+(e.target as HTMLSelectElement).value}
  const formSelect=root.querySelector<HTMLSelectElement>('#reading-form')
  if(formSelect) {
    for(const q of options)formSelect.add(new Option(formText(q),q.join()))
    if(!options.some(q=>q.join()===f.join()))formSelect.add(new Option(formText(f),f.join()))
    formSelect.value=f.join()
    formSelect.onchange=()=>{location.hash=url(0,parseForm(formSelect.value))}
  }
  const sample=root.querySelector<HTMLSelectElement>('#reading-example')
  if(sample)sample.onchange=()=>{location.hash=url(0,f,Number(sample.value))}
  for(const input of root.querySelectorAll<HTMLInputElement>('input[name="reading-mode"]')) {
    input.onchange=()=>{location.hash=url(0,f,example,input.value==='proof'?'proof':'example')}
  }
  root.querySelector<HTMLButtonElement>('[data-back]')!.onclick=()=>{location.hash=url(i-1)}
  root.querySelector<HTMLButtonElement>('[data-next]')!.onclick=()=>{location.hash=url(i+1)}
  document.title=lesson.title+' · The Topograph'
}
