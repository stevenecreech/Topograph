import { ID, type Form } from '../math/core'
import { crossEdge, faces } from '../math/topology'
import { T, face, hex, vertex, type Lesson } from './lesson'

const g: Form = [1n,0n,3n]
const unitVertex = crossEdge(ID,2)
const ones = {
  select:vertex(unitVertex), marks:faces(unitVertex).map(face),
  compareWith:{form:g, marks:[face([1n,0n])]}, expandDiscriminant:true,
}
const threes = {
  marks: [face([1n,1n]), face([1n,-2n])],
  compareWith: {form:g, marks:[face([0n,1n])]},
}
const valueSetProof = {
  title:'Why do the two forms represent the same integers?',
  paragraphs:[
    T`Start with a value $g(r,s)=r^2+3s^2$. Expanding $f(r-s,2s)$ gives exactly $r^2+3s^2$. So every value of $g$ occurs in $f$.`,
    T`For the reverse direction, start with $f(x,y)$. If $y=2k$ is even, then $f(x,2k)=(x+k)^2+3k^2=g(x+k,k)$. If only $x$ is even, swap $x$ and $y$. If both are odd, use $f(x,y)=f(-x,x+y)$, where the new second coordinate is even. Now the same substitution applies.`,
    T`For example, $f(1,1)=f(-1,2)=g(0,1)=3$. The representation changes, and the integer stays the same.`,
  ],
}

export const sameValues: Lesson = {
  slug:'same-values', title:'Inequivalent forms that represent the same integers', form:hex,
  bigIdea:[
    T`A change of basis gives a bijection between the representations of each integer. What if we know only which integers occur? Compare $f(x,y)=x^2+xy+y^2$ and $g(x,y)=x^2+3y^2$. Start by counting the faces labeled $1$ on each topograph.`,
  ],
  result:{
    title:'Proposition',
    statement:T`These two forms represent exactly the same integers on $\mathbb Z^2$, yet no integer change of basis carries one to the other.`,
  },
  frames:()=>[
    {title:'Count the faces labeled 1',
      text:T`Three faces labeled $1$ meet at the marked vertex of $f$. Look for their partners on $g$. The equation $x^2+3y^2=1$ forces $y=0$ and $x=\pm1$, so there is only one such face on the entire topograph of $g$. A change of basis would have to send the three distinct faces to three distinct faces of the same value. This proves the forms are inequivalent.`,
      tex:T`\begin{aligned}f(1,0)=f(0,1)=f(1,-1)&=1\\g(1,0)=g(-1,0)&=1\end{aligned}`,
      ...ones, detail:valueSetProof},
    {title:'Follow the value 3',
      text:T`Start at the face $\pm\binom11$ of $f$, where the value is $3$. The identity $f(x,y)=f(-x,x+y)$ takes us to another face of $f$ with value $3$, now with an even second coordinate. Write that coordinate as $2k$. Completing the square gives $f(x,2k)=(x+k)^2+3k^2$. For $x=-1$ and $k=1$, this lands on the marked face $\pm\binom01$ of $g$.`,
      tex:T`f(1,1)=f(-1,2)=g(0,1)=3`, ...threes},
  ],
  proof:()=>[
    {title:valueSetProof.title, text:valueSetProof.paragraphs.join('\n\n'),
      tex:T`f(\mathbb Z^2)=g(\mathbb Z^2)`, ...threes},
    {title:'Why are there exactly three faces labeled 1 on the first topograph?',
      text:T`If $f(x,y)=1$, the identity below forces $y$ to be $0$, $1$, or $-1$. When $y=0$, we get $x=\pm1$. When $y=1$, we get $x=0$ or $-1$. Negating those last two columns gives all solutions with $y=-1$. Pairing opposite columns leaves exactly the three shaded faces. On the second topograph, $g(x,y)=1$ gives only $\pm\binom10$. A change of basis would give a bijection between these faces, so the forms are inequivalent.`,
      tex:T`4f(x,y)=(2x+y)^2+3y^2`, ...ones},
  ],
}
