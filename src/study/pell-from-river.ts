import { ID, apply, discriminant, mul, primitivePart, sqrtFloor, type Form, type Vec } from '../math/core'
import { riverPeriod } from '../math/reduction'
import { column, matrix } from '../notation'
import { T, edge, face, pell, river, type Frame, type Lesson } from './lesson'

const e1: Vec = [1n,0n]
const e2: Vec = [0n,1n]

export const pellFromRiver: Lesson = {
  slug:'pell',title:'Pell’s equation from a river period',form:pell,accepts:river,
  bigIdea:[
    T`For $f(x,y)=x^2-Ny^2$ with $N$ a positive nonsquare integer, the home river edge has labels $[1,0,-N]$. Walk forward and watch for a new face of value $1$. Its column already solves Pell’s equation. Keep walking along that face until its edge label is zero again. That edge completes the period.`,
  ],
  result:{
    title:'Theorem (all solutions of Pell’s equation)',
    statement:T`Let $M$ carry the home edge to the first return of its oriented triple. All integer solutions of $x^2-Ny^2=1$ are exactly the columns $\binom{x}{y}=\pm M^k\binom10$ with $k\in\mathbb Z$.`,
  },
  frames(selected) {
    const classical = selected[0]===1n && selected[1]===0n
    const f = classical ? selected : pell
    const N = -f[2]
    const {edges,automorph:M} = riverPeriod(f)
    // The returning 1-face begins at j = -floor(sqrt(N)) and contains the return at j = 0.
    const arrivalMove = edges.length - Number(sqrtFloor(N))
    const arrival = edges[arrivalMove]
    const arrivalVector = apply(arrival.matrix,e1)
    const first = apply(M,e1)
    const square = mul(M,M)
    const second = apply(square,e1)
    const frames: Frame[] = [
      {title:'Start at the home edge',form:f,
        text:T`Here $N=${N}$. The positive bank has column $\binom10$ and value $1$. The negative bank has column $\binom01$ and value $-${N}$. After the first move we still read $1$ because we are following the same face. Watch for the column to change.`,
        tex:T`[A,t,B]=[1,0,-${N}]`,labelBasis:ID,select:edge(),marks:[face(e1),face(e2)]},
      {title:'Reach a new face of value 1',form:f,
        text:T`After $${arrivalMove}$ moves, the highlighted positive face has a new column $${column(arrivalVector)}$. Its value gives the first positive solution. The signed edge label here is $${arrival.form[1]}$, so we are still short of the return to $[1,0,-${N}]$.`,
        tex:T`\begin{gathered}[A,t,B]=[${arrival.form.join(',')}]\\ ${arrivalVector[0]}^2-${N}\cdot ${arrivalVector[1]}^2=1\end{gathered}`,labelBasis:arrival.matrix,select:edge(arrival.matrix),marks:[face(arrivalVector)],compareInBasis:arrival.matrix},
      {title:'Finish the period on that same face',form:f,
        text:T`After $${edges.length}$ moves the positive column is still $${column(first)}$. Now $t=0$ and the opposite bank is back to $-${N}$. The full triple has returned for the first time. Since we started in the standard basis, the two columns at this edge give the <a href="#/proofs/rivers?f=${f.join(',')}&amp;step=${edges.length+1}">period matrix</a> $M$.`,
        tex:T`\begin{gathered}[A,t,B]=[1,0,-${N}]\\ M=${matrix(M)}\end{gathered}`,labelBasis:M,select:edge(M),marks:[face(first)],compareInBasis:M},
      {title:'Take another power',form:f,
        text:T`Each application of $M$ advances one period and preserves the value $1$. Starting at $\binom10$, the first two advances give the columns below. Negative powers walk backward, and changing the overall sign gives the other representative of each lax vector. The proof shows why this accounts for every solution.`,
        tex:T`\begin{aligned}M\binom10&=${column(first,false)}\\ M^2\binom10&=${column(second,false)}\end{aligned}`,select:face(second),marks:[face(first)],compareInBasis:square},
    ]
    if (!classical) {
      const {automorph,edges:[start]} = riverPeriod(selected)
      const delta = discriminant(primitivePart(selected))
      frames.unshift({title:'Read the period matrix of the selected form',form:selected,
        text:T`For this form the period matrix preserves $f$ by <a href="#/proofs/rivers?f=${selected.join(',')}">the change-of-basis argument</a>. Its trace $T$ solves a related equation $T^2-\Delta u^2=4$, where $\Delta=${delta}$ is the discriminant of the primitive part. The following steps specialize to $x^2-2y^2$ to solve the classical equation.`,
        tex:T`M=${matrix(automorph)},\qquad T=${automorph[0]+automorph[3]}`,labelBasis:start.matrix,select:edge(start.matrix)})
    }
    return frames
  },
  proof(selected) {
    const f = selected[0]===1n && selected[1]===0n ? selected : pell
    const {automorph:M} = riverPeriod(f)
    const returningEdge = {form:f,labelBasis:M,select:edge(M),marks:[edge()],compareInBasis:M}
    return [
      {title:'Every power gives a solution',
        text:T`The <a href="#/proofs/rivers?f=${f.join(',')}&amp;mode=proof&amp;step=3">period matrix preserves the form</a>. Its inverse does too. Thus every integer power preserves the value on the first coordinate face, and negating a vector preserves its value as well.`,
        tex:T`f\!\left(\pm M^k\binom10\right)=f(1,0)=1`,...returningEdge},
      {title:'Every solution gives a symmetry',form:f,
        text:T`Take any integers $x,y$ with $x^2-Ny^2=1$. Put them in the first column of the matrix $S$ below. Its determinant is $1$. Expanding $f(Sw)$ gives $(x^2-Ny^2)f(w)=f(w)$, so $S$ takes the home edge to an oriented river edge with exactly the same triple.`,
        tex:T`S=\begin{pmatrix}x&Ny\\y&x\end{pmatrix},\qquad S\binom10=\binom{x}{y}`,labelBasis:ID,select:edge(),marks:[face(e1),face(e2)],
        detail:{title:'Where is the returning edge on a face of value 1?',paragraphs:[
          T`Call the columns of $S$ $u$ and $v$. Keeping $u$ fixed, the neighboring columns in order are $v+ju$, with $j\in\mathbb Z$. Since the form in the basis $u,v$ is $[1,0,-N]$, its triple at $u,v+ju$ is $[1,2j,j^2-N]$. These edges lie on the river exactly when $j^2<N$.`,
          T`Walking forward, we first meet this face at $j=-\lfloor\sqrt N\rfloor$. Its unique edge matching the home triple is at $j=0$. Every face of value $1$ therefore contains exactly one return of $[1,0,-N]$. Consecutive such faces are one period apart when measured from their matching edges, or from the first encounter with each face.`,
        ]}},
      {title:'Count the periods to that edge',
        text:T`Number the river edges in order, with the home edge at zero. Returns of its oriented triple occur exactly at multiples of the shortest period. Between consecutive returns the same sequence runs again. So $S$ and some $M^k$ send the home edge to the same edge, with the positive bank first. Their columns agree up to signs. Determinant $+1$ forces the two signs to agree. Taking first columns gives every solution, including $(\pm1,0)$ at $k=0$.`,
        tex:T`S=\pm M^k\quad\Longrightarrow\quad\binom{x}{y}=\pm M^k\binom10`,...returningEdge},
    ]
  },
}
