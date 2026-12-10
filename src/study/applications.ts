import { abs, apply, discriminant, isSquare, mul, type Form, type Mat, type Vec } from '../math/core'
import { descend, laxVector } from '../math/topology'
import { equivalence, isotropicVectors, reduceForm, riverPeriod, splitRiver } from '../math/reduction'
import { basisAtFace } from '../topograph/radial-layout'
import { column, matrix } from '../notation'
import { slopePolynomialTeX } from '../explorer-state'
import { markAt } from './common'
import { indefiniteCriterion, reducibilityCriterion, semidefiniteCriterion } from './discriminant-cases'
import { T, squares, pell, face, edge, vertex, river, type Lesson } from './lesson'

const lakeBasis: Mat = [1n,-1n,0n,1n]
const verticalShore = {
  select:face([0n,1n]),
  marks:[-1n,0n,1n,2n].map(n=>edge([1n,0n,n,1n])),
}
const basisFor29: Mat = [3n,1n,2n,1n]

function lakeDirectionRow(v: Vec) {
  const [x,y] = v
  if (y === 0n) return T`y=0 &\longleftrightarrow ${column(v)}`
  const numerator = y < 0n ? -x : x
  const slope = abs(y) === 1n ? String(numerator) : T`\frac{${numerator}}{${abs(y)}}`
  return T`z=${slope} &\longleftrightarrow ${column(v)}`
}

export const applications: Lesson[] = [
  semidefiniteCriterion,
  reducibilityCriterion,
  {slug:'lakes',title:'Lakes and the zero form',form:[1n,0n,-1n],accepts:()=>true,
    bigIdea:[
      T`A <dfn>lake</dfn> is a face of value zero. For $y\ne0$, divide $ax^2+bxy+cy^2=0$ by $y^2$ and set $z=x/y$. This gives $az^2+bz+c=0$. Each rational root $z=p/q$ in lowest terms gives one lake, the face $\pm\binom{p}{q}$. The direction $y=0$ gives a lake exactly when $a=0$, as in <a href="#/proofs/lakes?f=0,1,0">$f(x,y)=xy$</a>.`,
    ],
    result:{
      title:'Theorem (the lake criterion)',
      statement:T`For a nonzero integral form, there are two lakes exactly when $D=b^2-4ac$ is a positive square, one lake exactly when $D=0$, and no lakes otherwise. For the zero form every face is a lake.`,
    },
    frames(f) {
      if (f.every(c=>c===0n)) return [
        {title:'Every face is a lake',text:T`The equation $f(x,y)=0$ holds for every vector. Every rational slope gives a lake, and so does the direction $y=0$.`,tex:T`f(x,y)=0\qquad\text{for all }(x,y)\in\mathbb Z^2`,select:face([1n,0n])},
      ]
      const [a,b] = f
      const d = discriminant(f)
      const lakes = isotropicVectors(f)
      const marks = lakes.map(face)
      const directions = lakes.length
        ? T`\begin{aligned}${lakes.map(lakeDirectionRow).join(T`\\`)}\end{aligned}`
        : T`\#\{\text{lakes}\}=0`
      if (a === 0n) return [
        {title:'Check the direction with y = 0',text:T`Here $a=0$, so $f(x,y)=y(bx+cy)$. The factor $y$ gives the marked lake $\pm\binom10$. Dividing by $y^2$ only finds directions with $y\ne0$, so we count this lake first.`,
          tex:T`f(1,0)=0,\qquad D=b^2=${d}`,marks:[face([1n,0n])]},
        {title:'Check the finite slopes',text:b===0n
          ? T`Here $b=0$ as well, so the form is $cy^2$ with $c\ne0$. The line $y=0$ occurs twice and gives just one lake.`
          : T`For $y\ne0$, dividing by $y^2$ gives $${slopePolynomialTeX(f)}=0$. Its one root $z=-c/b$ gives the second lake.`,
          tex:directions,marks},
      ]
      return [
        {title:'Divide by the square of y',text:T`Here $a\ne0$, so $f(1,0)=a$ rules out a lake on the line $y=0$. Every lake therefore has a finite slope $z=x/y$.`,
          tex:T`\frac{f(x,y)}{y^2}=${slopePolynomialTeX(f)}=0`,marks},
        {title:'Read the rational roots as lakes',
          text:T`The quadratic formula gives $z=(-b\pm\sqrt D)/(2a)$. A positive square $D$ gives two distinct rational roots. When $D=0$, there is one double root. Every other discriminant gives no rational root. Here $D=${d}$.`,
          tex:directions,marks},
      ]
    }},
  {slug:'lake-shore',title:'Values along a lake shore',form:[0n,1n,0n],
    bigIdea:[
      T`The faces that share an edge with a lake form its <dfn>shore</dfn>. Read their values in order as you walk around the lake. How large is the step from one value to the next?`,
    ],
    result:{
      title:'Proposition (the arithmetic progression along a shore)',
      statement:T`The values along the shore of a lake form an arithmetic progression. Its common difference is $\sqrt{D(f)}$ in one direction and $-\sqrt{D(f)}$ in the other. When $D(f)=0$, every face on the shore has the same value.`,
    },
    frames:()=>[
      {title:'Walk along the shore of xy',
        text:T`For $f(x,y)=xy$, the selected face $\pm\binom01$ is a lake. Follow the four marked shore edges in order of increasing $n$. Their neighboring faces $\pm\binom1n$ have values $-1,0,1,2$. The discriminant is $1$, so each step adds $\sqrt{1}=1$. The face for $n=0$ is also a lake.`,
        tex:T`f(1,n)=n,\qquad \ldots,-1,0,1,2,\ldots`,...verticalShore},
      {title:'Walk the same shore with discriminant 9',
        text:T`Keep the same lake and the same neighboring columns. For $f(x,y)=x^2+3xy$, the face at $n=0$ has value $1$. Each step forward adds $\sqrt{9}=3$ and each step back subtracts $3$.`,
        tex:T`f(1,n)=1+3n,\qquad \ldots,-2,1,4,7,\ldots`,form:[1n,3n,0n],...verticalShore},
      {title:'See a constant shore',
        text:T`For $f(x,y)=2x^2$, each shore column still has first coordinate $1$. The shore values are all $2$, just as $D(f)=0$ predicts.`,
        tex:T`f(1,n)=2,\qquad \ldots,2,2,2,2,\ldots`,form:[2n,0n,0n],...verticalShore},
    ],
    proof:()=>[
      {title:'Find the common difference',
        text:T`Let $\pm v$ be the lake and $\pm w$ a shore face of value $B$. The <a href="#/proofs/face-rule">neighbors in boundary order</a> are $\pm(w+nv)$ for $n\in\mathbb Z$. Write $t=f(w+v)-B$ for the signed label of their starting edge. Since $f(v)=0$, the quadratic term vanishes and every step adds $t$.`,
        tex:T`f(w+nv)=B+nt+n^2f(v)=B+nt`,form:[1n,3n,0n],...verticalShore},
      {title:'Read the common difference from the discriminant',
        text:T`The marked edge has the lake on one side, so $A=f(v)=0$. Its other side has value $B=f(w)$. In the <a href="#/proofs/edge-discriminant">edge formula for the discriminant</a>, the product term vanishes. Thus $|t|=\sqrt{D(f)}$. Choose the direction with nonnegative step to read the progression below.`,
        tex:T`\begin{gathered}D(f)=t^2-4AB=t^2\\ \ldots,\ B-\sqrt{D(f)},\ B,\ B+\sqrt{D(f)},\ \ldots\end{gathered}`,
        form:[1n,3n,0n],labelBasis:[0n,1n,1n,0n],select:edge(),marks:[face([0n,1n]),face([1n,0n]),face([1n,1n])]},
    ]},
  {slug:'semidefinite',title:'The semidefinite normal form at a lake',form:[2n,4n,2n],
    bigIdea:[
      T`Use the direction of the single lake as a coordinate axis. The value on its shore then determines every integer represented by the form.`,
    ],
    result:{
      title:'Proposition (semidefinite normal form)',
      statement:T`Every nonzero positive semidefinite integral form of discriminant zero is properly equivalent to $kx^2$, where $k>0$ is the greatest common divisor of its coefficients. Its represented values are exactly $km^2$ for $m\in\mathbb Z$.`,
    },
    frames:()=>[
      {title:'Find the repeated zero line',text:'Here the form is twice the square of x + y. Its one primitive zero direction up to sign labels the lake. The nearby face of value 2 gives a point off the line.',tex:T`2x^2+4xy+2y^2=2(x+y)^2,\quad v=\pm\binom{1}{-1}`,select:face([1n,-1n])},
      {title:'Use the lake as a coordinate axis',text:'Complete the primitive zero vector to a basis as the second column. The transformed form has c = 0. Its discriminant is zero, forcing b = 0 as well. Positivity away from the null line gives k > 0.',tex:T`M=\begin{pmatrix}1&-1\\0&1\end{pmatrix},\quad [2,4,2]\circ M=[2,0,0]`,focus:lakeBasis,select:edge(lakeBasis),marks:[face([1n,-1n])],compareInBasis:lakeBasis},
      {title:'Read the values and the class',text:T`A change of basis maps $\mathbb Z^2$ bijectively to itself, so $kx^2$ represents precisely $k$ times the integer squares. Every neighbor of its lake has value k. Its content is k, distinguishing the classes. Negating the form gives the negative semidefinite case.`,tex:T`f\sim kx^2,\qquad f(\mathbb Z^2)=\{km^2:m\in\mathbb Z\}`,focus:lakeBasis,select:face([1n,-1n]),compareInBasis:lakeBasis},
    ]},
  indefiniteCriterion,
  {slug:'rivers',title:'Indefinite forms and periodic rivers',form:pell,accepts:river,
    bigIdea:[
      T`Suppose $D(f)>0$ is nonsquare. Positive and negative faces meet along a <dfn>river</dfn>. Follow their boundary through a vertex and watch the values on the banks as the vectors change.`,
    ],
    result:{
      title:'Theorem (periodicity of the river)',
      statement:T`For an integral binary quadratic form of positive nonsquare discriminant, the edges separating positive and negative faces form one infinite path in both directions. The face values along its banks and the sequence of left and right turns repeat with a common period.`,
    },
    frames(f) {
      const {edges}=riverPeriod(f), e=edges[0], next=edges[1%edges.length]
      return [
        {title:'Find opposite signs',text:'At a vertex with mixed signs, exactly two edges separate positive from negative faces. They join to make a path.',tex:T`D(f)=${discriminant(f)},\qquad A=${e.form[0]}>0>B=${e.form[2]}`,labelBasis:e.matrix,focus:e.matrix,select:edge(e.matrix)},
        {title:'Follow the boundary',text:'The next mixed-sign edge continues the river. The branch leaving the two same-sign faces climbs in absolute value, so it cannot contain another river. This makes the boundary a single path extending in both directions.',tex:T`D(f)=t^2-4AB,\qquad |t|<\sqrt{D(f)}`,labelBasis:next.matrix,focus:next.matrix,select:edge(next.matrix)},
        {title:'Return to the same labels',text:'With the positive column first and an oriented basis, a river edge has finitely many possible coefficient triples. Walking is reversible and deterministic, so the first repeated triple closes a period. Equivalent forms give the same oriented cycle up to its starting point. This lets us count proper classes by cycles.',tex:T`0<-AB\le D(f)/4,\qquad \text{period length}=${edges.length}`,labelBasis:e.matrix,focus:e.matrix,marks:edges.slice(0,12).map(e=>edge(e.matrix))},
      ]
    }},
  {slug:'river-bounds',title:'Discriminant bounds at a river bend',form:[1n,1n,-1n],labelHomeEdge:true,
    bigIdea:[
      T`Follow the turns of the river until a left turn gives way to a right turn, or vice versa. At the edge between them, both the side faces and the end faces have opposite signs in pairs. Use the signs of all four labels to bound the smallest of their magnitudes.`,
    ],
    result:{
      title:'Theorem (bound at a river bend)',
      statement:T`Let $f$ be an integral binary quadratic form with positive nonsquare discriminant $D(f)$. At any bend in its river, at least one of the four adjacent faces represents an integer $m$ with $0<|m|\le\sqrt{D(f)/5}$. The bound is sharp for $x^2+xy-y^2$.`,
    },
    frames:()=>[
      {title:'Bound the labels along a river',text:'Now switch to a form of positive nonsquare discriminant. Across a river edge the side values $A$ and $B$ have opposite signs. In the identity below both terms on the right are nonnegative, and the product term is positive. Only finitely many integer triples can occur along the river.',tex:T`D(f)=t^2+4|AB|,\quad 1\le |AB|\le D(f)/4`,form:[1n,1n,-1n],select:edge(),marks:[face([1n,0n]),face([0n,1n])]},
      {title:'Find a bend where the turn changes',text:'Look for a river edge whose two end faces have opposite signs as well. Such an edge must occur. If the river always turned around the same bank face v, its neighbors w + nv would eventually have the sign of f(v), ending the river. Here $A=1$, $B=-1$, $C=-1$, and $D=1$.',tex:T`\begin{gathered}C=A+B-t,\quad D=A+B+t\\D(f)=(A-B)^2-CD\end{gathered}`,form:[1n,1n,-1n],select:edge(),marks:[face([1n,1n]),face([1n,-1n])]},
      {title:'Bound a represented value at the bend',text:'Let m be the smallest absolute value of these four faces. The opposite signs on the sides give $|A-B|\\ge 2m$. The opposite signs at the ends give $-CD\\ge m^2$. At least one of the four faces therefore represents a nonzero integer of magnitude at most $\\sqrt{D(f)/5}$. This example attains equality.',tex:T`D(f)\ge (2m)^2+m^2=5m^2,\quad D(f)=5,\quad m=1`,form:[1n,1n,-1n],select:edge(),marks:[face([1n,0n]),face([0n,1n]),face([1n,1n]),face([1n,-1n])]},
    ]},
  {slug:'pell',title:'Pell’s equation from a river period',form:pell,accepts:river,
    bigIdea:[
      T`After one period the same coefficients appear at an oriented river edge, with a new pair of basis vectors. Read the two bases to find the matrix that shifts the river. Such a symmetry of the form is an <dfn>automorphism</dfn>.`,
      T`For $x^2-2y^2$, start on the horizontal face of value 1. Where does the shift send that face, and what do its new coordinates tell us about Pell’s equation?`,
    ],
    result:{
      title:'Theorem (the period shift)',
      statement:T`For an integral form $f$ of positive nonsquare discriminant, translation by a full river period gives an infinite-order matrix $M\in\mathrm{SL}_2(\mathbb Z)$ with $f(Mv)=f(v)$ for every $v$. For $f=x^2-dy^2$ with $d$ a positive nonsquare integer, its powers send the first coordinate vector to infinitely many solutions of $x^2-dy^2=1$.`,
    },
    frames(f) {
      const r=riverPeriod(f), e=r.edges[0], m=r.automorph
      return [
        {title:'Record the first edge',text:'Keep the positive face first, with the columns in determinant-one order. Read one complete cycle of left and right turns.',tex:T`[A,t,B]=[${e.form.join(',')}],\quad \ell=${r.edges.length}`,labelBasis:e.matrix,focus:e.matrix,select:edge(e.matrix)},
        {title:'Translate by its period',text:'The product of the basis changes fixes the form. For a primitive form of discriminant $D(f)$ its trace and an integer $u$ satisfy the norm-one equation. Scaling a form keeps its translation group, so use the primitive part to recover the shortest shift.',tex:T`M=${matrix(m)},\quad \det M=1,\quad (\operatorname{tr} M)^2-D(f)u^2=4`,focus:mul(m,e.matrix),select:vertex(mul(m,e.matrix))},
        {title:'Read off a Pell solution',text:'For x² − 2y², translation by one period sends the horizontal coordinate face to another face of value one. Its first column gives a nontrivial integer solution. Powers of the same matrix give further ones.',tex:T`\begin{pmatrix}3&4\\2&3\end{pmatrix}\binom10=\binom32,\qquad 3^2-2\cdot2^2=1`,form:pell,focus:[3n,4n,2n,3n],select:face([3n,2n])},
      ]
    }},
  {slug:'reducible',title:'Reducible forms and the river between two lakes',form:[1n,3n,0n],accepts:f=>discriminant(f)>0n && isSquare(discriminant(f)),
    bigIdea:[
      T`For a positive square discriminant, the <a href="#/proofs/reducibility">two rational factors</a> give two zero directions. Choose one as the second basis vector. In these coordinates the form is $x(ax+ny)$ with $n=\sqrt D$. Shearing the first column lets us choose $0\le a<n$. The primitive classes have $\gcd(a,n)=1$.`,
    ],
    result:{
      title:'Theorem (two lakes and a finite river)',
      statement:T`If an integral form has positive square discriminant, its topograph has exactly two lakes. The river joining them has finitely many edges, with length zero exactly when the lakes share an edge.`,
    },
    frames(f) {
      const {lakes,edges}=splitRiver(f)
      const start=basisAtFace(lakes[0]), end=basisAtFace(lakes[1])
      return [
        {title:'Locate the first lake',text:'Each rational linear factor vanishes on one primitive direction up to sign. The highlighted face is the lake for the first direction.',tex:T`v_1=${column(lakes[0])},\quad f(v_1)=0`,focus:start,select:face(lakes[0])},
        {title:edges.length?'Follow the finite river':'Find the common edge',text:edges.length?'The starting lake is the difference of the two columns at the first mixed-sign edge. Move toward their sum. Each move takes a mediant between the banks. The second null direction has rational slope, so the Euclidean algorithm reaches it in finitely many steps.':'Both coordinate factors already vanish on adjacent faces. Their lakes share an edge, with no intervening mixed-sign edges.',tex:T`D=${discriminant(f)},\qquad\text{mixed-sign edges}=${edges.length}`,focus:edges[0]?.matrix??reduceForm(f).matrix,select:edge(edges[0]?.matrix??reduceForm(f).matrix)},
        {title:'Reach the other shore',text:'The other factor now vanishes. Along this shore, adding the null column changes neighboring values by a constant. The list of mixed-sign edges between the two shores is finite.',tex:T`v_2=${column(lakes[1])},\quad f(v_2)=0`,focus:end,select:face(lakes[1])},
      ]
    }},
  {slug:'two-squares',title:'Why primes 1 mod 4 are sums of two squares',form:squares,
    bigIdea:[
      T`The first ingredient is a <dfn>square root</dfn> of $-1$ modulo $p$, an integer $r$ for which $p$ divides $r^2+1$. Such a root lets us build a form of discriminant $-4$ with $p$ on one face.`,
      T`The second ingredient is that discriminant $-4$ has just one class of primitive positive definite forms, represented by $x^2+y^2$. Follow the same face through the change of basis. Its label is still $p$, and its new coordinates give the two squares.`,
    ],
    result:{
      title:'Fermat’s two-square theorem for primes',
      statement:T`For every prime $p\equiv1\pmod 4$, there are integers $x,y$ such that $p=x^2+y^2$.`,
    },
    frames(_f,pick) {
      const p=BigInt(pick)
      let r=1n
      while((r*r+1n)%p!==0n)r++
      const g:Form=[p,2n*r,(r*r+1n)/p], eq=equivalence(squares,g)
      if(!eq.matrix)throw new Error('Expected a discriminant −4 witness.')
      const v=apply(eq.matrix,[1n,0n])
      return [
        {title:'Take a square root of −1',text:'For an odd prime p ≡ 1 mod 4, Wilson’s theorem pairs each nonzero residue with its inverse and leaves product −1. Pairing the lower half of the residues with their negatives also gives the square of the half-factorial, since (p−1)/2 is even. Thus a square root exists.',tex:T`\left(\left(\tfrac{p-1}{2}\right)!\right)^2\equiv-1\pmod p,\qquad ${r}^2\equiv-1\pmod{${p}}`,form:g,select:face([1n,0n])},
        {title:'Build a form with first coefficient p',text:'Choose such a root r. The last coefficient below is integral. The discriminant is −4, the leading coefficient is positive, and p cannot divide 2r, so the form is primitive. The horizontal coordinate face represents p.',tex:T`g=\left[p,2r,\frac{r^2+1}{p}\right]=[${g.join(',')}],\qquad D=-4`,form:g,select:face([1n,0n])},
        {title:'Use the unique well class',text:'Reduction gives 3a² ≤ 4, hence a = 1. The even middle coefficient satisfies |b| ≤ 1, forcing b = 0 and c = 1. Therefore g is properly equivalent to the sum of two squares. The first column of the displayed matrix supplies the two integers.',tex:T`g=(x^2+y^2)\circ M,\quad M=${matrix(eq.matrix)},\quad ${p}=${abs(v[0])}^2+${abs(v[1])}^2`,form:squares,focus:eq.matrix,select:face(laxVector(v)),compareInBasis:eq.matrix},
      ]
    }},
  {slug:'sums-of-squares',title:'Which integers are sums of two squares?',form:squares,
    bigIdea:[
      T`A prime dividing $x^2+y^2$ can put a restriction on both coordinates. Factor the target integer to find these restrictions, then multiply representations of its prime powers. Zero is represented at the origin, and every sum of two squares is nonnegative.`,
    ],
    result:{
      title:'Theorem (sums of two squares)',
      statement:T`A positive integer is a sum of two integer squares if and only if every prime congruent to $3\pmod 4$ occurs to an even exponent in its factorization.`,
    },
    frames:()=>[
      {title:'Find the obstruction',text:'If a prime q congruent to 3 modulo 4 divides x² + y² and y is invertible modulo q, then (x/y)² is −1 modulo q. Fermat’s little theorem rules this out, since (q−1)/2 is odd. Thus q divides y and then x as well. Divide both coordinates by q and repeat to remove factors in pairs.',tex:T`z^2\equiv-1\pmod q\ \Longrightarrow\ z^{q-1}\equiv(-1)^{(q-1)/2}=-1\pmod q`,select:face([1n,0n])},
      {title:'Multiply representations',text:'Each prime 1 modulo 4 is a sum of two squares by the preceding proof. The prime 2 is 1² + 1², and any even power of a prime is a square plus zero squared. This identity puts the factors together.',tex:T`(a^2+b^2)(c^2+d^2)=(ac-bd)^2+(ad+bc)^2`,select:face([1n,1n])},
      {title:'Build 65 from two primes',text:'Use the representations 5 = 1² + 2² and 13 = 2² + 3² in the identity. The resulting column has entries −4 and 7. Its face carries their squared sum.',tex:T`65=5\cdot13=(2-6)^2+(3+4)^2=16+49`,focus:basisAtFace([4n,-7n]),select:face([4n,-7n])},
    ]},
  {slug:'prime-forms',title:'Primes of the form x² + ny²',form:[1n,0n,5n],
    bigIdea:[
      T`Try $n=5$. The primes 3 and 29 both pass the square-root test. Following the forms to their wells explains why only 29 is represented by $x^2+5y^2$. <a href="#/primes?n=5&amp;p=29">Compare their classes in the Primes of the form x² + ny² tool.</a>`,
      T`For a prime dividing $2n$, one can check $p-ny^2$ for a square directly, with $0\le y\le\sqrt{p/n}$.`,
    ],
    result:{
      title:'Theorem (the principal class criterion)',
      statement:T`Let $n$ be a positive integer and $p$ a prime with $p\nmid 2n$. Then $p=x^2+ny^2$ for some integers $x,y$ if and only if there is an integer $r$ with $r^2\equiv -n\pmod p$ for which $[p,2r,(r^2+n)/p]$ is properly equivalent to $[1,0,n]$.`,
    },
    frames:()=>[
      {title:'Build a form from a root',text:'The congruence makes the last coefficient integral. The coordinate face of the constructed form represents p. If this form is properly equivalent to the desired one, the first column of the change of basis supplies the representation.',tex:T`q_r=\left[p,2r,\frac{r^2+n}{p}\right],\qquad D(q_r)=-4n`,form:[29n,26n,6n],select:face([1n,0n])},
      {title:'Why the test finds every representation',text:'A vector representing a prime is primitive. Use it as the first column of a determinant-one basis. The transformed form starts with p and has even middle coefficient 2r. Its discriminant forces r² ≡ −n modulo p. Adding multiples of the first column to the second lets r range over its residue class.',tex:T`[1,0,n]\circ M=[p,2r,c],\qquad pc=r^2+n`,form:[1n,0n,5n],select:vertex()},
      {title:'Match the right well for 29',text:'Take n = 5 and r = 13. The displayed matrix has determinant one and gives exactly the constructed form. Read its first column on the highlighted face.',tex:T`[1,0,5]\circ\begin{pmatrix}3&1\\2&1\end{pmatrix}=[29,26,6],\qquad 29=3^2+5\cdot2^2`,focus:basisFor29,select:face([3n,2n]),compareInBasis:basisFor29},
      {title:'Check the other class for 3',text:'The roots modulo 3 are ±1. The two resulting forms both reduce to the well of minimum 2, whereas x² + 5y² has minimum 1. Directly, y = 0 would require a square equal to 3, and any nonzero y contributes at least 5.',tex:T`[3,\pm2,2]\sim[2,2,3],\qquad h(-20)=2`,form:[3n,2n,2n],focus:descend([3n,2n,2n]).basis,select:markAt([3n,2n,2n],descend([3n,2n,2n]).basis)},
    ]},
]
