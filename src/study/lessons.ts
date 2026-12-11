import { discriminant, ID, transform, type Mat, type Vec } from '../math/core'
import { boundaryAt, crossEdge, descend, faces, SIDES, vertexRule } from '../math/topology'
import { formTeX } from '../explorer-state'
import { basisForEdge, edgeValues } from '../topograph/edge-notation'
import { inlineTeX, markAt, pathMarks } from './common'
import { foundations } from './foundations'
import { applications } from './applications'
import { wellBounds } from './well-bounds'
import { T, squares, hex, face, edge, vertex, positive, type Lesson } from './lesson'

export type { Lesson } from './lesson'

// Both reduced representatives in the class-number example have A and B on the home edge.
const homeWellEdge = {labelBasis:ID, select:edge(), marks:[face([1n,0n]),face([0n,1n])]}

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
      {title:'List the neighbors in order',text:T`Choose $w$ with $\det(v,w)=1$. Write any neighbor as $rv+sw$. Its determinant with $v$ is $s=\pm1$. Since the face represents both signs, choose the column with $s=1$. This gives each neighbor exactly once.`,tex:T`w_n=w+nv,\qquad n\in\mathbb Z`,labelBasis:ID,select:face([1n,0n])},
      {title:'Take a finite difference',text:T`In the basis $v,w$ the form is $Ax^2+txy+By^2$. Substituting $(n,1)$ gives the value at $w_n$. The signed edge label is $t_n=f(w_{n+1})-A-f(w_n)$, since $w_{n+1}=w_n+v$. Subtracting consecutive values gives $t_n=t+2nA$.`,tex:T`f(w_n)=B+nt+n^2A,\quad t_n=t+2nA`,labelBasis:ID,select:face([1n,0n])},
    ],
    frames(f) {
      const v:Vec=[1n,0n], w:Vec=[0n,1n]
      return [0n,1n,2n].map((n,i)=>{
        const neighbor=boundaryAt(f,v,w,n)
        const focus:Mat=[1n,n,0n,1n]
        return {title:['Choose a neighboring column','Take one boundary step','Compare consecutive signed labels'][i],
          text:[T`Keep the horizontal face $v$ fixed. Start with its vertical neighbor $w$. On the highlighted edge, read the value $A=f(v)$ and the signed label $t_0$.`,
          T`Move to $w_1=w+v$. This was the sum face at the previous edge. Here it is the neighboring face labeled $B$. Read the new signed label $t_1$ on the highlighted edge.`,
          T`Move once more to $w_2=w+2v$. Compare this edge’s signed label $t_2$ with $t_1$ from the previous step. Their difference is twice the value on the fixed face. <a href="#/proofs/lake-shore">See what happens when the fixed face is a lake.</a>`][i],
          tex:[T`f(w)=${neighbor.value},\quad t_0=${neighbor.signedLabel}`, T`f(w+v)=f(v)+f(w)+t_0=${neighbor.value},\quad t_1=${neighbor.signedLabel}`,
            T`t_2=t_0+4A=${neighbor.signedLabel},\quad t_2-t_1=2A=${2n*f[0]}`][i],
          labelBasis:focus,select:edge(focus),marks:[face(v),face(neighbor.vector)]}
      })
    }},
  {slug:'vertex-rule',title:'Three values determine the arrows',form:hex,accepts:()=>true,labelHomeEdge:'faces',
    bigIdea:[
      T`Three faces meet at a vertex. Pick one, say $D$. Its opposite edge starts at that vertex and runs between the other two faces, $A$ and $B$. To read the arrow, compare $D$ with their sum.`,
      T`For example, in the <a href="#/proofs/vertex-rule?f=2,-1,3&amp;step=1">triad $(2,3,4)$</a>, the face of value $4$ is the largest of the three. Its arrow points away because $4<2+3$.`,
    ],
    result:{
      title:'Proposition (the arrow opposite a face)',
      statement:T`If $D>A+B$, the arrow on the opposite edge points toward face $D$. If $D<A+B$, it points away from $D$. If $D=A+B$, the edge has no arrow. The same rule applies whichever face you pick.`,
    },
    proof:()=>[
      {title:'Find the midpoint',text:T`The highlighted edge has $D$ at one end and $C$ at the other, with $A$ and $B$ on its sides. By the arithmetic progression rule, $A+B$ is the average of the two end values.`,
        tex:T`A+B=\frac{D+C}{2}`,select:edge(),marks:[face([1n,1n]),face([1n,-1n])]},
      {title:'Point toward the larger end',text:T`If $D$ is above the average, $C$ is below it, so the arrow points toward $D$. If $D$ is below the average, the larger end is $C$ and the arrow points away from $D$. If $D$ equals the average, both ends have the same value and the edge is level.`,
        tex:T`\begin{aligned}D>A+B &\implies D>C\\ D<A+B &\implies D<C\\ D=A+B &\implies D=C\end{aligned}`,select:edge(),marks:[face([1n,1n])]},
    ],
    frames(f) {
      const {values}=vertexRule(f,ID)
      const names=['A','B','D'] as const
      return ([2,0,1] as const).map(side=>{
        const [left,right]=[0,1,2].filter(i=>i!==side)
        const end=inlineTeX(names[side]), sum=values[left]+values[right]
        const direction=values[side]>sum ? `The value at ${end} exceeds their sum, so the arrow points toward ${end}.`
          : values[side]<sum ? `The value at ${end} is below their sum, so the arrow points away from ${end}.`
          : `The value at ${end} equals their sum, so the edge is level and has no arrow.`
        return {title:`The edge opposite ${names[side]}`,
          text:`The highlighted edge runs between ${inlineTeX(names[left])} and ${inlineTeX(names[right])}. ${direction}`,
          tex:T`${names[left]}+${names[right]}=${sum},\qquad ${names[side]}=${values[side]}`,
          select:edge(ID,side),marks:[face(faces(ID)[side])]}
      })
    }},
  {slug:'climbing',title:'The climbing lemma',form:hex,labelHomeEdge:'faces',
    accepts:f=>f[0]>=0n && f[2]>=0n && discriminant(f)<=0n,
    bigIdea:[
      T`Follow one arrow into a vertex and look at the two edges you could take next. When the face values are nonnegative, that one incoming arrow determines the directions of the other two.`,
    ],
    result:{
      title:'Climbing lemma',
      statement:T`Cross an edge in the direction of its arrow. If its two side values $A,B$ are nonnegative, both other edges at the vertex you reach point away from that vertex.`,
    },
    frames(f) {
      const {outwardLabels}=vertexRule(f,ID)
      const side=SIDES.find(i=>outwardLabels[i]>0n)
      if (side===undefined) return [{
        title:'Every edge is level',text:'For the zero form all face values are zero. Every edge is level, so there is no incoming arrow to follow.',
        tex:T`A=B=C=D=0`,select:edge(),
      }]
      const next=crossEdge(ID,side), incoming=edge(ID,side)
      const {A,B,C,D}=edgeValues(transform(f,next))
      const forward=crossEdge(next,1)
      return [
        {title:'Follow the incoming arrow',text:T`The new face value $D$ exceeds $A+B$.`,
          tex:T`${D}>${A}+${B}`,labelBasis:next,select:incoming},
        {title:'Read the two outgoing arrows',text:T`You arrive along the red edge. Of the two marked edges ahead, one is opposite $A$ and the other is opposite $B$. Since $A,B\ge0$ and $D>A+B$, each of $A$ and $B$ is smaller than the sum of the other two faces. By the <a href="#/proofs/vertex-rule">rule at a triad</a>, both arrows point away from the vertex.`,
          tex:T`A=${A}<${B+D}=B+D,\qquad B=${B}<${A+D}=A+D`,labelBasis:next,select:incoming,marks:[edge(next,0),edge(next,1)]},
        {title:'Keep walking uphill',text:T`Take either outgoing edge. It becomes the incoming edge at the next vertex, so the lemma applies again. As long as you keep walking without backtracking, each new face value exceeds the previous one. The marked walk shows two crossings.`,
          tex:T`${C}<${D}<${2n*(A+D)-B}`,labelBasis:next,select:vertex(forward),marks:pathMarks([ID,next,forward]),
          detail:{title:'What if the values are nonpositive?',paragraphs:[T`Apply the lemma to $-f$. Its arrows reverse those of $f$, and an uphill walk for $-f$ gives increasing absolute values for $f$.`]}},
      ]
    }},
  {slug:'definiteness',title:'Definiteness and the discriminant',form:hex,
    bigIdea:[
      T`A form is <dfn>positive definite</dfn> if it takes positive values on every nonzero real vector. It is <dfn>negative definite</dfn> if all those values are negative. Can we tell which occurs from the coefficients alone?`,
    ],
    result:{
      title:'Discriminant criterion',
      statement:T`An integral form $f(x,y)=ax^2+bxy+cy^2$ is definite exactly when $D(f)=b^2-4ac<0$. In that case the sign of $a=f(1,0)$ tells whether $f$ is positive or negative definite.`,
    },
    frames:()=>[
      {title:'Read the sign at one face',text:T`For $f(x,y)=x^2+xy+y^2$, the discriminant is negative. The highlighted coordinate face has value $1$, so the form is positive definite.`,
        tex:T`D(f)=1^2-4\cdot1\cdot1=-3,\qquad f(1,0)=1`,select:face([1n,0n])},
      {title:'Negate the form',text:T`Compare the marked face on the two diagrams. For $g=-f$, every face value changes sign and the discriminant stays the same. Negating a negative definite form therefore gives a positive definite one.`,
        tex:T`D(g)=D(f)=-3,\qquad g(1,0)=-1`,marks:[face([1n,0n])],compareWith:{form:[-1n,-1n,-1n],marks:[face([1n,0n])]}},
    ],
    proof:()=>[
      {title:'Complete the square',text:T`Suppose $D(f)<0$. Then $4ac>b^2$, so $a\ne0$. In the identity below, the right side is positive when $y\ne0$. When $y=0$ and $x\ne0$, it reduces to $(2ax)^2>0$. Thus $f(x,y)$ has the sign of $a$ at every nonzero real vector.`,
        tex:T`4af(x,y)=(2ax+by)^2-D(f)y^2`,select:face([1n,0n])},
      {title:'Test two integer vectors',text:T`Conversely, suppose $f$ is definite. Its value $a=f(1,0)$ is nonzero. At $(-b,2a)$ the squared term vanishes. This vector is also nonzero, so its value $-aD(f)$ has the same sign as $a$. Hence $D(f)<0$. These two integer vectors suffice for the converse, so the criterion also holds if we test definiteness on $\mathbb Z^2$.`,
        tex:T`f(1,0)=a,\qquad f(-b,2a)=-aD(f)`,marks:[face([1n,0n]),face([1n,-2n])]},
    ]},
  {slug:'wells',title:'Positive definite forms and wells',form:squares,accepts:positive,
    bigIdea:[
      T`Follow the arrows backward on a positive definite topograph. The <dfn>well</dfn> is where this descent stops.`,
      T`At a <a href="#/proofs/wells?f=1,1,1&amp;step=2"><dfn>simple well</dfn></a>, all three arrows point away from one vertex. A <a href="#/proofs/wells?f=1,0,1&amp;step=2"><dfn>double well</dfn></a> consists of a level edge and its two endpoints. The level edge has no arrow, and the other two arrows at each endpoint point outward.`,
    ],
    result:{
      title:'Theorem (the well of a definite form)',
      statement:T`Every positive definite integral binary quadratic form has a unique well. A face incident to the well carries the least value of the form on nonzero vectors in $\mathbb Z^2$.`,
    },
    frames(f) {
      const start:Mat=[1n,3n,0n,1n], d=descend(f,start), path=[...d.path]
      const landmark=d.landmark
      const doubleWell=landmark.kind==='double-well'
      const labelBasis=doubleWell ? basisForEdge(d.basis,landmark.edge) : d.basis
      return [
        {title:'Leave a larger end face',text:'At most one of three positive face values can exceed the sum of the other two, so at most one edge leads downhill. Each downhill step lowers the sum of the face values by a positive integer. The descent must stop.',tex:T`f=${formTeX(f)},\qquad D=${discriminant(f)}<0`,focus:start,select:vertex(start)},
        {title:doubleWell?'Recognize the double well':'Recognize the simple well',
          text:doubleWell ? T`The end faces $C$ and $D$ have the same value, so the highlighted edge is level. The four arrows around it point out, two at each endpoint.`
            : T`At the highlighted vertex, each face value is smaller than the sum of the other two. By the arrow rule, all three arrows point out.`,
          tex:doubleWell ? T`C=A+B=D` : T`A<B+D,\qquad B<A+D,\qquad D<A+B`,
          labelBasis,focus:d.basis,select:markAt(f,d.basis),marks:pathMarks(path)},
        {title:'Every step from the well climbs',text:'By connectedness, any vertex outside the well can be reached by a shortest path from the well. Its first edge points uphill, and a shortest path never backtracks. By the climbing lemma, each new face exceeds both side values. The path enters its last vertex along an uphill arrow, so that vertex cannot be another well. The least face value occurs at the well, where an ordered basis gives a Gauss-reduced representative.',tex:T`|b|\le a\le c,\qquad b\ge0\ \text{if }|b|=a\text{ or }a=c`,focus:d.basis,marks:faces(d.basis).map(face)},
      ]
    }},
  {slug:'tree',title:'Why the topograph is a tree',form:[1n,-1n,1n],
    bigIdea:[
      T`Suppose the topograph contained a simple cycle. Its vertices and edges come from the lax superbases, so the same cycle would exist for every choice of form. Choose a form with a well on that cycle and start walking around it. The <a href="#/proofs/climbing">climbing lemma</a> says every step is uphill. How could the walk return to the well?`,
    ],
    result:{
      title:'Theorem',
      statement:T`The topograph is a tree. Between any two of its vertices there is exactly one simple path.`,
    },
    frames() {
      const first=crossEdge(ID,2), second=crossEdge(first,0)
      const walk=pathMarks([ID,first,second])
      return [
        {title:'Put a well on the proposed cycle',text:T`Pick a vertex $P$ on the cycle. Choose signs so its faces are represented by $u,v,u+v$. In the basis $u,v$, take the positive definite form below. All three faces have value $1$. Since each $1$ is less than the sum of the other two, all three arrows point out of $P$. This makes $P$ a simple well.`,
          tex:T`f(xu+yv)=x^2-xy+y^2,\qquad f(u)=f(v)=f(u+v)=1`,select:vertex(),marks:faces(ID).map(face)},
        {title:'Walk away from the well',text:T`Call the sum of the three face values at a vertex its height $H$. On the first edge, two values stay fixed and the third rises from $1$ to $3$. At the next vertex the cycle must take a different edge. Either choice climbs again, as the highlighted walk illustrates.`,
          tex:T`\begin{aligned}(1,1,1)&\longrightarrow(1,1,3)\longrightarrow(1,3,7)\\ H:\quad 3&\longrightarrow 5\longrightarrow 11\end{aligned}`,
          select:vertex(second),marks:walk},
        {title:'A climb cannot close up',text:T`A cycle never immediately retraces an edge. By the climbing lemma, every crossing replaces one face value by a larger one and keeps the other two. The height therefore strictly increases at every step. Returning to $P$ would return us to height $3$, which is impossible. So there are no cycles. We already proved the topograph is <a href="#/proofs/connected">connected</a>, so it is a tree.`,
          tex:T`P_k=P_0=P\quad\Longrightarrow\quad 3=H(P_0)<H(P_1)<\cdots<H(P_k)=3`,
          select:vertex(),marks:walk},
      ]
    }},
  wellBounds,
  {slug:'representations',title:'Representations by positive definite forms',form:squares,
    bigIdea:[
      T`A <dfn>primitive representation</dfn> uses a column whose coordinates are coprime. For $x^2+y^2$, the face $\pm\binom34$ has value $25$. The column $\binom50$ also gives $25$. We recover this second representation from the face $\pm\binom10$ by multiplying its column by $5$.`,
    ],
    result:{
      title:'Proposition (representation by a face)',
      statement:T`A positive definite integral form represents $n>0$ if and only if some face carries $n/k^2$ for a positive integer $k$ with $k^2\mid n$. Only finitely many faces have value at most $n$.`,
    },
    frames:()=>[
      {title:'Find a primitive face',text:T`The highlighted face gives a primitive representation of $25$. Walk outward from the well. Once a newly introduced face exceeds $25$, every new face farther along that branch also exceeds $25$.`,tex:T`3^2+4^2=25`,focus:[3n,-1n,4n,-1n],select:face([3n,4n])},
      {title:'Restore the common factor',text:'A pair with greatest common divisor k gives k² times its primitive value. Here the coordinate face gives an additional imprimitive solution. Zero always has the origin as a solution.',tex:T`f(5,0)=5^2f(1,0)=25`,select:face([1n,0n])},
      {title:'Know when the search is finished',text:'Start with the faces at the well. Down every outward branch each newly introduced integer value grows strictly, so a bound of n cuts off that branch after at most n increasing steps. For each divisor k² of n, repeat the primitive search at n/k². For a positive definite form, zero occurs only at the origin and negative targets never occur.',tex:T`n=25,\quad k=1,5,\quad n/k^2=25,1`,select:edge()},
    ]},
  {slug:'class-number',title:'What is the class number?',form:[1n,0n,5n],
    bigIdea:[
      T`Fix a discriminant $D$. Writing the same form in a different oriented basis can change all three coefficients. How many classes remain when we count each form up to these changes of basis?`,
    ],
    result:{
      title:'Definition (class number)',
      statement:T`For a nonsquare discriminant $D\equiv0,1\pmod4$, the <dfn>class number</dfn> $h(D)$ counts proper equivalence classes of primitive integral forms of discriminant $D$. Primitive means $\gcd(a,b,c)=1$. Proper equivalence uses integer changes of basis of determinant $+1$. For $D<0$, we count the positive definite forms.`,
    },
    frames:()=>[
      {title:'Count a change of basis just once',text:T`Start with $f(x,y)=x^2+5y^2$. The substitution $(x,y)\mapsto(x+y,y)$ has determinant $1$, so $g(x,y)=f(x+y,y)$ belongs to the same class. The marked faces show the value $5$ in the two coordinate systems.`,
        tex:T`[1,0,5]\sim[1,2,6],\qquad D(f)=D(g)=-20`,select:face([0n,1n]),compareInBasis:[1n,1n,0n,1n],
        detail:{title:'What happens for positive nonsquare discriminants?',paragraphs:[T`For $D>0$ nonsquare, we count the primitive indefinite forms up to the same determinant-one changes of basis. This gives the narrow ideal class number of the quadratic order of discriminant $D$. <a href="#/class?D=12">Compare the narrow and ordinary counts at $D=12$.</a>`]}},
      {title:'Count a different well separately',text:T`Both forms have discriminant $-20$. At the first well the least positive value is $1$, and at the second it is $2$. A change of basis preserves represented integers, so these are different classes. The <a href="#/class?D=-20">enumeration at $D=-20$</a> gives exactly these two.`,
        tex:T`[1,0,5],\qquad [2,2,3],\qquad h(-20)=2`,marks:[face([1n,0n])],compareWith:{form:[2n,2n,3n],marks:[face([1n,0n])]}},
    ]},
  {slug:'classes',title:'Why a positive definite class number is finite',form:[2n,2n,3n],
    bigIdea:[
      T`Every positive definite topograph has a unique well. Fix a negative discriminant $\Delta$ and pick the two smallest faces at the well, $A\le B$. How many choices are there for those faces and their shared edge label $t$? The <a href="#/proofs/discriminant">bounds at the well</a> let us count them.`,
    ],
    result:{
      title:'Theorem (finiteness of the class number)',
      statement:T`For each negative discriminant $\Delta\equiv 0,1\pmod 4$, the class number $h(\Delta)$ is finite. It counts the wells of primitive positive definite forms up to changes of basis of determinant $+1$, which preserve the cyclic order of faces around a well.`,
    },
    frames:()=>[
      {title:'Try a smallest face of value 1',form:[1n,0n,5n],...homeWellEdge,
        text:T`Take $\Delta=-20$. The bound $A\le\sqrt{20/3}$ leaves just $A=1$ and $A=2$. Start with $A=1$. The edge formula gives $t^2\equiv\Delta\equiv0\pmod4$, so $t$ is even. Since $|t|\le1$, the edge is level. Its two endpoints belong to one double well.`,
        tex:T`A=1,\qquad t=0,\qquad B=\frac{20+0^2}{4\cdot1}=5`},
      {title:'Try a smallest face of value 2',...homeWellEdge,
        text:T`Now $t$ is even and $|t|\le2$. A level edge would give $B=20/8$, which is not an integer. With $|t|=2$ we get $B=3$. The third face at the well has value $C=A+B-|t|=3$. Starting at the face of value $2$, we read $2,3,3$ in either direction around the well. The two signs therefore give one proper class.`,
        tex:T`A=2,\qquad |t|=2,\qquad B=\frac{20+2^2}{4\cdot2}=3`},
      {title:'Count the two wells',form:[1n,0n,5n],...homeWellEdge,compareWith:{form:[2n,2n,3n],...homeWellEdge},
        text:T`Both wells are primitive. Their least face values are $1$ and $2$, so a change of basis cannot identify them. We have exhausted the possible values of $A$ and $t$. <a href="#/class?D=-20">See the enumeration at discriminant $-20$.</a>`,
        tex:T`(A,t,B)=(1,0,5)\ \text{or}\ (2,2,3),\qquad h(-20)=2`},
    ],
    proof:()=>[
      {title:'Bound the choices at the well',...homeWellEdge,
        text:T`At every well, Chapter 18 gives $|t|\le A\le B$ and $3A^2\le|\Delta|$. There are finitely many choices for the positive integer $A$. For each $A$ there are only $2A+1$ integers from $-A$ to $A$ to try for the signed edge label $t$.`,
        tex:T`1\le A\le\left\lfloor\sqrt{|\Delta|/3}\right\rfloor,\qquad -A\le t\le A`},
      {title:'The edge determines the rest',...homeWellEdge,
        text:T`Once $A$ and $t$ are chosen, the discriminant forces $B$. Keep integral values $B\ge A$ with $\gcd(A,t,B)=1$. In the chosen oriented basis the form is $[A,t,B]$, so each triple determines its whole labeled topograph. Every primitive proper class occurs among these finitely many triples.`,
        tex:T`\Delta=t^2-4AB,\qquad B=\frac{|\Delta|+t^2}{4A}`,
        detail:{title:'When do the two signs count separately?',paragraphs:[
          T`At a simple well the three face values in increasing order are $A,B,A+B-|t|$. When $0<|t|<A<B$, they are all distinct. The signs of $t$ give opposite cyclic orders, hence two proper classes. When $A=B$ or $|t|=A$, two faces tie and the two orders agree up to rotation. Keep $t\ge0$ on these boundaries. At a double well $t=0$ gives a single choice.`,
        ]}},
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
