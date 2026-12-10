import { discriminant, ID, transform, type Mat, type Vec } from '../math/core'
import { boundaryAt, crossEdge, descend, faces, vertexRule } from '../math/topology'
import { formTeX } from '../explorer-state'
import { markAt, pathMarks } from './common'
import { foundations } from './foundations'
import { applications } from './applications'
import { T, squares, hex, face, edge, vertex, positive, type Lesson } from './lesson'

export type { Lesson } from './lesson'

export const lessons: Lesson[] = [
  ...foundations,
  {slug:'face-rule',title:'Walking around one face',form:hex,accepts:()=>true,
    bigIdea:[
      T`Choose a face with vector $v$ and keep it in view. Starting from a neighbor $w$, adding $v$ to its column takes one step along the boundary. Watch the face values and the edge labels. If the fixed face has value $A=f(v)$, each step adds $2A$ to the signed edge label.`,
    ],
    result:{
      title:'Proposition (values around a face)',
      statement:T`Fix a basis $v,w$ of $\mathbb Z^2$ and write $A=f(v)$, $B=f(w)$ and $t=f(v+w)-A-B$. In boundary order the neighbors of $\pm v$ have values $f(w+nv)=B+nt+n^2A$ for $n\in\mathbb Z$. The signed edge label at the $n$th neighbor is $t_n=t+2nA$.`,
    },
    proof:()=>[
      {title:'List the neighbors in order',text:'Fix v and a neighbor w with determinant one. In the basis v,w every other column with determinant one against v has coordinates (n,1). Sign identification covers the opposite orientation as well.',tex:T`w_n=w+nv,\qquad n\in\mathbb Z`,labelBasis:ID,select:face([1n,0n])},
      {title:'Take a finite difference',text:T`In the basis $v,w$ the form is $Ax^2+txy+By^2$. Substituting $(n,1)$ gives the value at $w_n$. The signed edge label is $t_n=f(w_{n+1})-A-f(w_n)$, since $w_{n+1}=w_n+v$. Subtracting consecutive values gives $t_n=t+2nA$.`,tex:T`f(w_n)=B+nt+n^2A,\quad t_n=t+2nA`,labelBasis:ID,select:face([1n,0n])},
    ],
    frames(f) {
      const v:Vec=[1n,0n], w:Vec=[0n,1n]
      return [0n,1n,2n].map((n,i)=>{
        const neighbor=boundaryAt(f,v,w,n)
        const focus:Mat=[1n,n,0n,1n]
        return {title:['Choose a neighboring column','Take one boundary step','Compare consecutive signed labels'][i],
          text:['Every column forming a determinant-one basis with v differs from w by an integral multiple of v. Identification up to sign also covers determinant minus one.',
          'Expand the quadratic form at w + nv. The constant, linear and quadratic terms give the entire sequence of neighboring face values.',
          'Compare the signed edge labels at the first and second steps. Their difference is twice the value on the fixed face. <a href="#/proofs/lake-shore">See what happens when the fixed face is a lake.</a>'][i],
          tex:[T`f(w)=B=${neighbor.value}`, T`f(w+v)=A+B+t=${neighbor.value}`,
            T`t_2=t+4A=${neighbor.signedLabel},\quad t_2-t_1=2A=${2n*f[0]}`][i],
          focus,labelBasis:ID,select:face(v),marks:[face(neighbor.vector)]}
      })
    }},
  {slug:'vertex-rule',title:'Three values determine the arrows',form:hex,accepts:()=>true,labelHomeEdge:true,
    bigIdea:[
      T`An edge arrow points toward the larger of its two end values. The sign of an outward step tells you how to draw the arrow. A positive step points away from the vertex, a negative one points back, and zero gives a level edge.`,
    ],
    result:{
      title:'Proposition',
      statement:T`At the vertex with faces $A,B,D$, the signed step outward across the edge opposite $D$ is $t_D=A+B-D$. It equals $-t$ because the outward direction here runs from $D$ to $C$. The other outward steps are $t_A=B+D-A$ and $t_B=A+D-B$.`,
    },
    proof:()=>[
      {title:'Look out from the sum face',text:T`Cross from $D$ toward $C$. Halfway between their values lies $A+B$. Subtract $D$ from this midpoint to get the signed outward step.`,tex:T`t_D=A+B-D=-t,\qquad C=D+2t_D`,select:edge()},
      {title:'Rotate the calculation around the vertex',text:'For each edge, add the side values and subtract the face you are leaving. A positive result points out of the vertex, a negative result points in, and zero leaves the edge level.',tex:T`\begin{aligned}t_A&=B+D-A\\t_B&=A+D-B\\t_D&=A+B-D\end{aligned}`,select:vertex(),marks:[edge(ID,0),edge(ID,1),edge(ID,2)]},
    ],
    frames(f) {
      const {values,outwardLabels}=vertexRule(f,ID)
      const names=['A','B','D'] as const
      return ([0,1,2] as const).map(side=>{
        const end=names[side], left=(side+1)%3, right=(side+2)%3
        const step=outwardLabels[side]
        return {title:`Opposite face ${end}`,text:T`Read outward from the face ${end}=${values[side]}$. The midpoint is the sum of the two faces sharing the selected edge. The far end lies one more step beyond that midpoint.`,
          tex:T`\begin{gathered}t_{${end}}=${names[left]}+${names[right]}-${end}=${step}\\ \text{far end}=${end}+2t_{${end}}=${values[side]+2n*step}\end{gathered}`,select:edge(ID,side),marks:[face(faces(ID)[side])]}
      })
    }},
  {slug:'tree',title:'Why the topograph is a tree',form:hex,labelHomeEdge:true,
    bigIdea:[
      'Connectedness supplies a path between any two vertices. To prove the path is unique, label the entire graph temporarily with one positive form and show that a cycle would have an impossible highest vertex. The choice of form has no effect on the underlying graph.',
    ],
    result:{
      title:'Theorem',
      statement:T`The topograph is a tree. Between any two of its vertices there is exactly one simple path.`,
    },
    frames:()=>[
      {title:'Give each vertex an integer height',text:'Use the sum of the three face values as height. Crossing an edge trades one end value for the other. From the vertex with faces $A,B,D$ to the one with faces $A,B,C$, the height change is $C-D=-2t$. For this form every cross coefficient is odd, since its square is congruent to the odd discriminant modulo four. Neighboring heights therefore differ.',tex:T`f=x^2+xy+y^2,\quad D(f)=-3,\quad H=A+B+D,\quad H'-H=-2t`,select:vertex()},
      {title:'Only one direction can go downhill',text:'To go down across the edge opposite $D$ requires $D$ to exceed the sum of the other two positive labels. Two different labels at this vertex cannot each exceed the sum of the others. In the picture only the edge opposite 3 descends.',tex:T`(A,B,D)=(1,1,3),\quad 3>1+1`,select:edge(),marks:[face([1n,1n])]},
      {title:'Rule out a cycle',text:'On any finite simple cycle choose a vertex of greatest height. Its two distinct neighbors on the cycle would both have smaller height. The vertex rule allows at most one such neighbor. Thus there are no cycles. Together with connectedness this proves the graph is a tree.',tex:T`\text{connected and acyclic}\ \Longrightarrow\ \text{one simple path between any two vertices}`,marks:pathMarks([ID,crossEdge(ID,0),crossEdge(crossEdge(ID,0),1)])},
    ]},
  {slug:'climbing',title:'The climbing lemma',form:hex,accepts:positive,
    bigIdea:[
      T`On a positive definite topograph every face value is positive. Take one uphill step and compare the new face with the two faces beside the edge. At the next fork, the vertex rule tells you whether the climb continues.`,
    ],
    result:{
      title:'Climbing lemma',
      statement:T`Cross an edge along its arrow with a positive face on each side. Along either forward branch, every subsequent edge points outward and each newly encountered face value is strictly larger than the preceding one.`,
    },
    frames(f) {
      const well=descend(f).basis
      const side=([0,1,2] as const).find(i=>vertexRule(f,well).outwardLabels[i]>0n)!
      const next=crossEdge(well,side), [A,t,B]=transform(f,next), D=A+B+t
      return [
        {title:'Start on an increasing edge',text:'The two side values are positive and the signed step is positive. Their sum plus that step exceeds either side.',tex:T`A=${A},\quad B=${B},\quad t=${t},\quad D=A+B+t=${D}`,labelBasis:next,focus:well,select:edge(well,side)},
        {title:'Follow either child',text:'For the next edge retaining $A$ and $D$, the vertex rule gives a positive label. The other child retains $B$ and $D$ and gives the analogous expression.',tex:T`A+D-B=2A+t=${2n*A+t},\qquad B+D-A=2B+t=${2n*B+t}`,labelBasis:next,focus:next,marks:[edge(next,0),edge(next,1)]},
        {title:'Repeat the argument',text:'Each new face exceeds the larger side value, and each child satisfies the original hypotheses. Induction covers the whole branch. Applying the argument to the negative of a form controls branches of negative values.',tex:T`A+D+(2A+t)>D`,labelBasis:next,focus:crossEdge(next,1),marks:pathMarks([well,next,crossEdge(next,1)])},
      ]
    }},
  {slug:'wells',title:'Positive definite forms and wells',form:squares,accepts:positive,
    bigIdea:[
      T`Walking against an arrow trades one face for a smaller one. The sum of the three positive face values drops at every such step. Follow the descent until it stops, then look at the arrows around the bottom.`,
    ],
    result:{
      title:'Theorem (the well of a definite form)',
      statement:T`Every positive definite integral binary quadratic form has a unique well, either one vertex or a level edge with its two endpoints. A face incident to the well carries the least value of the form on nonzero vectors in $\mathbb Z^2$.`,
    },
    frames(f) {
      const start:Mat=[1n,3n,0n,1n], d=descend(f,start), path=[...d.path]
      return [
        {title:'Leave a larger end face',text:'Moving against an arrow lowers the sum of the three positive face values by a positive integer. The descent must stop.',tex:T`f=${formTeX(f)},\qquad D=${discriminant(f)}<0`,focus:start,select:vertex(start)},
        {title:'Reach the bottom',text:'A simple well has three outgoing arrows. At a double well a zero edge joins two equally low endpoints. At most one edge can be downhill at a positive vertex because at most one value exceeds the sum of the other two.',tex:T`A,B,D>0,\qquad t_D=A+B-D`,labelBasis:d.basis,focus:d.basis,select:markAt(f,d.basis),marks:pathMarks(path)},
        {title:'Every other branch climbs',text:'Climbing from the bottom covers every outward branch. A second well would require a descending edge on one of those branches. The surrounding faces contain the minimum; choosing an ordered basis gives the Gauss-reduced representative.',tex:T`|b|\le a\le c,\qquad b\ge0\ \text{if }|b|=a\text{ or }a=c`,focus:d.basis,marks:faces(d.basis).map(face)},
      ]
    }},
  {slug:'discriminant',title:'Discriminant bounds at a well',form:[2n,2n,3n],
    bigIdea:[
      T`How small a positive value must occur? At a well, choosing a reduced basis puts the coefficients in the order $|b|\le a\le c$. This limits the search for both represented integers and classes. For indefinite forms there is a <a href="#/proofs/river-bounds">bound at a river bend</a>.`,
    ],
    result:{
      title:'Theorem (bound at a well)',
      statement:T`Let $m$ be the least value of a positive definite integral binary quadratic form on nonzero vectors in $\mathbb Z^2$. If its discriminant is $D$, then $3m^2\le |D|$. Equality occurs for $x^2+xy+y^2$.`,
    },
    frames:()=>[
      {title:'Choose a shortest primitive column',text:'Call its value a. Complete it to a basis and add multiples of the first column to the second. Each shear changes b by 2a, so a representative satisfies |b| ≤ a. The second column is nonzero, so its value c is at least a.',tex:T`0<a\le c,\qquad |b|\le a`,select:edge()},
      {title:'Bound the smallest face at a well',text:'For a positive definite form, choose a reduced basis with |b| ≤ a ≤ c. Then 4ac − b² is at least 3a². The first basis vector already represents a, so this guarantees a positive value at most √(|D|/3). For D = −20 the integer bound is 2, attained on the highlighted face.',tex:T`3a^2\le4ac-b^2=|D|,\qquad a\le\left\lfloor\sqrt{20/3}\right\rfloor=2`,focus:descend([2n,2n,3n]).basis,select:face([1n,0n])},
      {title:'See equality in the hexagonal form',text:'Here all three reduced coefficients are one. The least positive integer value is 1, attained at the coordinate faces. Thus the constant three in the bound is sharp.',tex:T`D=-3,\qquad \min_{0\ne v\in\mathbb Z^2} f(v)=1=\sqrt{|D|/3}`,form:hex,select:face([1n,0n])},
    ]},
  {slug:'representations',title:'Representations by positive definite forms',form:squares,
    bigIdea:[
      T`A <dfn>primitive representation</dfn> uses a column whose coordinates are coprime. For the sum of two squares, 25 appears at the face with coordinates 3 and 4. The pair with coordinates 5 and 0 also gives 25. To find it on the tree, start at the face of value 1 and scale its vector by 5.`,
    ],
    result:{
      title:'Proposition (representation by a face)',
      statement:T`A positive definite integral form represents $n>0$ if and only if some face carries $n/k^2$ for a positive integer $k$ with $k^2\mid n$. Only finitely many faces have value at most $n$.`,
    },
    frames:()=>[
      {title:'Find a primitive face',text:'The highlighted primitive face gives a representation of 25. At a definite well, stop exploring a climbing branch as soon as its new absolute value exceeds the target.',tex:T`3^2+4^2=25`,focus:[3n,-1n,4n,-1n],select:face([3n,4n])},
      {title:'Restore the common factor',text:'A pair with greatest common divisor k gives k² times its primitive value. Here the coordinate face gives an additional imprimitive solution. Zero always has the origin as a solution.',tex:T`f(5,0)=5^2f(1,0)=25`,select:face([1n,0n])},
      {title:'Know when the search is finished',text:'Start with the faces at the well. Down every outward branch each newly introduced integer value grows strictly, so a bound of n cuts off that branch after at most n increasing steps. For each divisor k² of n, repeat the primitive search at n/k². For a positive definite form, zero occurs only at the origin and negative targets never occur.',tex:T`n=25,\quad k=1,5,\quad n/k^2=25,1`,select:edge()},
    ]},
  {slug:'classes',title:'Why a positive definite class number is finite',form:[2n,2n,3n],
    bigIdea:[
      T`Different forms can share a discriminant and still have different labeled topographs. Compare the smallest face values at the two wells of discriminant $-20$. To count the classes, keep forms whose coefficients have greatest common divisor one and identify forms related by a determinant-one change of basis.`,
    ],
    result:{
      title:'Theorem (finiteness of the class number)',
      statement:T`For each negative discriminant $D\equiv 0,1\pmod 4$, there are finitely many primitive positive definite forms up to proper equivalence. Their number is the class number $h(D)$.`,
    },
    frames:()=>[
      {title:'Bound the possible wells',text:'In a reduced positive definite basis, c is at least a and the absolute cross term is at most a. This bounds a, then b; the discriminant determines c. Boundary sign conventions select a unique representative.',tex:T`|D|=4ac-b^2\ge3a^2`,focus:descend([2n,2n,3n]).basis},
      {title:'Compare two wells at −20',text:'There are exactly two reduced forms here. Their minima are 1 and 2, so no integral change of basis can identify them.',tex:T`[1,0,5],\qquad [2,2,3],\qquad h(-20)=2`,form:[1n,0n,5n],select:edge()},
      {title:'Finish the finite count',text:'For each possible a there are only finitely many b between −a and a. Once they are chosen, c is forced. Keep integral primitive reduced triples, with b nonnegative on either reduction boundary. Every positive definite class occurs in this list, so the class number is finite.',tex:T`1\le a\le\sqrt{|D|/3},\quad |b|\le a,\quad c=\frac{b^2-D}{4a}`,select:vertex()},
    ]},
  {slug:'unbounded',title:'Why class numbers are unbounded',form:squares,
    bigIdea:[
      T`Take a product $N$ of distinct primes and split it into two factors $d$ and $e$. The form $dx^2+ey^2$ has discriminant $-4N$, and the smaller factor is its least positive value. Different unordered factor pairs give distinguishable wells. Add more primes to make the number of distinct wells exceed any count you choose.`,
    ],
    result:{
      title:'Theorem (unboundedness of class numbers)',
      statement:T`If $N$ is a product of $k\ge1$ distinct primes, then $h(-4N)\ge 2^{k-1}$. In particular, the class numbers of positive definite integral forms are unbounded.`,
    },
    frames(_f,k) {
      const primes=[2n,3n,5n,7n,11n,13n,17n,19n].slice(0,k)
      const N=primes.reduce((a,b)=>a*b,1n)
      const small=N===2n?1n:2n
      return [
        {title:'Make wells with a common discriminant',text:'Let N be a product of k distinct primes. For each unordered factor pair d·e = N with d ≤ e, put one factor on each coordinate axis. The factors are coprime, so the diagonal form is primitive.',tex:T`N=${primes.join('\\cdot')}=${N},\quad [d,0,e],\quad D=-4N=${-4n*N}`,form:[1n,0n,N],select:edge()},
        {title:'Separate the wells by their minima',text:'The least positive value of dx² + ey² is d. Distinct unordered factor pairs have different smaller factors, and equivalence preserves all represented values. Each pair therefore contributes a different class.',tex:T`\min_{(x,y)\ne(0,0)}(dx^2+ey^2)=d,\qquad [${small},0,${N/small}]`,form:[small,0n,N/small],select:face([1n,0n])},
        {title:'Let the number of primes grow',text:'Each prime can go into either factor. Interchanging the two factors counts each unordered pair twice. Infinitely many primes let k grow without bound. Additional, nondiagonal classes can increase this lower bound.',tex:T`h(-4N)\ge 2^{k-1},\qquad h(${-4n*N})\ge ${2n**BigInt(k-1)}`,form:[1n,0n,N],select:edge()},
      ]
    }},
  ...applications,
]
