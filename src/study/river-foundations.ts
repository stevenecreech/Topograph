import { ID } from '../math/core'
import { crossEdge } from '../math/topology'
import { T, edge, face, pell, vertex, type Lesson } from './lesson'

// For x² − 2y², extend the home river edge past each of its endpoints.
const riverSegment = [edge(crossEdge(ID,2),0),edge(),edge(ID,1)]
const homeBanks = {labelBasis:ID,select:edge(),marks:[face([1n,0n]),face([0n,1n])]}

export const infiniteRiver: Lesson = {
  slug:'infinite-river',title:'Why the river is infinite',form:pell,
  bigIdea:[
    T`The edges with a positive face on one side and a negative face on the other form the <dfn>river</dfn>. At a vertex of the river, which edge can you take next?`,
  ],
  result:{
    title:'Theorem (the infinite river)',
    statement:T`If an integral form has positive nonsquare discriminant, its river is a single path extending infinitely in both directions. For a positive square discriminant, the <a href="#/proofs/reducible">river between two lakes</a> is finite.`,
  },
  frames:()=>[
    {title:'Find an edge between the two signs',
      text:T`For $f(x,y)=x^2-2y^2$, the home edge separates the face of value $1$ from the face of value $-2$. Look at the third face at either endpoint. Both have value $-1$.`,
      tex:T`A=1,\qquad B=-2,\qquad C=D=-1`,...homeBanks},
    {title:'Continue past both endpoints',
      text:T`At each end, the river must run between the new $-1$ face and the $1$ face. The three marked edges show the resulting stretch of river. The remaining branch at each end lies between two negative faces.`,
      tex:T`f(1,-1)=-1,\qquad f(1,0)=1,\qquad f(1,1)=-1`,select:vertex(),marks:riverSegment},
  ],
  proof:()=>[
    {title:'There is always one way forward',
      text:T`The form takes both signs and the <a href="#/proofs/lakes">lake criterion</a> rules out zero. By connectedness, somewhere a positive face meets a negative one. At either end of their edge, the third face has one of those two signs. Exactly one of the other edges separates opposite signs. We can therefore keep going in either direction, and the <a href="#/proofs/tree">tree</a> prevents us from returning to an earlier vertex.`,
      tex:T`(+,+,-)\quad\text{or}\quad (+,-,-)`,select:vertex(),marks:riverSegment},
    {title:'Every branch stays on its bank',
      text:T`Leave the path along the edge whose two faces have the same sign. Call their values $P,Q$, and call the face left behind $R$. On the negative bank apply the argument to $-f$, so $P,Q>0$ and $R<0$. The new face exceeds $P+Q$. The <a href="#/proofs/climbing">climbing lemma</a> now keeps all faces farther along this branch positive for this choice of sign. Every branch off the path stays on one bank, so there is no second river.`,
      tex:T`R'=2(P+Q)-R>P+Q`,select:edge(ID,0),marks:[edge(),edge(ID,1)]},
  ],
}

export const finiteRiverLabels: Lesson = {
  slug:'river-labels',title:'River labels and the finite class number',form:pell,
  bigIdea:[
    T`Fix a positive nonsquare discriminant $\Delta$. On each river edge record the positive bank value $A$, the signed edge label $t$, and the negative bank value $B$. How many different triples $[A,t,B]$ can we see along an infinite river?`,
  ],
  result:{
    title:'Theorem (finiteness at a fixed discriminant)',
    statement:T`For fixed positive nonsquare $\Delta$, only finitely many oriented river-edge triples $[A,t,B]$ occur. They satisfy $|t|<\sqrt{\Delta}$ and $A(-B)=(\Delta-t^2)/4$. In particular the <a href="#/proofs/class-number">proper class number</a> $h(\Delta)$ is finite.`,
  },
  frames:()=>[
    {title:'Which edge labels can occur at discriminant 8?',
      text:T`At the marked edge $A=1$, $t=0$ and $B=-2$. To find every possible triple, use $\Delta=t^2+4A(-B)$. Since $\Delta=8$, the integer $t$ is even and $t^2<8$. This leaves three choices.`,
      tex:T`t\in\{-2,0,2\}`,...homeBanks},
    {title:'Pair the bank values when the edge label is zero',
      text:T`For $t=0$, the bank magnitudes have product $2$. Its ordered factor pairs are $(1,2)$ and $(2,1)$. Read the two resulting triples on the marked edges.`,
      tex:T`[1,0,-2],\qquad [2,0,-1]`,...homeBanks,compareWith:{form:[2n,0n,-1n],...homeBanks}},
    {title:'Pair the bank values for the other two labels',
      text:T`For $t=\pm2$, the bank magnitudes have product $1$. Both banks are now forced. Together with the two triples for $t=0$, this makes four possible labels for the <a href="#/proofs/rivers">walk along the periodic river</a>.`,
      tex:T`[1,-2,-1],\qquad [1,2,-1]`,form:[1n,-2n,-1n],...homeBanks,compareWith:{form:[1n,2n,-1n],...homeBanks}},
  ],
  proof:()=>[
    {title:'Bound the signed label, then factor',
      text:T`Choose a determinant-one basis at the edge with $A>0>B$. The <a href="#/proofs/edge-discriminant">edge formula</a> gives $t^2<\Delta$, leaving finitely many integers $t$. For each one, keep the pairs $(A,-B)$ whose product is $(\Delta-t^2)/4$. A positive integer has finitely many ordered factor pairs.`,
      tex:T`\begin{gathered}\Delta=t^2+4A(-B)\\\max(A,-B)\le A(-B)\le\lfloor\Delta/4\rfloor\end{gathered}`,...homeBanks},
    {title:'Every proper class occurs on the list',
      text:T`Every form of this discriminant has <a href="#/proofs/infinite-river">a river</a>. In an oriented basis $u,v$ at any of its river edges the form has the coefficients below. Hence every primitive proper class has a representative on our finite list. Keep triples with $\gcd(A,t,B)=1$ for the primitive count. Several triples can represent the same class.`,
      tex:T`f(xu+yv)=Ax^2+txy+By^2`,...homeBanks,
      detail:{title:'See the count at another discriminant',paragraphs:[
        T`The <a href="#/class?D=12">class-number tool at $\Delta=12$</a> lists the primitive triples and groups those in the same proper class.`,
      ]}},
  ],
}
