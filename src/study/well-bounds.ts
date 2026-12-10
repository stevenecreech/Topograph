import { discriminant, sqrtFloor, transform, type Form, type Mat } from '../math/core'
import { crossEdge, descend, faces, SIDES, vertexRule, type Side } from '../math/topology'
import { edgeValues } from '../topograph/edge-notation'
import { T, edge, face, positive, type Lesson } from './lesson'

function edgeAtWell(form: Form) {
  const {basis}=descend(form)
  const {values}=vertexRule(form,basis)
  const opposite=SIDES.reduce<Side>((largest,i)=>values[i]>values[largest]?i:largest,2)
  // Crossing makes the third face at the well C (the difference face).
  // Exchanging the two columns orders A and B and keeps the same C and t.
  const outward=crossEdge(basis,opposite)
  const [first,t,second]=transform(form,outward)
  const [p,q,r,s]=outward
  const ordered=first<=second
  const labelBasis:Mat=ordered ? outward : [q,p,s,r]
  const labels=edgeValues(ordered ? [first,t,second] : [second,t,first])
  const [u,v]=faces(labelBasis)
  const diagram={labelBasis,select:edge(basis,opposite),marks:[face(u),face(v)]}
  return {labels,diagram}
}

export const wellBounds: Lesson = {
  slug:'discriminant',title:'Discriminant bounds at a well',form:[2n,2n,3n],accepts:positive,
  bigIdea:[
    T`At a well of a positive definite form, pick the two smallest face values, $A\le B$, and read the label $t$ on their shared edge. How large can those values be for a given discriminant?`,
  ],
  result:{
    title:'Theorem (bounds at a well)',
    statement:T`Write $\Delta=D(f)=t^2-4AB$. Then $|t|\le A\le B$. The least represented positive integer is $A$, and the face values satisfy $A\le\sqrt{|\Delta|/3}$ and $\frac{|\Delta|}{4A}\le B\le\frac{|\Delta|+A^2}{4A}$.`,
  },
  frames(form) {
    const {labels:{A,B,C,t},diagram}=edgeAtWell(form)
    const magnitude=-discriminant(form)
    return [
      {title:'Pick the two smallest faces',text:T`The marked faces have values $A$ and $B$. Their common edge is highlighted. Call the third face at this end $C$, so that $A\le B\le C$. At a double well either endpoint gives the same three values.`,
        tex:T`A=${A},\qquad B=${B},\qquad C=${C}`,...diagram},
      {title:'Read the edge away from the well',
        text:t===0n ? T`Here $C=A+B$, so the edge is level. Its label is zero.` :
          T`Read from $C$ toward the far end. The midpoint is $A+B$, so the edge label is the step from $C$ to $A+B$.`,
        tex:T`t=A+B-C=${A}+${B}-${C}=${t}`,...diagram},
      {title:'Bound both face values',text:T`Read the discriminant from that edge and round down to get an integer upper bound for $A$. Using the marked value of $A$ then gives a bound for $B$.`,
        tex:T`\begin{aligned}\Delta&=${t}^2-4\cdot ${A}\cdot ${B}=-${magnitude}\\ A&\le\left\lfloor\sqrt{${magnitude}/3}\right\rfloor=${sqrtFloor(magnitude/3n)}\\ B&\le\left\lfloor\frac{${magnitude}+${A}^2}{4\cdot ${A}}\right\rfloor=${(magnitude+A*A)/(4n*A)}\end{aligned}`,...diagram},
    ]
  },
  proof(form) {
    const {diagram}=edgeAtWell(form)
    return [
      {title:'Bound the edge label by the smallest face',text:T`The edge points out of the well or is level, so its midpoint $A+B$ is at least the end value $C$. Their difference is the label’s magnitude. Since $C\ge B$, that difference is at most $A$. Equality occurs when $C=B$.`,
        tex:T`0\le |t|=A+B-C\le A\le B`,...diagram},
      {title:'Bound the smallest face',text:T`In the edge formula $\Delta=t^2-4AB$, we have $t^2\le A^2$ and $B\ge A$. Substituting gives the bound below. For <a href="#/proofs/discriminant?f=1,1,1&amp;mode=proof&amp;step=2">$x^2+xy+y^2$</a>, the three well faces all have value $1$ and $|\Delta|=3$, so equality occurs.`,
        tex:T`|\Delta|=4AB-t^2\ge 4AB-A^2\ge 3A^2`,...diagram},
      {title:'Bound the second face',text:T`Once $A$ is known, solve the same edge formula for $B$. The label satisfies $0\le t^2\le A^2$, giving both endpoints of the interval.`,
        tex:T`\frac{|\Delta|}{4A}\le B=\frac{|\Delta|+t^2}{4A}\le\frac{|\Delta|+A^2}{4A}`,...diagram,
        detail:{title:'A bound for B using only the discriminant',paragraphs:[
          T`Since $1\le A\le B$, we have $4AB-A^2-(4B-1)=(A-1)(4B-A-1)\ge0$. Thus $4B-1\le|\Delta|$ and $B\le\lfloor(|\Delta|+1)/4\rfloor$. For an indefinite form, see the <a href="#/proofs/river-bounds">bound at a river bend</a>.`,
        ]}},
    ]
  },
}
