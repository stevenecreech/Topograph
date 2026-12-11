import { abs, apply, discriminant, isSquare, type Form, type Mat, type Vec } from '../math/core'
import { laxVector } from '../math/topology'
import { equivalence, isotropicVectors } from '../math/reduction'
import { basisAtFace } from '../topograph/radial-layout'
import { column, matrix } from '../notation'
import { slopePolynomialTeX } from '../explorer-state'
import { infiniteRiver, finiteRiverLabels } from './river-foundations'
import { periodicRiver } from './periodic-river'
import { pellFromRiver } from './pell-from-river'
import { riverAtLake, lakeToLake, reducibleClasses } from './reducible-forms'
import { indefiniteCriterion, reducibilityCriterion, semidefiniteCriterion } from './discriminant-cases'
import { T, squares, face, edge, type Lesson } from './lesson'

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
      T`For a nonzero form of discriminant zero, use the direction of its single lake as the second coordinate axis. The shore has a constant value $k$. In these coordinates the form is $kx^2$, so that one shore value determines every integer it represents.`,
    ],
    result:{
      title:'Proposition (semidefinite normal form)',
      statement:T`Every nonzero positive semidefinite integral form of discriminant zero is properly equivalent to $kx^2$, where $k>0$ is the greatest common divisor of its coefficients. Its represented values are exactly $km^2$ for $m\in\mathbb Z$.`,
    },
    frames:()=>[
      {title:'Find the repeated zero line',text:'Here the form is twice the square of x + y. Its one primitive zero direction up to sign labels the lake. The nearby face of value 2 gives a point off the line.',tex:T`2x^2+4xy+2y^2=2(x+y)^2,\quad v=\pm\binom{1}{-1}`,select:face([1n,-1n])},
      {title:'Use the lake as a coordinate axis',text:T`Complete the primitive lake column to a determinant-one basis, placing it second. The new form has $c=0$. Its discriminant is then $b^2=0$, so only the coefficient $k$ of $x^2$ remains. It is positive here. An integral change of basis and its integral inverse preserve the gcd of the coefficients, hence $k$ is the original content. For a negative semidefinite form, $k$ is the negative of its content.`,tex:T`M=\begin{pmatrix}1&-1\\0&1\end{pmatrix},\quad [2,4,2]\circ M=[2,0,0]`,focus:lakeBasis,select:edge(lakeBasis),marks:[face([1n,-1n])],compareInBasis:lakeBasis},
      {title:'Read the values and the class',text:T`A change of basis maps $\mathbb Z^2$ bijectively to itself, so $kx^2$ represents precisely $k$ times the integer squares. Every neighbor of its lake has value k. Its content is k, distinguishing the classes. Negating the form gives the negative semidefinite case.`,tex:T`f\sim kx^2,\qquad f(\mathbb Z^2)=\{km^2:m\in\mathbb Z\}`,focus:lakeBasis,select:face([1n,-1n]),compareInBasis:lakeBasis},
    ]},
  indefiniteCriterion,
  infiniteRiver,
  finiteRiverLabels,
  {slug:'river-bounds',title:'Discriminant bounds at a river bend',form:[1n,1n,-1n],labelHomeEdge:true,
    bigIdea:[
      T`Follow the turns of the river until a left turn gives way to a right turn, or vice versa. At the edge between them, both the side faces and the end faces have opposite signs in pairs. Use the signs of all four labels to bound the smallest of their magnitudes.`,
    ],
    result:{
      title:'Theorem (bound at a river bend)',
      statement:T`Let $f$ be an integral binary quadratic form with positive nonsquare discriminant $D(f)$. At any bend in its river, at least one of the four adjacent faces represents an integer $m$ with $0<|m|\le\sqrt{D(f)/5}$. The bound is sharp for $x^2+xy-y^2$.`,
    },
    frames:()=>[
      {title:'Look at the two ends of a river edge',text:T`Every river edge has opposite signs on its banks. At a bend the end faces $C$ and $D$ also have opposite signs. Here the bank values are $A=1$ and $B=-1$. Use their sum and the signed edge label $t=1$ to read the two ends.`,tex:T`C=A+B-t=-1,\qquad D=A+B+t=1`,form:[1n,1n,-1n],select:edge(),marks:[face([1n,0n]),face([0n,1n])]},
      {title:'Find a bend where the turn changes',text:T`Why must a bend occur? If the river always turned around one bank face $v$, its neighbors $w+nv$ would eventually have the sign of $f(v)$. The river must turn the other way. At that bend $CD<0$, and the four labels give the discriminant identity below.`,tex:T`\begin{gathered}C=A+B-t,\quad D=A+B+t\\D(f)=(A-B)^2-CD\end{gathered}`,form:[1n,1n,-1n],select:edge(),marks:[face([1n,1n]),face([1n,-1n])]},
      {title:'Bound a represented value at the bend',text:'Let m be the smallest absolute value of these four faces. The opposite signs on the sides give $|A-B|\\ge 2m$. The opposite signs at the ends give $-CD\\ge m^2$. At least one of the four faces therefore represents a nonzero integer of magnitude at most $\\sqrt{D(f)/5}$. This example attains equality.',tex:T`D(f)\ge (2m)^2+m^2=5m^2,\quad D(f)=5,\quad m=1`,form:[1n,1n,-1n],select:edge(),marks:[face([1n,0n]),face([0n,1n]),face([1n,1n]),face([1n,-1n])]},
    ]},
  periodicRiver,
  pellFromRiver,
  riverAtLake,
  lakeToLake,
  reducibleClasses,
  {slug:'two-squares',title:'Why primes 1 mod 4 are sums of two squares',form:squares,
    bigIdea:[
      T`The first ingredient is a <dfn>square root</dfn> of $-1$ modulo $p$, an integer $r$ for which $p$ divides $r^2+1$. Such a root lets us build a form of discriminant $-4$ with $p$ on one face.`,
      T`The second ingredient is that discriminant $-4$ has just one class of primitive positive definite forms, represented by $x^2+y^2$. Follow the same face through the change of basis. Its label is still $p$, and its new coordinates give the two squares.`,
    ],
    result:{
      title:'Fermat’s two-square theorem for primes',
      statement:T`An odd prime $p$ is a sum of two integer squares exactly when $p\equiv1\pmod4$. The even prime is $2=1^2+1^2$.`,
    },
    frames(_f,pick) {
      const p=BigInt(pick)
      let r=1n
      while((r*r+1n)%p!==0n)r++
      const g:Form=[p,2n*r,(r*r+1n)/p], eq=equivalence(squares,g)
      if(!eq.matrix)throw new Error('Expected a discriminant −4 witness.')
      const v=apply(eq.matrix,[1n,0n])
      return [
        {title:'Take a square root of −1',text:T`Squares are $0$ or $1$ modulo $4$, so an odd sum of two squares must be $1$ modulo $4$. Conversely, suppose $p\equiv1\pmod4$. Wilson’s theorem gives $(p-1)!\equiv-1\pmod p$. Pair each $j$ in the lower half of the residues with $p-j$. Each pair contributes $-j^2$, and there are an even number of pairs. This gives the square root below.`,tex:T`\left(\left(\tfrac{p-1}{2}\right)!\right)^2\equiv-1\pmod p,\qquad ${r}^2\equiv-1\pmod{${p}}`,form:g,select:face([1n,0n])},
        {title:'Build a form with first coefficient p',text:'Choose such a root r. The last coefficient below is integral. The discriminant is −4, the leading coefficient is positive, and p cannot divide 2r, so the form is primitive. The horizontal coordinate face represents p.',tex:T`g=\left[p,2r,\frac{r^2+1}{p}\right]=[${g.join(',')}],\qquad D=-4`,form:g,select:face([1n,0n])},
        {title:'Use the unique well class',text:T`For a reduced form $[a,b,c]$ of discriminant $-4$, the <a href="#/proofs/discriminant">well bound</a> gives $3a^2\le4$, hence $a=1$. The even integer $b$ satisfies $|b|\le1$, forcing $b=0$ and $c=1$. Thus our constructed form $g$ is properly equivalent to $x^2+y^2$. The first column of $M$ gives the two integers whose squares sum to $p$.`,tex:T`g=(x^2+y^2)\circ M,\quad M=${matrix(eq.matrix)},\quad ${p}=${abs(v[0])}^2+${abs(v[1])}^2`,form:squares,focus:eq.matrix,select:face(laxVector(v)),compareInBasis:eq.matrix},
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
      T`In the <a href="#/proofs/two-squares">sum-of-two-squares proof</a>, a square root of $-1$ modulo $p$ gave us a form representing $p$. Class number one told us which class it belonged to. Replace $-1$ by $-n$ and the same construction gives a form of discriminant $-4n$. If the <a href="#/proofs/class-number">class number</a> $h(-4n)$ is one, this form is properly equivalent to $x^2+ny^2$, so $p$ is represented by $x^2+ny^2$.`,
      T`With several proper classes, which well do we reach? For primes $p\nmid 2n$ that pass the square-root test, local congruences identify a <dfn>genus</dfn>. Classes in the same genus represent the same invertible residues modulo $4n$. If the genus contains one class, the congruences decide the answer. If it contains several, reducing the constructed form to its well identifies its class.`,
    ],
    result:{
      title:'Theorem (the principal class criterion)',
      statement:T`Let $n>0$ be an integer and $p$ a prime with $p\nmid 2n$. Each solution $r$ of $r^2\equiv -n\pmod p$ gives a form $q_r=[p,2r,(r^2+n)/p]$ representing $p$. We have $p=x^2+ny^2$ precisely when some $q_r$ is properly equivalent to $[1,0,n]$. In particular, if $h(-4n)=1$, the existence of a root is necessary and sufficient.`,
    },
    frames:()=>[
      {title:'Class number one gives the representation',form:[1n,0n,2n],
        text:T`Take $n=2$ and $p=3$. Since $1^2\equiv-2\pmod 3$, we obtain $q_1=[3,2,1]$. There is only one reduced form of discriminant $-8$, namely $[1,0,2]$. Follow the highlighted face of value $3$ from the home face of $q_1$ on the right to its coordinates on the left.`,
        tex:T`h(-8)=1,\qquad 3=1^2+2(-1)^2`,select:face([1n,-1n]),compareInBasis:[1n,1n,-1n,0n]},
      {title:'The same prime reaches another class',form:[2n,2n,3n],
        text:T`Keep $p=3$ and change to $n=5$. Again there is a root, since $(-1)^2\equiv-5\pmod 3$. This time there are two reduced forms of discriminant $-20$. The constructed form $q_{-1}=[3,-2,2]$ is properly equivalent to $[2,2,3]$. Its highlighted face gives $3$ at $\binom01$. The principal form $x^2+5y^2$ has odd values only in residue $1\pmod4$, which rules out $3$.`,
        tex:T`[3,-2,2]\sim[2,2,3],\qquad h(-20)=2`,select:face([0n,1n]),compareInBasis:[0n,-1n,1n,0n]},
      {title:'Use a congruence to choose between the two wells',
        text:T`For $n=5$, the odd values of $x^2+5y^2$ are $1\pmod4$. Those of $2x^2+2xy+3y^2$ are $3\pmod4$, since an odd value forces $y$ odd and $2x(x+y)$ divisible by $4$. Once a root exists, these residues decide the class. For $p=29$ the root $r=13$ gives the principal well. <a href="#/primes?n=5&amp;p=29">Follow the walk for $29$.</a>`,
        tex:T`[1,0,5]\circ${matrix(basisFor29)}=[29,26,6],\qquad 29=3^2+5\cdot2^2`,select:face([3n,2n]),compareInBasis:basisFor29},
      {title:'When the congruences leave several classes',form:[1n,0n,23n],
        text:T`For $n=23$, all three proper classes $[1,0,23]$, $[3,-2,8]$, and $[3,2,8]$ belong to one genus. The primes $101$ and $193$ both lie in residue $9\pmod{92}$. On the left, $101$ appears on the principal form. On the right, the root $r=39$ puts $193$ on the home face of $q_{39}$. Reducing that form gives $[3,-2,8]$, where the same face has column $\binom15$. The other root gives $[3,2,8]$. <a href="#/primes?n=23&amp;p=193">Follow both reductions for $193$.</a>`,
        tex:T`\begin{aligned}101&=3^2+23\cdot2^2\\193&=3\cdot1^2-2\cdot1\cdot5+8\cdot5^2\end{aligned}`,select:face([3n,2n]),compareWith:{form:[193n,78n,8n],select:face([1n,0n]),marks:[]},
        detail:{title:'Could the principal form also represent 193?',paragraphs:[
          T`If $193=x^2+23y^2$, then $|y|\le2$. The possible values of $x^2$ are $193$, $170$, and $101$. None is a square.`,
        ]}},
    ],
    proof:()=>[
      {title:'Build a form with a face of value p',form:[29n,26n,6n],
        text:T`A root $r$ makes the last coefficient of $q_r$ integral. Its discriminant is $-4n$ and its leading coefficient is positive, so it is positive definite. Since $p\nmid 2n$ and $r^2\equiv-n\pmod p$, the coefficients $p$ and $2r$ are coprime. Thus $q_r$ belongs to a primitive proper class, and its home face at $\binom10$ has value $p$. The diagram uses $n=5$, $p=29$, and $r=13$.`,
        tex:T`q_r=\left[p,2r,\frac{r^2+n}{p}\right],\qquad D(q_r)=-4n`,select:face([1n,0n])},
      {title:'Recover the class from a representation',
        text:T`Suppose $p=x^2+ny^2$. The column $\binom{x}{y}$ is primitive because its value is prime. Complete it to a determinant-one matrix $M$. In that basis the principal form starts with $p$ and has an even middle coefficient $2r$. Its discriminant gives $pc=r^2+n$, so this is exactly a form built from a root. Conversely, any such change of basis gives a representation from the first column of $M$. When there is only one class, every root gives such a change of basis.`,
        tex:T`[1,0,n]\circ M=[p,2r,c],\qquad (2r)^2-4pc=-4n`,select:face([3n,2n]),compareInBasis:basisFor29,
        detail:{title:'Primes dividing 2n',paragraphs:[
          T`For $p\mid 2n$, test $0\le y\le\sqrt{p/n}$ directly. The principal form represents $p$ exactly when one of the integers $p-ny^2$ is a square.`,
        ]}},
    ]},
]
