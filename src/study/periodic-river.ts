import { ID, mul, type Form } from '../math/core'
import { riverPeriod } from '../math/reduction'
import { formTeX } from '../explorer-state'
import { column, matrix } from '../notation'
import { T, edge, pell, river, type Lesson } from './lesson'

const labels = (form: Form) => '[' + form.join(',') + ']'

export const periodicRiver: Lesson = {
  slug:'rivers',title:'Why the river is periodic',form:pell,accepts:river,
  bigIdea:[
    T`An <a href="#/proofs/infinite-river">infinite river</a> has only <a href="#/proofs/river-labels">finitely many possible edge triples</a> at its discriminant. Somewhere a triple must recur. Why does the whole pattern of bank values and turns then repeat?`,
  ],
  result:{
    title:'Theorem (periodicity of the river)',
    statement:T`For an integral form of positive nonsquare discriminant, the labels and turns along its river are periodic. Let $U$ and $V$ have as columns the oriented bank vectors at the start and one period later. Then $M=VU^{-1}$ carries the first edge to the second and satisfies $f(Mw)=f(w)$ for every column $w$.`,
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
          text:T`Compare the starting labels in the first diagram with the labels in the second. After $${length}$ moves, the same triple appears between the new columns $${column([p,r])}$ and $${column([q,s])}$ in the original coordinates. Put the starting columns into $U$ and these returning columns into $V$. Both edges give the same coefficients, so their change of basis preserves $f$.`,
          tex:T`\begin{gathered}[A,t,B]_{${i}}=[A,t,B]_0=${labels(start.form)}\\ M=VU^{-1}=${matrix(automorph)}\\ f\!\left(M\binom{x}{y}\right)=${formTeX(f)}\end{gathered}`,select,marks,labelBasis:start.matrix,
          compareWith:{form:closing.form,labelBasis:ID,select:edge(),marks:[]},
          detail:{title:'Read the matrix from the two edges',paragraphs:[
            T`Choose signs so each ordered basis has determinant $+1$ and its sum face lies ahead. The columns give $U=${matrix(start.matrix)}$ and $V=${matrix(current.matrix)}$. Both bases give the same coefficients $[A,t,B]$, so $f(Uz)=f(Vz)$ for every $z$. This is why changing basis by $M$ gives back the original form.`,
            T`For $f(x,y)=x^2-Ny^2$, the home bank values are $1$ and $-N$. Each power of the period matrix carries the first coordinate column to another solution of $x^2-Ny^2=1$. <a href="#/proofs/pell?f=${f.join(',')}">See why every solution occurs.</a>`,
          ]},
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
    const first = edges[0]
    const end = mul(automorph,first.matrix)
    const startEdge = edge(first.matrix)
    return [
      {title:'Some triple must occur twice',
        text:T`Index the edges of the <a href="#/proofs/infinite-river">infinite river</a> in walking order. Write $T_n=[A_n,t_n,B_n]$ for the triple at edge $n$, always recording the positive bank first in a determinant-one basis. The <a href="#/proofs/river-labels">finite list at this discriminant</a> has, say, $N$ entries. Among the first $N+1$ edges, at least two have the same triple.`,
        tex:T`T_i=T_j\qquad\text{for some }0\le i<j\le N`,labelBasis:first.matrix,select:startEdge},
      {title:'A repeated triple repeats the whole walk',
        text:T`At matching triples, the forward face has the same value $A+B+t$. Its sign tells us which bank to replace by $u+v$, so the next triple agrees too. Looking backward uses $u-v$ and its value $A+B-t$. Thus matching triples give matching neighbors in both directions. The gap $j-i$ is a period of the entire labeled river.`,
        tex:T`T_{n+(j-i)}=T_n\qquad(n\in\mathbb Z)`,labelBasis:end,select:edge(end),marks:[startEdge],compareInBasis:end,
        detail:{title:'How a period records a proper class',paragraphs:[
          T`At $\Delta=8$, the <a href="#/proofs/rivers?f=1,0,-2&amp;step=5">four-move walk</a> passes through all four possible triples. Each is the same form in a different determinant-one basis. This accounts for every primitive proper class, so $h(8)=1$.`,
          T`A determinant-one change of basis preserves the oriented river. Starting elsewhere on that river just shifts the list of triples cyclically. Conversely, matching one oriented triple gives a change of basis between the forms. <a href="https://arxiv.org/html/2408.14405v1#S6.SS2">See O’Sullivan on the cycle of river edges.</a>`,
        ]}},
      {title:'The period gives a symmetry of the form',
        text:T`Put the oriented bank columns into $U$ at the starting edge and $V$ at its first return. The same triple gives the same polynomial in both bases, so $f(Uz)=f(Vz)$ for every $z$. Set $w=Uz$. The matrix $M=VU^{-1}$ moves the two starting columns to the two returning columns and is an <dfn>automorphism</dfn> of $f$.`,
        tex:T`M=VU^{-1}\in\mathrm{SL}_2(\mathbb Z),\qquad f(Mw)=f(w)`,select:edge(end),marks:[startEdge],labelBasis:end,compareInBasis:automorph},
    ]
  },
}
