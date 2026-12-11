import { abs, discriminant, evaluate, ID, inverse, mul, transform, type Form, type Mat, type Vec } from '../math/core'
import { crossEdge, faceAddress, faces, walkToFace } from '../math/topology'
import { column, matrix } from '../notation'
import { pathMarks } from './common'
import { edgeValues } from '../topograph/edge-notation'
import { arithmeticProgression, edgeRuleFigure } from './arithmetic-progression'
import { connectivity } from './connectivity'
import { sameValues } from './same-values'
import { T, squares, hex, face, edge, vertex, type Lesson } from './lesson'

const diagonalBasis: Mat = [1n,1n,0n,1n]
const equivalenceBasis: Mat = [1n,2n,0n,1n]
const reflection: Mat = [1n,0n,0n,-1n]

export const foundations: Lesson[] = [
  {slug:'preface',title:'Preface',form:squares,
    bigIdea:[
      T`Is 5 a sum of two squares? Yes. For $f(x,y)=x^2+y^2$, the column $\binom21$ gives $2^2+1^2=5$. Now take any integer $n$. Is there a way to see whether $x^2+y^2=n$ has an integer solution? We shall draw Conway’s <dfn>topograph</dfn>. One of its faces carries the 5 we just found.`,
      T`The columns with two integer entries form the <dfn>integer lattice</dfn> $\mathbb Z^2$. Changing its basis preserves every value a form represents. The converse needs care. Two forms can represent the same integers and arrange those values differently. They are <dfn>equivalent</dfn> exactly when their labeled topographs match face for face, allowing the whole picture to be reflected. <a href="#/proofs/same-values">See two inequivalent forms with the same values.</a>`,
    ],
    definitions:[
      {title:'Forms and their values', entries:[
        ['Integral binary quadratic form', T`A polynomial $f(x,y)=ax^2+bxy+cy^2$ with integer coefficients, written $[a,b,c]$. Its <em>content</em> is $\gcd(a,b,c)$. A form of content one is primitive.`],
        ['Represented integer', T`An integer $n$ is represented by $f$ if $f(x,y)=n$ for some integers $x,y$. The column $\binom xy$ is a representation of $n$.`],
        ['Discriminant', T`The integer $D=b^2-4ac$ stays the same under an integer change of basis. Since $D\equiv b^2\pmod 4$, it is always 0 or 1 modulo 4. Its sign and whether it is a square determine the kind of landscape below.`],
        ['Equivalent forms', T`Two forms $f$ and $g$ are equivalent if they describe the same quadratic form in different bases of $\mathbb Z^2$. If $M$ holds the new basis vectors as columns in the old coordinates, then $g(v)=f(Mv)$ for every column $v$. Such matrices form $\mathrm{GL}_2(\mathbb Z)$ and have determinant $\pm1$. A change with determinant $+1$ gives <em>proper equivalence</em>.`],
      ]},
      {title:'Vectors and bases', entries:[
        ['Integer lattice', T`Throughout this reading, <em>the lattice</em> means $\mathbb Z^2$. Its points are all the columns $\binom xy$ with $x,y\in\mathbb Z$. We use the same column for the vector from the origin to that point.`],
        ['Lax vector', T`We observe that $f(-v)=f(v)$. A <em>lax vector</em> is the pair $\pm v=\{v,-v\}$. Both signs belong to the whole column.`],
        ['Primitive vector', T`An integer column $v=\binom xy$ is <em>primitive</em> if $\gcd(x,y)=1$. Every nonzero integer column is a positive integer multiple of a primitive one. Since $f(cv)=c^2f(v)$, the primitive values determine all the others. Each topograph face records one lax primitive vector.`],
        ['Basis and lax basis', T`Two vectors $u,v\in\mathbb Z^2$ form a <em>basis</em> if every integer column has a unique expression $mu+nv$ with $m,n\in\mathbb Z$. Equivalently, $\det(u,v)=\pm1$. Forgetting the signs gives a <em>lax basis</em> $\{\pm u,\pm v\}$, the pair of faces along an edge.`],
        ['Superbase and lax superbase', T`Take a basis $u,v$ and set $w=-u-v$. The triple $u,v,w$ is a <em>superbase</em>. It satisfies $u+v+w=0$, and any two of its vectors form a basis of $\mathbb Z^2$. Three lax vectors form a <em>lax superbase</em> exactly when each pair is a lax basis. Their signs can then be chosen to sum to zero. Their three faces meet at a vertex.`],
      ]},
      {title:'Reading an edge', entries:[
        ['Face values and signed label', T`Choose signed representatives $u,v$ for the two side faces. Their values are $A=f(u)$ and $B=f(v)$. The end values are $C=f(u-v)$ and $D=f(u+v)$. Read from $C$ to $D$ to get the signed step $t=D-A-B$. We write $D(f)$ for the discriminant when these face labels appear. <a href="#/proofs/edge-rule">See the four faces.</a>`],
      ]},
      {title:'Landscapes by discriminant', entries:[
        ['Definite forms and wells', T`A form is positive definite if $f(v)>0$ for every nonzero real vector $v$, and negative definite if $f(v)<0$ for every such vector. By the <a href="#/proofs/definiteness?mode=proof">discriminant criterion</a>, these are exactly the forms with $D<0$, and the sign of $a=f(1,0)$ distinguishes the two. For a positive definite form, descent ends at a <a href="#/proofs/wells">well</a>, a vertex or a level edge. A face touching it carries the least value on nonzero integer vectors. For a negative definite form, the well of $-f$ gives the values closest to zero.`],
        ['Indefinite forms and rivers', T`An <a href="#/proofs/indefinite-discriminant">indefinite form</a> takes both positive and negative values, exactly when $D>0$. If $D$ is nonsquare, every face has one of these two signs. The <em>river</em> follows the edges separating them. It runs forever in both directions, with repeating labels. <a href="#/proofs/infinite-river">Follow a river.</a>`],
        ['Semidefinite forms and lakes', T`A positive <a href="#/proofs/semidefinite-discriminant">semidefinite form</a> takes only nonnegative values, and a negative semidefinite form takes only nonpositive values. When $D=0$ and the form is nonzero, its zeros lie on one line. That line gives one <em>lake</em>, a face labeled zero. For the zero form every face is a lake. <a href="#/proofs/semidefinite">Read the form at its lake.</a>`],
        ['Reducible forms and two lakes', T`When $D$ is a positive square, the form has <a href="#/proofs/reducibility">two distinct rational linear factors</a> and takes all three signs $+,-,0$ on nonzero integer vectors. Each factor vanishes on its own line, giving two lakes joined by a finite river. If the lakes share an edge, they form a weir (or double lake) and the river has length zero. <a href="#/proofs/reducible">Trace the river between two lakes.</a>`],
      ]},
    ],
    frames:()=>[
      {title:'Find 5 on a face',text:'Look at the highlighted face. Its column gives the two integers whose squares add to 5. The opposite column gives the same sum, so both share this face.',tex:T`v=\binom21,\qquad f(v)=f(-v)=2^2+1^2=5`,focus:[1n,1n,0n,1n],select:face([2n,1n])},
      {title:'Read 20 from the same face',text:'Double the column. Each square grows by a factor of four, so the face labeled 5 also tells us how to make 20. More generally, multiplying a column by an integer multiplies its value by the square of that integer. <a href="#/representations?f=1,0,1&amp;n=20">Try another integer in the representations tool.</a>',tex:T`2v=\binom42,\qquad f(4,2)=4^2+2^2=4\cdot5=20`,focus:[1n,1n,0n,1n],select:face([2n,1n])},
      {title:'Find the same 5 in a new basis',text:T`Take a horizontal step and a diagonal step as the new basis vectors. One of each reaches the same point in $\mathbb Z^2$ as before. Compare the highlighted face on both diagrams. The coordinates change from (2, 1) in f to (1, 1) in g. In g the face labeled 5 touches the central vertex. In f it touches the next vertex across the edge shared by the faces labeled 1 and 2.`,tex:T`g(x,y)=f(x+y,y)=(x+y)^2+y^2,\qquad g(1,1)=f(2,1)=5`,focus:diagonalBasis,select:face([2n,1n]),compareInBasis:diagonalBasis},
    ]},
  {slug:'matrices',title:'Quadratic forms and matrices',form:[1n,1n,1n],
    bigIdea:[
      T`Write $f=[a,b,c]$ for $ax^2+bxy+cy^2$. A symmetric matrix records its three coefficients. The two off-diagonal entries contribute together, so each gets half the coefficient of $xy$.`,
      T`A change of basis in $\mathbb Z^2$ has an integer matrix $M$. Determinant $+1$ gives proper equivalence and $-1$ reverses orientation. What happens to $D=b^2-4ac$ when we change basis?`,
    ],
    result:{
      title:'Theorem (invariance of the discriminant)',
      statement:T`If $g(v)=f(Mv)$ for an integer change of basis $M$ with $\det M=\pm1$, then $D(g)=D(f)$.`,
    },
    frames:()=>[
      {title:'Read the quadratic form from a symmetric matrix',
        text:'Multiplying out the two copies of the column gives the two square terms and two identical cross terms. Integral forms correspond exactly to symmetric matrices with integer diagonal entries and with twice each off-diagonal entry integral. The determinant of this matrix also gives the discriminant.',
        tex:T`\begin{aligned}
          v&=\binom xy,\quad A=\begin{pmatrix}a&b/2\\b/2&c\end{pmatrix}\\[3pt]
          f(v)&=v^TAv=ax^2+bxy+cy^2\\[3pt]
          -4\det A&=-4\left(ac-\tfrac{b^2}{4}\right)\\
          &=b^2-4ac=D(f).
        \end{aligned}`,marks:faces(ID).map(face)},
      {title:'Change the two coordinate axes',text:'Both diagrams center on the coordinate superbase. The shear sends the horizontal and vertical directions of g to the horizontal and diagonal directions of f. The highlighted values 1, 3, and 7 meet at the center of g and one vertex away in f.',tex:T`M=\begin{pmatrix}1&1\\0&1\end{pmatrix},\quad A_g=M^TA_fM,\quad [1,1,1]\circ M=[1,3,3]`,focus:diagonalBasis,select:vertex(diagonalBasis),marks:faces(diagonalBasis).map(face),compareInBasis:diagonalBasis},
      {title:'Prove that equivalent forms have equal discriminant',
        text:'The change-of-basis matrix and its transpose have the same determinant. An integer change of basis has determinant +1 or −1, so those two determinants multiply to 1.',
        tex:T`\begin{aligned}
          \det A_g&=\det(M^TA_fM)\\
          &=(\det M)^2\det A_f=\det A_f,\\[3pt]
          D(g)&=-4\det A_g\\
          &=-4\det A_f=D(f).
        \end{aligned}`,focus:diagonalBasis,select:vertex(diagonalBasis),compareInBasis:diagonalBasis,expandDiscriminant:true},
    ]},
  {slug:'faces',title:'Primitive vectors and lax bases',form:squares,accepts:()=>true,
    bigIdea:[
      T`A <dfn>primitive vector</dfn> is an integer column whose entries have greatest common divisor one. A <dfn>lax vector</dfn> is a column considered up to simultaneous sign. The identity $f(-v)=f(v)$ explains why opposite primitive columns share a face.`,
      T`Two lax primitive vectors make a lax basis when their signed representatives have determinant $\pm1$. Three which pairwise make bases form a lax superbase.`,
    ],
    result:{
      title:'Proposition (reduction to primitive vectors)',
      statement:T`For a nonzero integer column $w=\binom xy$, let $d=\gcd(x,y)>0$. Then $u=w/d$ is primitive and $f(w)=d^2f(u)$. Thus the face values determine the value at every point of $\mathbb Z^2$, including the origin, where $f(0)=0$.`,
    },
    frames(f) {
      const v: Vec = [2n,1n], value = evaluate(f,v)
      return [
        {title:'Remove the common factor',text:'The coordinates 6 and 3 have common factor 3. Divide by it to find the face, then multiply its label by 9 to recover the original value.',tex:T`\binom63=3\binom21,\quad f(6,3)=9f(2,1)=${9n*value}`,select:face(v)},
        {title:'Identify the two signs',text:'Both signs of the entire column lie on the same line and give the same face value. Choosing one sign for a calculation gives a signed representative.',tex:T`${column(v)},\qquad f(2,1)=f(-2,-1)=${value}`,select:face(v)},
        {title:'Make a basis',text:'The two columns of this matrix generate every integer column. Its inverse also has integer entries. The corresponding two faces therefore meet along an edge.',tex:T`M=\begin{pmatrix}2&1\\1&1\end{pmatrix},\qquad\det M=1`,focus:[2n,1n,1n,1n],select:edge([2n,1n,1n,1n])},
      ]
    }},
  {slug:'superbases',title:'The two superbases of a lax basis',form:hex,
    bigIdea:[
      T`Fix a lax basis $\{\pm u,\pm v\}$ of $\mathbb Z^2$. Which third directions make a basis with both? Look at the faces that meet the two ends of the edge.`,
    ],
    result:{
      title:'Proposition',
      statement:T`Every lax basis $\{\pm u,\pm v\}$ belongs to exactly two lax superbases. Their third vectors are $\pm(u+v)$ and $\pm(u-v)$.`,
    },
    frames:()=>[
      {title:'Test a third column',text:'Write a candidate w in the chosen basis. Taking its determinant first with u and then with v tests the two coefficients separately. Each must have magnitude one.',tex:T`w=mu+nv,\quad |\det(u,w)|=|n|=1,\quad |\det(w,v)|=|m|=1`,select:edge()},
      {title:'Identify simultaneous signs',text:'The four signed possibilities give two lax primitive vectors. Each works in the determinant tests. They are distinct because u and v are independent, so the list is exhaustive.',tex:T`\pm(u+v),\qquad \pm(u-v)`,select:edge(),marks:[face([1n,1n]),face([1n,-1n])]},
      {title:'Read the two triples',text:'At either endpoint one can sign the three columns so their sum is zero. Crossing the edge keeps the two side faces and exchanges the third face.',tex:T`u+v-(u+v)=0,\qquad u-v-(u-v)=0`,focus:crossEdge(ID,2),marks:[vertex(),vertex(crossEdge(ID,2))]},
    ]},
  {slug:'construction',title:'Building the topograph',form:hex,accepts:()=>true,
    bigIdea:[
      T`The integer lattice $\mathbb Z^2$ consists of all columns $\binom xy$ with $x,y\in\mathbb Z$. Draw one vertex of the topograph for each lax superbase of this lattice. Join two vertices when their triples share a lax basis. Each superbase contains three lax bases, so three edges meet at each vertex.`,
      'Fix one lax primitive vector. The superbases containing it line up around a region. This is its face. Choosing a quadratic form labels the regions and leaves their incidences in place.',
    ],
    frames(f) {
      const target: Vec = [3n,2n]
      const path = [...walkToFace(faceAddress(target))]
      return [
        {title:'Place the vertices',text:'Start with the coordinate superbase. Its three ways of choosing two directions give the three edges incident to the highlighted vertex.',tex:T`\left\{\pm\binom10,\ \pm\binom01,\ \pm\binom11\right\}`,select:vertex()},
        {title:'Join the two superbases sharing a basis',text:'Keep the coordinate basis and exchange its two possible third directions. The edge joins exactly those two vertices.',tex:T`\pm(u+v)\longleftrightarrow\pm(u-v)`,select:edge(),marks:[vertex(),vertex(crossEdge(ID,2))]},
        {title:'Give the face its value',text:'Keep the horizontal column fixed. Its neighbors can be represented by (k,1) as k runs through the integers. Consecutive neighbors give consecutive vertices along the boundary of the same face. Choose another form to change the label.',tex:T`v=\pm\binom10,\quad w_k=\binom k1,\quad f(1,0)=${f[0]}`,select:face([1n,0n]),marks:[vertex(),vertex([1n,1n,0n,1n])]},
        {title:'Find a face two edges from the center',
          text:T`Our goal is to find the face $\pm\binom32$ and read its value. Start at the central vertex, where the horizontal and diagonal faces meet. Trace the two highlighted edges along the boundary of the diagonal face $\pm\binom11$. The first edge brings a new face into view, $\pm\binom21$. We need this intermediate face because its column plus $\binom11$ gives $\binom32$. Follow the edge those two faces share. At its far end you can read $f(3,2)=${evaluate(f,target)}$ on the target face.`,
          tex:T`\begin{aligned}
            \text{First edge}  &\quad \binom10+\binom11=\binom21\\[4pt]
            \text{Second edge} &\quad \binom21+\binom11=\binom32
          \end{aligned}`,select:face(target),marks:[vertex(),face([1n,1n]),...pathMarks(path)]},
      ]
    }},
  arithmeticProgression,
  connectivity,
  {slug:'reconstruction',title:'Recovering a form from its labels',form:hex,accepts:()=>true,labelHomeEdge:true,
    bigIdea:[
      T`The faces through a vertex tell us how to evaluate $f$ on any vector $xu+yv$. The numbers $x,y$ count steps along the chosen basis columns $u,v$. To express the answer in standard coordinates, we also need to know which columns $u,v$ are.`,
    ],
    result:{
      title:'Proposition (reconstruction)',figure:edgeRuleFigure,
      statement:T`Let $M=(u\ v)$ have the chosen signed basis vectors as its columns. Set $A=f(u)$, $B=f(v)$ and $D=f(u+v)$. Then $g=f\circ M$ has coefficients $[A,t,B]$, where $t=D-A-B$ is the signed label from $C=f(u-v)$ to $D$. The three face values alone determine $f$ up to an integral change of basis. With $M$ known, they recover the original form exactly as $f=g\circ M^{-1}$.`,
    },
    proof:()=>[
      {title:'Read the coefficients in the chosen basis',text:T`Define $g(x,y)=f(xu+yv)$. Then $g(1,0)=A$ and $g(0,1)=B$ give its square coefficients. Evaluating at $\binom11$ gives $g(1,1)=D$, so its mixed coefficient is $t=D-A-B$.`,tex:T`g(x,y)=Ax^2+txy+By^2`,marks:faces(ID).map(face)},
      {title:'Read the same coefficient at the edge',text:T`The end faces lie one signed step on either side of $A+B$. The two side values and the signed edge label therefore give the same form $g$.`,tex:T`t=\frac{D-C}{2},\qquad f\circ M=g=[A,t,B]`,select:edge()},
      {title:'Return to standard coordinates',text:T`Let $z$ be a vector in standard coordinates. Its coordinates in the basis $u,v$ are $M^{-1}z$. Since $\det M=\pm1$, these coordinates are integers for every $z\in\mathbb Z^2$. Evaluate $g$ at that column to recover $f(z)$.`,tex:T`f(z)=g(M^{-1}z)`,labelBasis:diagonalBasis,select:edge(diagonalBasis),compareInBasis:diagonalBasis},
    ],
    frames(f) {
      const [a,b,c]=f
      const M=diagonalBasis
      const [A,B,D]=faces(M).map(v => evaluate(f,v))
      const t=D-A-B, g:Form=[A,t,B]
      const toBasis=inverse(M), recovered=transform(g,toBasis)
      const paired={labelBasis:M,compareInBasis:M}
      return [
        {title:'Start at the home edge',
          text:T`Write $f=[a,b,c]$, so $f(x,y)=ax^2+bxy+cy^2$. Plugging in the horizontal column $\binom10$ leaves only $a$, the value on face $A$. The vertical column $\binom01$ leaves only $c$, the value on face $B$. Their sum $\binom11$ gives $a+b+c$ on face $D$. Subtract the two side values from $D$ to recover the middle coefficient $b$.`,
          tex:T`\begin{aligned}A&=f(1,0)=a=${a}\\B&=f(0,1)=c=${c}\\D&=f(1,1)=a+b+c=${a+b+c}\\t&=D-A-B=b=${b}\end{aligned}`,
          select:edge(),marks:faces(ID).map(face)},
        {title:'Choose the horizontal and diagonal faces',
          text:T`Keep the horizontal face and choose the edge it shares with the diagonal face. The diagonal face supplied $D$ at home. On this new edge it supplies $B$. Choose the representatives $u=\binom10$ and $v=\binom11$ and put them, in that order, into the columns of $M$. The marked edge of $f$ is now the home edge of $g=f\circ M$.`,
          tex:T`\begin{gathered}M=(u\ v)=${matrix(M)}\\g(x,y)=f(xu+yv)=f(x+y,y)\end{gathered}`,
          ...paired,select:edge(M),marks:faces(M).slice(0,2).map(face)},
        {title:'Reconstruct the form in this basis',text:T`Repeat the home-edge substitutions for $g$. They give $g(1,0)=f(u)=A=${A}$, $g(0,1)=f(v)=B=${B}$, and $g(1,1)=f(u+v)=D=${D}$. Subtracting the side values from $D$ gives the signed edge label and hence the middle coefficient of $g$.`,tex:T`\begin{gathered}t=D-A-B=${t}\\g=f\circ M=[${g.join(',')}]\end{gathered}`,...paired,select:vertex(M),marks:faces(M).map(face)},
        {title:'Recover the original form',text:T`To evaluate $f$ at the standard column $\binom XY$, take $X-Y$ steps along $u$ and $Y$ steps along $v$. Substituting these coordinates into $g$ gives back the coefficients from Step 1.`,tex:T`\begin{gathered}M^{-1}=${matrix(toBasis)}\\f(X,Y)=g(X-Y,Y)\\ f=[A,t-2A,A-t+B]=[${recovered.join(',')}]\end{gathered}`,...paired,select:edge(M)},
      ]
    }},
  {slug:'equivalence',title:'Recognizing equivalence on the topograph',form:[1n,0n,5n],
    bigIdea:[
      T`Find a vertex on each topograph where the three face values match. Pair the two side faces $A,B$ and their sum face $D$. Chapter 7 then gives the same polynomial in the two local bases. The columns on the faces tell us how to move between the original coordinates.`,
    ],
    result:{
      title:'Theorem (equivalence at a superbase)',
      statement:T`Two integral binary quadratic forms $f,g$ are equivalent if and only if they have lax superbases with matching face values. Order the matched faces as $A,B,D$ on both sides. Let $U$ and $V$ contain the signed columns of the first two faces for $f$ and $g$, respectively, choosing signs so their sum represents the third face. Then $M=UV^{-1}\in\mathrm{GL}_2(\mathbb Z)$ gives $g=f\circ M$. The forms are properly equivalent if and only if some such match has $\det M=+1$, so $M\in\mathrm{SL}_2(\mathbb Z)$.`,
    },
    frames:()=>[
      {title:'Match the home edge and read off the matrix',
        text:T`At the home edge of $g$, the horizontal, vertical, and sum faces read $A=1$, $B=9$, and $D=14$. Find the same three labels at the marked vertex of $f$. The two coordinate columns of $g$ match $\binom10$ and $\binom21$ in $f$. Since $V=I$, these are already the columns of $M$. Its determinant is $+1$, so the forms are properly equivalent. <a href="#/equivalence?f=1,0,5&amp;g=1,4,9">Follow the match in the equivalence tool.</a>`,
        tex:T`\begin{gathered}M=U=${matrix(equivalenceBasis)}\\g(x,y)=f(x+2y,y)=x^2+4xy+9y^2\end{gathered}`,
        labelBasis:equivalenceBasis,select:edge(equivalenceBasis),marks:faces(equivalenceBasis).map(face),compareInBasis:equivalenceBasis},
      {title:'See what a reflection changes',
        text:T`Here the values $A=2$, $B=3$, and $D=4$ match when the vertical column of $g$ goes to its negative in $f$. The sum face switches ends of the home edge. This match reverses the cyclic order of the three faces. <a href="#/equivalence?f=2,1,3&amp;g=2,-1,3">Check why this pair is equivalent only after reflection.</a>`,
        tex:T`\begin{gathered}M=${matrix(reflection)},\qquad \det M=-1\\g(x,y)=f(x,-y)=2x^2-xy+3y^2\end{gathered}`,
        form:[2n,1n,3n],labelBasis:reflection,select:edge(),marks:faces(reflection).map(face),compareInBasis:reflection},
    ],
    proof:()=>{
      const V:Mat=[0n,-1n,1n,1n], U=mul(equivalenceBasis,V)
      const paired={labelBasis:U,compareInBasis:equivalenceBasis}
      return [
        {title:'Reconstruct the same polynomial in both bases',
          text:T`At each marked vertex, choose columns for $A$ and $B$ whose sum lies on $D$. Put the columns for $f$ into $U$ and their partners for $g$ into $V$. In either basis the square coefficients are $A,B$ and the mixed coefficient is $t=D-A-B$.`,
          tex:T`f\circ U=[A,t,B]=g\circ V`,...paired,select:vertex(U),marks:faces(U).map(face)},
        {title:'Send a column from g to f',
          text:T`Take a column $z$ in the standard coordinates of $g$. First use $V^{-1}$ to express it in the marked basis of $g$. Use those numbers as coefficients of the columns of $U$ to obtain a column in the standard coordinates of $f$. This gives $Mz=UV^{-1}z$, and the local equality gives $g(z)=f(Mz)$.`,
          tex:T`\begin{gathered}U=${matrix(U)},\quad V=${matrix(V)}\\M=UV^{-1}=${matrix(equivalenceBasis)}\end{gathered}`,
          ...paired,select:edge(U),marks:faces(U).slice(0,2).map(face)},
        {title:'Read the converse and the orientation',
          text:T`Conversely, suppose $g=f\circ M$ with $\det M=\pm1$. Take any basis $V$ for a vertex of $g$ and set $U=MV$. The two columns and their sum go to the corresponding three columns for $f$, so all three values agree. A match preserves orientation when the two determinants have the same sign. Such a match gives proper equivalence.`,
          tex:T`\begin{gathered}f\circ(MV)=g\circ V\\ \det M=\frac{\det U}{\det V}\end{gathered}`,
          ...paired,select:vertex(U),marks:faces(U).map(face)},
      ]
    }},
  sameValues,
  {slug:'triad-discriminant',title:'Reading the discriminant at a triad',form:[2n,2n,3n],accepts:()=>true,labelHomeEdge:true,
    bigIdea:[
      T`A triad is the triple of face values at one vertex. At the home vertex we can read the discriminant $D(f)$ from these three values. Crossing an edge changes one face of the triad. The arithmetic progression rule shows why the same calculation still works after each crossing.`,
    ],
    result:{
      title:'Proposition',
      statement:T`At every vertex with face values $A,B,D$, the discriminant is $D(f)=A^2+B^2+D^2-2(AB+BD+DA)$. The expression is symmetric, so the faces can be read in any order.`,
    },
    proof:()=>{
      const path = [...walkToFace(faceAddress([2n,-3n]))]
      return [
        {title:'Check the home vertex',
          text:T`Call the symmetric expression in the proposition $\Delta(P)$ at a vertex $P$. Grouping its terms gives $(D-A-B)^2-4AB$. At the home vertex of $f=[a,b,c]$, the coordinate faces read $A=a$ and $B=c$, and their sum face reads $D=a+b+c$. Thus $D-A-B=b$, the mixed coefficient of $f$.`,
          tex:T`\Delta(P_{\rm home})=(D-A-B)^2-4AB=b^2-4ac=D(f)`,
          select:vertex(),marks:faces(ID).map(face)},
        {title:'Cross one edge',
          text:T`Take any edge. By symmetry we may call its shared face values $A,B$. Crossing from $P$ to $Q$ replaces the third value $D$ by $C$. The <a href="#/proofs/edge-rule">arithmetic progression rule</a> says that $A+B$ is halfway between $C$ and $D$. The signed differences from $A+B$ are opposites, so their squares agree. The term $-4AB$ is the same at both ends.`,
          tex:T`\begin{aligned}C-A-B&=-(D-A-B)\\ \Delta(Q)&=(C-A-B)^2-4AB\\ &=(D-A-B)^2-4AB=\Delta(P)\end{aligned}`,
          select:edge(),marks:[vertex(),vertex(crossEdge(ID,2)),face([1n,1n]),face([1n,-1n])]},
        {title:'Carry the value to every vertex',
          text:T`Choose any vertex $P$. Since the <a href="#/proofs/connected">topograph is connected</a>, there is a finite path from the home vertex to $P$. The highlighted edges show one such walk. Apply the previous step at each crossing. Every vertex on the path has the value we computed at home, including $P$.`,
          tex:T`D(f)=\Delta(P_{\rm home})=\Delta(P_1)=\cdots=\Delta(P)`,
          select:vertex(path[path.length-1]),marks:[vertex(),...pathMarks(path)]},
      ]
    },
    frames(f) {
      const {A,B,C,D}=edgeValues(f), d=discriminant(f)
      return [
        {title:'Substitute the recovered coefficient',text:T`Read $A,B,D$ at the marked vertex. Subtract the two side values from $D$ to recover the signed label.`,tex:T`\begin{gathered}(A,B,D)=(${A},${B},${D})\\D(f)=(D-A-B)^2-4AB=${d}\end{gathered}`,select:vertex(),marks:faces(ID).map(face)},
        {title:'Cross to the other triad',text:T`Across the edge, $C$ takes the place of $D$. Now $C-A-B=-t$, so squaring gives the same discriminant at the other endpoint.`,tex:T`\begin{gathered}C=2(A+B)-D=${C}\\D(f)=(C-A-B)^2-4AB=${d}\end{gathered}`,select:vertex(crossEdge(ID,2)),marks:[face([1n,-1n])]},
      ]
    }},
  {slug:'edge-discriminant',title:'Reading the discriminant at an edge',form:[2n,2n,3n],accepts:()=>true,labelHomeEdge:true,
    bigIdea:[
      T`At the home edge we can read the discriminant from the two side values and the edge label. To see why this works on every edge, turn at a vertex and compare the calculation on the two edges. The direction in which we read an edge only affects the sign of its label, so we can use the printed magnitude $|t|$ when we square it.`,
    ],
    result:{
      title:'Proposition',
      statement:T`For an edge with side values $A,B$ and signed label $t$, the discriminant is $D(f)=t^2-4AB$.`,
    },
    proof:()=>{
      const path = [...walkToFace(faceAddress([5n,3n]))]
      const edges = [edge(),...pathMarks(path)]
      return [
        {title:'Check the home edge',
          text:T`For $f=[a,b,c]$, the two coordinate faces have values $A=a$ and $B=c$. Read the home edge toward the sum face $D=f(1,1)=a+b+c$. Its signed label is $t=D-A-B=b$. Thus the edge expression gives the discriminant at home.`,
          tex:T`t^2-4AB=b^2-4ac=D(f)`,
          select:edge(),marks:faces(ID).map(face)},
        {title:'Turn onto an adjacent edge',
          text:T`Take any two edges meeting at a vertex. Call their shared face $A$, so the first edge separates $A,B$ and the next separates $A,D$. Read the first edge toward the vertex. Then $t=D-A-B$. Turn onto the second edge and read away from the vertex. Its <a href="#/proofs/edge-rule">arithmetic progression</a> starts at $B$ with middle term $A+D$, so its signed label is $t'=A+D-B=2A+t$. Substitute $D=A+B+t$ to compare the two edges.`,
          tex:T`\begin{aligned}(t')^2-4AD&=(2A+t)^2-4A(A+B+t)\\ &=t^2-4AB.\end{aligned}`,
          select:edge(ID,1),marks:[edge(),vertex(),face([1n,0n])]},
        {title:'Reach every edge by connectedness',
          text:T`Choose any edge $E$. Since the <a href="#/proofs/connected">topograph is connected</a>, we can walk from an endpoint of the home edge to an endpoint of $E$. Including the home edge and $E$ gives a chain in which consecutive edges meet at a vertex. The diagram highlights one such chain. At each turn the calculation gives the same value, so the value on $E$ is the discriminant computed at home.`,
          tex:T`E_{\rm home}=E_0,\ E_1,\ \ldots,\ E_n=E`,
          select:edges[edges.length-1],marks:edges.slice(0,-1)},
      ]
    },
    frames(f) {
      const {A,B,t}=edgeValues(f), d=discriminant(f)
      return [
        {title:'Read the two sides and the magnitude',text:T`Read $A,B$ beside the edge. Either sign for the mixed coefficient gives the same discriminant.`,tex:T`\begin{gathered} A=${A},\quad B=${B},\quad |t|=${abs(t)}\\D(f)=t^2-4AB=${d}\end{gathered}`,select:edge(),marks:[face([1n,0n]),face([0n,1n])]},
        {title:'Check the next edge',text:T`Move to the edge shared by $u$ and $u+v$. The side values there are $A$ and $D$. In this new basis the signed label is $t'=2A+t$.`,tex:T`D(f)=(2A+t)^2-4AD=t^2-4AB=${d}`,select:edge(ID,1),marks:[face([1n,0n]),face([1n,1n])]},
      ]
    }},
]
