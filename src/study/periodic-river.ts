import { ID, mul, type Form } from '../math/core'
import { riverPeriod } from '../math/reduction'
import { column } from '../notation'
import { T, edge, pell, river, vertex, type Lesson } from './lesson'

const labels = (form: Form) => '[' + form.join(',') + ']'

export const periodicRiver: Lesson = {
  slug:'rivers',title:'Indefinite forms and periodic rivers',form:pell,accepts:river,
  bigIdea:[
    T`Positive and negative faces meet along the <dfn>river</dfn>. Walk with the positive bank on the same side and record $[A,t,B]$ at each edge. How far do you travel before both bank values and the signed edge label agree with the ones you started with?`,
  ],
  result:{
    title:'Theorem (periodicity of the river)',
    statement:T`For an integral binary quadratic form of positive nonsquare discriminant, the edges separating positive and negative faces form one infinite path in both directions. Along this river the bank values, signed edge labels and left and right turns repeat with a common period.`,
  },
  frames(f) {
    const {edges,automorph} = riverPeriod(f)
    const start = edges[0]
    const length = edges.length
    const closing = {...start, matrix:mul(automorph,start.matrix)}
    return [...edges,closing].map((current,i)=>{
      const select = edge(current.matrix)
      if (i === 0) return {
        title:'Read the starting edge',
        text:T`Take the positive bank first, $A=f(u)$, and the negative bank second, $B=f(v)$. Read the edge toward the face $u+v$ and record its signed label $t$. On the following steps the first diagram traces the walk and the second shows the current edge in its own basis.`,
        tex:T`[A,t,B]_0=${labels(start.form)}`,labelBasis:start.matrix,select,
        compareInBasis:start.matrix.some((x,j)=>x!==ID[j]) ? start.matrix : undefined,
        detail:{title:'Go directly to the repeat',paragraphs:[
          T`<a href="#/proofs/rivers?f=${f.join(',')}&amp;step=${length+1}">Compare the starting labels with the edge after $${length}$ moves.</a>`,
        ]},
      }
      const previous = edges[i-1]
      // Keep the start and the recent trail visible in the two coordinate views.
      const recent = edges.slice(Math.max(0,i-4),i)
      const marks = (i>4 ? [start,...recent] : recent).map(e=>edge(e.matrix))
      if (i === length) {
        const [p,q,r,s] = current.matrix
        return {
          title:'See the starting labels on a new edge',
          text:T`Compare the starting labels in the first diagram with the labels in the second. After $${length}$ moves, the same triple appears between the new columns $${column([p,r])}$ and $${column([q,s])}$ in the original coordinates. The next sum face has the same value as before, so the turns begin to repeat.`,
          tex:T`[A,t,B]_{${i}}=[A,t,B]_0=${labels(start.form)}`,select,marks,labelBasis:start.matrix,
          compareWith:{form:closing.form,labelBasis:ID,select:edge(),marks:[]},
        }
      }
      const sum = previous.form[0]+previous.form[1]+previous.form[2]
      const bank = sum>0n ? 'positive' : 'negative'
      return {
        title:`Follow the river to edge ${i}`,
        text:T`The next face has value $f(u+v)=${sum}$, so it replaces the ${bank} bank. The marked trail leads to the selected edge. Compare its two bank values and signed label with those on the preceding edge.`,
        tex:T`${labels(previous.form)}\ \longrightarrow\ ${labels(current.form)}`,select,marks,labelBasis:current.matrix,compareInBasis:current.matrix,
      }
    })
  },
  proof(f) {
    const {edges,automorph} = riverPeriod(f)
    const first = edges[0], second = edges[1]
    const end = mul(automorph,first.matrix)
    const startEdge = edge(first.matrix)
    return [
      {title:'Follow the boundary between the signs',
        text:T`Both signs occur, and the <a href="#/proofs/lakes">lake criterion</a> rules out zero. By connectedness there is an edge between opposite signs. At either endpoint two of the three faces have the same sign. Exactly two edges separate opposite signs, so there is a unique way to continue. The <a href="#/proofs/tree">tree</a> has no cycles, so this path continues forever in both directions.`,
        tex:T`A=f(u)>0>B=f(v)`,labelBasis:first.matrix,select:vertex(first.matrix),marks:[startEdge,edge(second.matrix)]},
      {title:'Leaving the river keeps you on one bank',
        text:T`Take the third edge at a river vertex. Call its two same-sign face values $P,Q$ and the face left behind $R$. Use $-f$ on the negative bank so that $P,Q>0$ and $R<0$. The new face exceeds $P+Q$. From there the <a href="#/proofs/climbing">climbing lemma</a> keeps every outward branch positive. Every branch off the path stays on its own bank, so there is only one river.`,
        tex:T`R'=2(P+Q)-R>P+Q`,select:edge(first.matrix,first.turn==='L'?1:0),marks:[startEdge,edge(second.matrix)]},
      {title:'Bound the labels on a river edge',
        text:T`Keep the positive face first in a determinant-one basis. The <a href="#/proofs/edge-discriminant">edge formula</a> bounds the signed integer $t$ and the product of the positive integers $A$ and $-B$. For fixed discriminant there are only finitely many possible triples $[A,t,B]$.`,
        tex:T`\begin{gathered}\Delta=t^2+4A(-B)\\ |t|<\sqrt{\Delta},\qquad 1\le A(-B)\le\Delta/4\end{gathered}`,select:startEdge,labelBasis:first.matrix},
      {title:'A repeated triple repeats the whole walk',
        text:T`The triple determines the forward face $f(u+v)$, whose sign tells us which bank to replace. It also determines the backward face $f(u-v)$, so the preceding edge is forced as well. An infinite walk through finitely many triples must repeat one. Walking backward from the two occurrences gives a repeat of the starting triple. Walking forward gives the same labels and turns for every subsequent period.`,
        tex:T`f(u+v)=A+B+t,\qquad f(u-v)=A+B-t`,labelBasis:end,select:edge(end),marks:[startEdge],compareInBasis:end,
        detail:{title:'How a period records a proper class',paragraphs:[
          T`A determinant-one change of basis preserves the oriented river. Starting elsewhere on that river just shifts the list of triples cyclically. Conversely, matching one oriented triple gives a change of basis between the forms. <a href="https://arxiv.org/html/2408.14405v1#S6.SS2">See O’Sullivan on the cycle of river edges.</a>`,
        ]}},
    ]
  },
}
