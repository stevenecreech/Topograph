import type { Vec } from '../math/core'
import { faceAddress, faces, walkToFace } from '../math/topology'
import { column } from '../notation'
import { T, edge, face, hex, vertex, type Lesson } from './lesson'

// On the outward walk, each new vertex has the two columns bordering its
// incoming edge as its basis. Read those same edges in reverse to walk home.
const walk = [...walkToFace(faceAddress([5n,7n]))].reverse()
const homeFaces = [face([1n,0n]), face([0n,1n])]

function crossing(i: number) {
  let [u,v] = faces(walk[i])
  if (u[0] < v[0] || (u[0] === v[0] && u[1] < v[1])) [u,v] = [v,u]
  const difference: Vec = [u[0]-v[0], u[1]-v[1]]
  return {
    select:vertex(walk[i+1]), marks:[edge(walk[i]), face(difference)],
    tex:T`${column(u,false)}-${column(v,false)}=${column(difference,false)}`,
  }
}

export const connectivity: Lesson = {
  slug:'connected', title:'Why the topograph is connected', form:hex,
  bigIdea:[
    T`Start at an unfamiliar vertex. How can you walk back to the edge shared by $\pm\binom10$ and $\pm\binom01$? Compare the absolute values of the first coordinates of its three face vectors. While all three are positive, cross the edge between the two with the smallest values. Each crossing carries out one Euclidean subtraction.`,
    T`When a first coordinate reaches zero, you are on the boundary of the face $\pm\binom01$. Follow its boundary until you meet $\pm\binom10$. If every vertex has a walk home, you can join any two vertices by following one walk home and the other in reverse.`,
  ],
  result:{
    title:'Theorem (connectivity)',
    statement:T`Every lax superbase of $\mathbb Z^2$ can be joined to the coordinate superbase $\{\pm\binom10,\pm\binom01,\pm\binom11\}$ by finitely many edge crossings. Hence the topograph is connected.`,
  },
  frames:()=>[
    {title:'Start four edges from home',
      text:T`At the marked vertex, the two shaded faces have first coordinates $3$ and $2$. The sum of their columns gives the third face. We will use Euclid on $3$ and $2$, subtracting whole columns so that we can see each move on the topograph. The large numbers on the faces are values of the quadratic form. For this walk, read the columns beneath them.`,
      tex:T`\binom34+\binom23=\binom57`,
      select:vertex(walk[0]), marks:faces(walk[0]).slice(0,2).map(face)},
    {title:'Subtract 2 from 3',
      text:T`Cross the edge shared by the two shaded faces from Step 1. At its far end the sum $\pm\binom57$ gives way to the difference $\pm\binom11$. Its first coordinate is the remainder in $3=1\cdot2+1$. The diagram marks the edge just crossed and shades the new face.`,
      ...crossing(0)},
    {title:'Start the division of 2 by 1',
      text:T`Now Euclid divides $2$ by $1$. The quotient is two, so we will see two crossings. For the first, keep the faces with first coordinates $2$ and $1$ and cross their shared edge. The new face also has first coordinate $1$. Look at the lower entries to tell these two faces apart.`,
      ...crossing(1)},
    {title:'Reach the vertical face',
      text:T`Cross the edge between the two faces with first coordinate $1$. Their difference has first coordinate zero. This completes $2=2\cdot1+0$ and puts us on the boundary of $\pm\binom01$. The other faces here are $\pm\binom11$ and $\pm\binom12$, so there is still one step home.`,
      ...crossing(2)},
    {title:'Follow the boundary one step home',
      text:T`Keep the vertical face and $\pm\binom11$. Across their shared edge, $\pm\binom12$ gives way to $\pm\binom10$. We now stand at the vertex where both coordinate faces and their sum meet.`,
      ...crossing(3)},
    {title:'Find the home edge',
      text:T`The two shaded faces share the highlighted edge. Our walk ended at its endpoint with third face $\pm\binom11$. You can retrace the same four crossings to return to the starting vertex.`,
      tex:T`\left\{\pm\binom10,\;\pm\binom01\right\}`,select:edge(),marks:homeFaces},
  ],
  proof:()=>[
    {title:'Choose which edge to cross',
      text:T`Begin at any vertex. If a first coordinate is already zero, go straight to the vertical face in Step 3. Otherwise choose representatives of the three lax faces with positive first coordinates. A superbase can be signed to sum to zero, so the column with largest first coordinate is the sum of the other two. Call those two columns $u,v$, with first coordinates $r\ge s>0$.`,
      tex:T`\begin{gathered}u=\binom ra,\qquad v=\binom sb\\ u+v=\binom{r+s}{a+b}\end{gathered}`,
      select:vertex(walk[0]),marks:faces(walk[0]).slice(0,2).map(face)},
    {title:'One edge crossing is one Euclidean subtraction',
      text:T`Cross the edge shared by $\pm u$ and $\pm v$. Chapter 3 gives its two possible third faces, $\pm(u+v)$ and $\pm(u-v)$. The new first coordinate is $r-s$. The largest first coordinate drops from $r+s$ to $r$, and the two smaller ones are now $s$ and $r-s$. Repeat. A positive integer cannot keep decreasing forever, so some first coordinate reaches zero.`,
      ...crossing(0),tex:T`(r,\ s,\ r+s)\ \longrightarrow\ (r,\ s,\ r-s)`},
    {title:'Identify the neighbors of the vertical face',
      text:T`A primitive column with first coordinate zero must be $\pm e_2$, where $e_2=\binom01$. Each neighboring column forms a basis with $e_2$, so its first coordinate has absolute value $1$. Choose its sign to make that coordinate $1$. The other two columns also form a basis with each other, so their lower entries differ by exactly one. Write them as $k$ and $k+1$.`,
      tex:T`\left|\det\!\begin{pmatrix}1&1\\ k&\ell\end{pmatrix}\right|=|\ell-k|=1`,
      select:vertex(walk[3]),marks:faces(walk[3]).map(face)},
    {title:'Walk along the boundary to the coordinate vertex',
      text:T`Put $w_k=\binom1k$. The two faces beside the vertical one are $\pm w_k$ and $\pm w_{k+1}$. If $k>0$, cross the edge between $\pm e_2$ and $\pm w_k$. The new neighbor is $\pm w_{k-1}$. If $k<0$, cross between $\pm e_2$ and $\pm w_{k+1}$ to bring in $\pm w_{k+2}$. Each move brings the lower index one step closer to zero. At $k=0$ the neighbors are the horizontal and diagonal home faces.`,
      ...crossing(3),tex:T`w_k-e_2=w_{k-1},\qquad w_{k+1}+e_2=w_{k+2}`},
    {title:'Join any two vertices',
      text:T`Every starting vertex now has a finite walk to the same endpoint of the home edge. Given vertices $P$ and $Q$, follow the walk from $P$ home, then follow the walk from $Q$ in reverse.`,
      tex:T`P\ \longrightarrow\ \text{coordinate vertex}\ \longrightarrow\ Q`,
      select:edge(),marks:[vertex(),...homeFaces]},
  ],
}
