import { edgeValues } from '../topograph/edge-notation'
import { T, edge, face, hex, type Lesson } from './lesson'

// Read the home edge from the difference face on the left to the sum face on the right.
const A = face([1n,0n]), B = face([0n,1n])
const C = face([1n,-1n]), D = face([1n,1n])
const sharedEdge = edge()

export const edgeRuleFigure = `<svg class="edge-rule-figure" viewBox="0 0 400 156" role="img" aria-labelledby="edge-rule-title edge-rule-description">
      <title id="edge-rule-title">Four faces around one edge</title>
      <desc id="edge-rule-description">A lies above the horizontal edge and B below it. C meets its left endpoint and D its right endpoint. The signed label t is read from C to D.</desc>
      <path class="edge-rule-ends" d="M0 0H60L125 78 60 156H0Z M400 0H340L275 78 340 156H400Z"/>
      <path class="edge-rule-branches" d="M60 0L125 78 60 156 M340 0L275 78 340 156"/>
      <path class="edge-rule-middle" d="M125 78H275"/>
      <g class="edge-rule-vertices"><circle cx="125" cy="78" r="3.5"/><circle cx="275" cy="78" r="3.5"/></g>
      <g class="edge-rule-faces"><text x="200" y="32">A</text><text x="200" y="135">B</text>
        <text x="55" y="86">C</text><text x="345" y="86">D</text></g>
      <text class="edge-rule-label" x="200" y="70">t</text>
    </svg>`

export const arithmeticProgression: Lesson = {
  slug:'edge-rule', title:'The arithmetic progression rule', form:hex, accepts:()=>true,
  bigIdea:[
    T`Knowing three face values around an edge lets you work out the fourth. Add the values on the two faces that share the edge. Their sum lies halfway between the values at the two ends.`,
    T`For example, if both side faces read $1$, their sum is $2$. If the left end reads $1$, one step of $+1$ takes you to $2$ and another takes you to $3$ at the right end.`,
  ],
  result:{
    title:'Theorem (arithmetic progression rule)',
    figure:edgeRuleFigure,
    statement:T`Let $A$ and $B$ be the values on the two faces sharing an edge, and let $C$ and $D$ be the values on the faces at its left and right ends. Then $C,\;A+B,\;D$ form an <dfn>arithmetic progression</dfn>. Reading from $C$ to $D$, the common difference is the signed edge label $t=(A+B)-C=D-(A+B)$.`,
  },
  labelHomeEdge:true,
  proof:()=>[
    {title:'Choose representatives for the side faces',
      text:T`Choose signed columns $u,v$ on the side faces so that $u-v$ gives the left face $C$ and $u+v$ the right face $D$. The pure square coefficients in this basis are $A=f(u)$ and $B=f(v)$. Write $t$ for the mixed coefficient.`,
      tex:T`f(xu+yv)=Ax^2+txy+By^2`,select:sharedEdge,marks:[A,B]},
    {title:'Evaluate the two ends',
      text:T`Substitute $(x,y)=(1,-1)$ and then $(1,1)$. The square terms give $A+B$ both times. The mixed term contributes $-t$ on the left and $+t$ on the right.`,
      tex:T`\begin{aligned}C=f(u-v)&=A+B-t\\D=f(u+v)&=A+B+t\end{aligned}`,select:sharedEdge,marks:[C,D]},
    {title:'Read the edge label',
      text:T`From $C$ to $A+B$ you add $t$. From $A+B$ to $D$ you add $t$ again. This also gives a formula for the fourth face when the other three are known.`,
      tex:T`\begin{gathered}(A+B)-C=t=D-(A+B)\\ D=2(A+B)-C\end{gathered}`,select:sharedEdge,marks:[D]},
  ],
  frames(form) {
    const v = edgeValues(form)
    const direction = v.t>0n ? 'The arrow points right toward $D$.' :
      v.t<0n ? 'The arrow points left toward $C$.' : 'The ends have equal values, so there is no arrow.'
    return [
      {title:'Add the side values',
        text:T`Read $A$ above the highlighted edge and $B$ below it. Add them to get the middle term of the progression.`,
        tex:T`A=${v.A},\quad B=${v.B},\quad A+B=${v.middle}`,select:sharedEdge,marks:[A,B]},
      {title:'Predict the right end',
        text:T`Start at $C$. Subtract its value from $A+B$ to find the signed edge label $t$. Add that same step to $A+B$ to predict $D$.`,
        tex:T`\begin{aligned}t&=(A+B)-C=(${v.middle})-(${v.C})=${v.t}\\ D&=(A+B)+t=(${v.middle})+(${v.t})=${v.D}\end{aligned}`,select:sharedEdge,marks:[C,D]},
      {title:'Check the progression and arrow',
        text:T`Read $C$, $A+B$, and $D$ from left to right. ${direction} In the explorer, ordinary edges show the magnitude $|t|$. Select an edge to see its signed label $t$ and the four face values.`,
        tex:T`\begin{gathered}(C,\,A+B,\,D)=(${v.C},\,${v.middle},\,${v.D})\\ t=${v.t}\end{gathered}`,select:sharedEdge,marks:[C,D]},
    ]
  },
}
