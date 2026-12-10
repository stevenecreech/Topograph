import { calculator } from './calculators'
import { reading } from './reading'

export function renderStudy(root:HTMLElement,hash:string):boolean {
  const [path,query]=hash.slice(1).split('?')
  const params=new URLSearchParams(query)
  const tool=path.slice(1)
  if(path==='/proofs' || path?.startsWith('/proofs/')) {
    const slug=path.split('/')[2] || 'preface'
    let chapter=slug
    if(params.get('mode')!=='proof') {
      const step=params.get('step')
      if(slug==='equivalence' && (step==='3' || step==='5')) chapter='same-values'
      if(slug==='face-rule' && step==='4') chapter='lake-shore'
    }
    if(chapter!==slug) {
      params.delete('step')
      params.delete('f')
      const query=params.toString()
      history.replaceState(history.state,'','#/proofs/'+chapter+(query?'?'+query:''))
    }
    reading(root,chapter,params)
  } else if(tool==='equivalence' || tool==='tools' || tool==='simplest' || tool==='representations' || tool==='class' || tool==='primes') {
    calculator(root,tool==='tools'?'equivalence':tool,params)
  } else return false
  return true
}
