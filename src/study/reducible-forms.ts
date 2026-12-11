import { ID, apply, discriminant, gcd, isSquare, mul, type Form, type Mat } from '../math/core'
import { reduceForm, splitRiver } from '../math/reduction'
import { laxVector } from '../math/topology'
import { column, matrix } from '../notation'
import { T, edge, face, type Lesson } from './lesson'

const worked: Form = [3n,1n,-2n]
const lastEdge: Mat = [1n,1n,1n,2n]
const weir: Form = [0n,1n,0n]
const sharedEdge = {form:weir,select:edge(),marks:[face([1n,0n]),face([0n,1n])]}
const split = (f:Form) => {
  const d = discriminant(f)
  return d>0n && isSquare(d)
}

export const riverAtLake: Lesson = {
  slug:'river-at-a-lake',title:'Where a river leaves a lake',form:worked,
  bigIdea:[
    T`A form of discriminant $n^2>0$ has <a href="#/proofs/lakes">two lakes</a>. Stand at either lake and read its shore in the increasing direction. The values go up by $n$ each time. What do you see where they pass from negative to positive?`,
  ],
  result:{title:'Proposition (the sign change on a shore)',
    statement:T`If the lakes are separate, exactly one pair of consecutive shore faces at each lake has opposite signs. Their common edge is the river edge leaving that lake. If a shore value is zero, the two lakes share an edge and form a <dfn>weir</dfn> (or <dfn>double lake</dfn>).`},
  frames:()=>[
    {title:'Find the sign change on the first shore',
      text:T`The lake at $\pm\binom{1}{-1}$ has shore values five apart. Its consecutive faces of values $-2$ and $3$ meet at the highlighted home edge. Follow that edge away from the lake and you have taken the first step along the river.`,
      tex:T`\ldots,-7,\underbrace{-2,\;3}_{\text{river banks}},8,\ldots`,select:edge(),marks:[face([1n,-1n])]},
    {title:'Read the shore at the other lake',
      text:T`At $\pm\binom23$ the common difference is still $5$. Here the sign change comes between $-3$ and $2$. The highlighted edge leaves this lake when we walk in the opposite direction.`,
      tex:T`\ldots,-8,\underbrace{-3,\;2}_{\text{river banks}},7,\ldots`,select:edge(lastEdge),marks:[face([2n,3n])]},
    {title:'When the progression hits zero',
      text:T`For $f(x,y)=xy$, the shore of the vertical lake contains a face of value zero at $\pm\binom10$. It is the other lake. Their shared edge has two zero banks, with $-1$ and $1$ at its ends. The river between these lakes has length zero.`,
      tex:T`f(1,k)=k,\qquad \ldots,-2,-1,0,1,2,\ldots`,...sharedEdge},
  ],
  proof:()=>[
    {title:'Walk in the increasing direction',
      text:T`Let $v$ be a primitive column for the lake and $w$ a neighboring column. The <a href="#/proofs/lake-shore">shore rule</a> lists all neighbors as $\pm(w+kv)$. Choose the sign of $v$ so the values increase. Since $n>0$, the progression takes both signs, and it contains exactly one value $a$ in the interval $0\le a<n$.`,
      tex:T`f(w+kv)=f(w)+kn,\qquad k\in\mathbb Z`,select:face([1n,-1n]),marks:[edge()]},
    {title:'Examine the two consecutive faces',
      text:T`For $a>0$ the two values straddling zero are $a-n$ and $a$. Consecutive shore faces meet at a vertex of the lake, so their shared edge leaves that vertex between a negative and a positive face. Strict increase makes this the only such edge. For $a=0$, the shore instead passes through the second lake between $-n$ and $n$. The same argument applies on either shore.`,
      tex:T`a-n<0<a \quad\text{or}\quad -n,\;0,\;n`,select:edge(),marks:[face([1n,-1n])],compareWith:sharedEdge},
  ],
}

export const lakeToLake: Lesson = {
  slug:'reducible',title:'Why the river reaches the other lake',form:worked,accepts:split,
  bigIdea:[
    T`Start where the <a href="#/proofs/river-at-a-lake">shore changes sign</a>. Could you walk on forever? On an infinite walk some edge labels would repeat. Walking backward from the two copies would then put the starting lake in the middle of the walk.`,
  ],
  result:{title:'Theorem (the finite river)',
    statement:T`For a positive square discriminant, the river leaving one lake reaches the other after finitely many edges. Its length is zero exactly when the lakes touch.`},
  frames(f) {
    const {lakes,edges} = splitRiver(f)
    const marks = lakes.map(face)
    if (!edges.length) return [{
      title:'The two lakes share an edge',text:T`The two marked zero faces share an edge and form a weir (or double lake). We can step from one lake to the other without passing any edge with opposite signs on its banks.`,
      tex:T`\text{river length}=0`,select:edge(reduceForm(f).matrix),marks,
    }]
    return [
      {title:'Start at the first lake',text:T`The marked edge leaves the lake $${column(lakes[0])}$. On each step, keep the positive face first and the negative face second. Read the value of the new face ahead to find the next edge.`,
        tex:T`f(u-v)=0`,select:face(lakes[0]),marks:[edge(edges[0].matrix)]},
      ...edges.map(({form:[A,t,B],matrix:basis,turn},i)=>({
        title:turn ? `Follow river edge ${i+1}` : 'Arrive at the other lake',
        text:turn
          ? T`The highlighted edge has bank values $${A}$ and $${B}$. The face ahead has value $${A+t+B}$. It replaces the ${turn==='L'?'positive':'negative'} bank, leaving exactly one way forward.`
          : T`The face ahead now has value zero. Its column $${column(lakes[1])}$ identifies the other lake. We have followed $${edges.length}$ river ${edges.length===1?'edge':'edges'} from shore to shore.`,
        tex:T`[A,t,B]=[${A},${t},${B}],\qquad f(u+v)=A+B+t=${A+t+B}`,
        labelBasis:basis,select:edge(basis),marks:turn ? [face(lakes[0])] : marks,compareInBasis:basis,
      })),
    ]
  },
  proof(f) {
    const {edges,lakes} = splitRiver(f)
    if (!edges.length) return [{
      title:'Both lakes lie on the same edge',
      text:T`For this form the two lake columns form a basis of $\mathbb Z^2$, so their faces share the highlighted edge. This already connects the lakes in zero river steps. <a href="#/proofs/reducible?f=3,1,-2&amp;mode=proof">Read the proof when the lakes are separate.</a>`,
      tex:T`\text{river length}=0`,select:edge(reduceForm(f).matrix),marks:lakes.map(face),
    }]
    const start = edges[0].matrix, end = edges[edges.length-1].matrix
    return [
      {title:'An endless walk would repeat a triple',
        text:T`Write $[A,t,B]$ at each river edge, with $A>0>B$ and $u+v$ ahead. The <a href="#/proofs/river-labels">finite-label argument</a> works for a square discriminant too. There are finitely many possible $t$, and each fixes the product of the two positive integers $A$ and $-B$. An infinite walk would therefore have equal triples at two positions $i<j$.`,
        tex:T`n^2=t^2+4A(-B),\qquad |t|<n`,labelBasis:start,select:edge(start),marks:[face(lakes[0])]},
      {title:'Walk backward from both copies',
        text:T`The triple determines the face behind the edge by $C=A+B-t$. Its sign tells us which bank to replace on a backward step. Number the starting edge $0$. From identical triples at $i$ and $j$, take $i$ steps back in both copies. Edge $0$ has a lake behind it, so edge $j-i>0$ must also have a lake behind it. But we already walked into that later edge from another river edge. A zero face there would have ended the path.`,
        tex:T`T_i=T_j\quad\Longrightarrow\quad T_0=T_{j-i},\qquad C_0=0`,labelBasis:start,select:edge(start),marks:[face(lakes[0])]},
      {title:'Identify the endpoint',
        text:T`The walk must stop. At a river vertex with a nonzero third face, exactly one edge continues between opposite signs. It can stop only at a zero face. Returning to the first lake would reuse its unique outgoing edge, impossible on a nonbacktracking path in the <a href="#/proofs/tree">tree</a>. There are exactly two lakes, so we have reached the other one.`,
        tex:T`D_{\mathrm{end}}=A+B+t=0`,select:edge(end),marks:[face(lakes[1])],
        detail:{title:'Could another river run elsewhere?',paragraphs:[
          T`Leave the path along a side branch. After negating the form if necessary, the two faces along that branch have values $P,Q\ge0$ and the face behind has value $R\le0$. At least one of $P,Q$ is positive. The new face has value $2(P+Q)-R>P+Q$. The <a href="#/proofs/climbing">climbing lemma</a> keeps the rest of that branch nonnegative. This also works on the branches leaving either end of a weir. Every branch stays on its own bank.`,
        ]}},
    ]
  },
}

const reflection: Mat = [3n,5n,-1n,-2n]

export const reducibleClasses: Lesson = {
  slug:'reducible-classes',title:'Classifying reducible forms at a lake',form:worked,accepts:split,
  bigIdea:[
    T`Orient the river with the positive bank first in a determinant-one basis. At the final lake read the first nonnegative value on its increasing shore. Call it $a$. The two shore values at the crossing are $a-n$ and $a$ for $n=\sqrt{\Delta}$. How much of the form can we recover from this one edge?`,
  ],
  result:{title:'Theorem (proper classes of square discriminant)',
    statement:T`For $n>0$, each integral form of discriminant $n^2$ is properly equivalent to exactly one $ax^2+nxy$ with $0\le a<n$. For $a=0$, the coordinate lakes of $nxy$ share an edge and form a weir (or double lake). A representative is primitive exactly when $\gcd(a,n)=1$, giving $\varphi(n)$ primitive proper classes.`},
  frames(f) {
    const {form:[a,n],matrix:M} = reduceForm(f)
    const lake = laxVector(apply(M,[0n,1n]))
    const shore = laxVector(apply(M,[1n,0n]))
    const marks = [face(shore),face(lake)]
    const content = gcd(a,n)
    return [
      {title:a===0n?'Read the shared edge':'Read the edge between the shore and the lake',
        text:a===0n
          ? T`Both faces at the selected edge are lakes. Choose a determinant-one ordering of their columns that gives the positive edge label $n=${n}$. The two zero face values and this label recover the form $nxy$.`
          : T`At the final lake, the shore passes from $${a-n}$ to $${a}$. Take the positive shore column first and the lake column second. The selected edge between them has face values $${a}$ and $0$ and signed label $${n}$. In that basis these are the three coefficients of the form.`,
        tex:T`M=${matrix(M)},\qquad f\circ M=[${a},${n},0]`,labelBasis:M,select:edge(M),marks,compareInBasis:M},
      {title:'Keep the primitive representatives',
        text:T`Here $a=${a}$ and $n=${n}$, so the content is $${content}$ and this form is ${content===1n?'primitive':'imprimitive'}. For any fixed $n$, list $a=0,\ldots,n-1$ and keep the residues coprime to $n$. For instance, at $n=6$ only $a=1$ and $a=5$ survive. <a href="#/class?D=36">Compare the two proper classes at discriminant $36$.</a>`,
        tex:T`\gcd(${a},${n},0)=${content}`,labelBasis:M,select:edge(M),marks,compareInBasis:M},
      {title:'What changes if reflections are allowed?',form:[2n,5n,0n],
        text:T`At discriminant $25$, the shore residues $2$ and $3$ give distinct proper classes. The displayed matrix has determinant $-1$. It exchanges the roles of the two lakes and carries one form to the other. These two classes merge under $\mathrm{GL}_2(\mathbb Z)$.`,
        tex:T`[2,5,0]\circ ${matrix(reflection)}=[3,5,0]`,select:face([5n,-2n]),compareInBasis:reflection,
        detail:{title:'Which classes does a reflection identify?',paragraphs:[
          T`For a primitive $[a,n,0]$ with $n>1$, its other lake has primitive column $v=\binom{n}{-a}$. Choose $u=\binom{x}{y}$ with $\det(u,v)=-1$, so $ax+ny=1$. In the basis $u,v$ the middle coefficient is $n$ and the first is $x(ax+ny)=x$. Thus reflection replaces $a$ by its inverse modulo $n$. Every determinant $-1$ change differs from this one by a proper change, so these are all the identifications.`,
          T`For an imprimitive form first divide by the content $d=\gcd(a,n)$, apply the primitive rule modulo $n/d$, then multiply back by $d$. When $n/d=1$ the only residue is zero.`,
        ]}},
    ]
  },
  proof(f) {
    const {matrix:basis,form} = reduceForm(f)
    const [a,n] = form
    const lake = face(laxVector(apply(basis,[0n,1n])))
    const end = mul(basis,[1n,-1n,0n,1n])
    const existence = a===0n ? [{
      title:'Read the two zero faces',
      text:T`Here the two lakes share an edge. Use their columns as the basis and choose the determinant-one ordering with signed label $+n$. Both square coefficients vanish. The middle coefficient is the edge label, giving $nxy$.`,
      tex:T`f\circ M=[0,${n},0]`,labelBasis:basis,select:edge(basis),marks:[lake],compareInBasis:basis,
    }] : [{title:'Read the last river edge',
      text:T`For separate lakes, take the final edge with positive and negative banks $A=f(u)>0>B=f(v)$ and $\det(u,v)=1$. Choose the walking direction given by the sum face $u+v$ ahead. At the endpoint this face is the lake, so $A+B+t=0$. The discriminant then gives $n=A-B$. Thus $a=A$ satisfies $0<a<n$, and the negative bank reads $a-n$.`,
      tex:T`n^2=t^2-4AB=(A-B)^2,\qquad [A,t,B]=[a,n-2a,a-n]`,labelBasis:end,select:edge(end),marks:[lake]},
    {title:'Put the lake in the basis',
      text:T`Replace the second column $v$ by the lake column $u+v$. The basis still has determinant one. Its face values are $a$ and $0$, and its signed edge label is $2a+t=n$. The <a href="#/proofs/reconstruction">edge reconstruction rule</a> now gives the polynomial below. For touching lakes, take their shared edge with signed label $+n$ to obtain the same formula with $a=0$.`,
      tex:T`f(xu+y(u+v))=ax^2+nxy`,labelBasis:basis,select:edge(basis),marks:[lake]}]
    return [...existence, {title:'Prove the residue is unique',
      text:T`A determinant-one change preserves the oriented river, its terminal lake and every shore value. Hence it preserves $a$. Conversely, $[a,n,0]$ realizes each $0<a<n$. At its vertical lake the shore values are $f(1,k)=a+kn$. The terminal edge has bank columns $\binom10$ and $\binom{-1}{1}$, whose sum is the lake. For $a=0$ there is just the weir. Two forms of this discriminant are properly equivalent exactly when their normalized residues agree.`,
      tex:T`0\le a<n,\qquad \operatorname{content}([a,n,0])=\gcd(a,n)`,form,labelBasis:ID,select:edge(),marks:[face([0n,1n])]}]
  },
}
