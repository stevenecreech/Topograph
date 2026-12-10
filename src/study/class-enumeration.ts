import { content, sqrtFloor, type Form } from '../math/core'
import { enumerateWells, groupReflectedClasses, primitiveRiverForms, riverPeriod } from '../math/reduction'
import { signed } from './common'

const T = String.raw
const coefficients = (f: Form) => '[' + f.map(signed).join(', ') + ']'
const classCount = (n: number) => n + (n === 1 ? ' class' : ' classes')
const source = 'https://fsw01.bcc.cuny.edu/cormac.osullivan/Research/topographs-revised.pdf'

export function reflectionCount(classes: Form[]) {
  const groups = groupReflectedClasses(classes)
  const pairs = groups.filter(group => group.length === 2)
  const fixed = groups.length - pairs.length
  const links = pairs.map(([f,g]) =>
    `<li><a href="#/equivalence?f=${f.join(',')}&amp;g=${g.join(',')}">${coefficients(f)} and ${coefficients(g)}</a></li>`).join('')
  return `<details class="class-calculation"><summary>Allowing reflections gives ${classCount(groups.length)}</summary>
    <p>Proper equivalence allows changes of basis of determinant +1. Full equivalence also allows determinant −1.
    Every such change is a reflection followed by a proper change of basis, so it suffices to send ${T`$[a,b,c]$ to $[a,-b,c]$`} by replacing ${T`$y$ with $-y$`} and reduce again.</p>
    <p>${pairs.length ? `Reflection fixes ${fixed} of the ${classes.length} proper classes. The following pairs merge. Select a pair to see its change of basis.` :
    'Each proper class is fixed by reflection, so the two counts agree.'}</p>${links ? '<ul>'+links+'</ul>' : ''}</details>`
}

export function wellEnumeration(d: bigint) {
  const rows = enumerateWells(d)
  let proper = 0, wells = 0
  const body = rows.map(({a,candidates}) => {
    if (!candidates.length) return `<tr><th scope="row">${a}</th><td>—</td><td>—</td><td colspan="2">No integral second face value</td></tr>`
    return candidates.map(({m,c,forms}) => {
      const firstCells = `<th scope="row">${a}</th><td>${m}</td><td>${c}</td>`
      if (!forms.length) {
        const reason = c < a ? 'Second face smaller than the first' : 'Common factor '+content([a,m,c])
        return `<tr>${firstCells}<td colspan="2">${reason}</td></tr>`
      }
      proper += forms.length
      wells++
      const well = m === 0n ? `Edge between ${a} and ${c}` : `Vertex with ${a}, ${c}, ${a+c-m}`
      return `<tr>${firstCells}<td>${well}</td><td>${forms.map(coefficients).join(' · ')}</td></tr>`
    }).join('')
  }).join('')
  return T`<details class="class-calculation"><summary>Enumerate the possible wells</summary>
    <p>Every positive definite topograph descends to its unique well. At a vertex well, order the three face values as $A\le B\le F$. The step away from $F$ across the edge between $A$ and $B$ is $m=A+B-F$. It is positive at a vertex well, and $F\ge B$ gives $m\le A$. At an edge well, both end faces have value $F=A+B$, giving $m=0$. <a href="#/proofs/wells">Positive definite forms and wells</a></p>
    <p>In a basis at that edge the form is $[A,t,B]$, where the signed edge label satisfies $|t|=m$. Conversely, for $0<m\le A\le B$, the three outward steps at the vertex with faces $A,B,A+B-m$ are $m,2A-m,2B-m$. All three are positive, so this candidate really is a well.</p>
    <p>From $|D|=4AB-m^2\ge3A^2$ we get $1\le A\le ${rows.length}$ for this discriminant.
    For each such $A$, try every integer $m$ from $0$ to $A$. The table includes every integral $B=(m^2+${-d})/(4A)$.
    Keep the rows with $B\ge A$ and $\gcd(A,m,B)=1$.</p>
    <p>Gauss reduction gives exactly one reduced triple per proper class. On a tie $m=A$ or $A=B$, take $t\ge0$.
    When $0<m<A<B$, the two signs of $t$ give opposite cyclic orders at the well. <a href="${source}#page=19">Reduction and wells, §6.1</a></p>
    <div class="class-table-wrap"><table><caption>Well candidates for discriminant ${signed(d)}</caption>
    <thead><tr><th scope="col">A</th><th scope="col">m</th><th scope="col">B</th><th scope="col">Well or exclusion</th><th scope="col">Proper representatives</th></tr></thead>
    <tbody>${body}</tbody></table></div>
    <p>Counting each well up to reflection gives ${classCount(wells)}. Counting the proper representatives gives $h(${d})=${proper}$.</p></details>`
}

export function riverEnumeration(d: bigint, classes: Form[]) {
  const byMiddle = new Map<bigint, string[]>()
  let count = 0
  for (const [a,b,c] of primitiveRiverForms(d)) {
    if (!byMiddle.has(b)) byMiddle.set(b, [])
    byMiddle.get(b)!.push(`(${a}, ${-c})`)
    count++
  }
  const bound = sqrtFloor(d)
  const rows: string[] = []
  for (let b = -bound; b <= bound; b++) {
    const n = d-b*b
    if (n % 4n !== 0n) continue
    rows.push(`<tr><th scope="row">${signed(b)}</th><td>${n/4n}</td><td>${byMiddle.get(b)?.join(' · ') ?? 'None primitive'}</td></tr>`)
  }
  const periods = classes.map(f => riverPeriod(f).edges)
  const first = periods[0][0].form
  const next = periods[0][1]?.form ?? first
  const s = first[0]+first[1]+first[2]
  const cycles = periods.map(edges =>
    `<li>${edges.map(e=>'<span class="cycle-form">'+coefficients(e.form)+'</span>').join(' → ')} → ${coefficients(edges[0].form)}</li>`).join('')
  return T`<details class="class-calculation"><summary>Enumerate the river edges and cycles</summary>
    <p>At an oriented river edge choose a determinant-one basis $(u,v)$ with $a=f(u)>0>c=f(v)$. Put $k=-c$. Then $D=b^2+4ak$,
    so $|b|\le${bound}$. For each $b$ of the same parity as $D$, factor $(${d}-b^2)/4$ into positive ordered pairs $(a,k)$.
    Keep the pairs with $\gcd(a,b,k)=1$. Each gives the edge triple $[a,b,-k]$.</p>
    <div class="class-table-wrap"><table><caption>Possible oriented edges for discriminant ${d}</caption>
    <thead><tr><th scope="col">b</th><th scope="col">Product ak</th><th scope="col">Primitive pairs (a, k)</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></div>
    <p>To follow the river, read $s=f(u+v)=a+b+c$. If $s>0$, replace $u$ by $u+v$. If $s<0$, replace $v$ by $u+v$.
    Both moves have determinant +1. A nonsquare discriminant rules out $s=0$, and the face $u-v$ determines the unique step back.</p>
    <p>For the first cycle, $${coefficients(first)}$ gives $s=${s}$, so replace $${s>0n?'u':'v'}$ by $u+v$.
    The next edge has coefficients $${coefficients(next)}$.</p>
    <p>Every form of this discriminant reaches a river. Following it visits every oriented river triple in that proper class.
    Starting at another edge rotates the same cycle. <a href="${source}#page=23">River reduction, §6.3</a></p>
    <p>The ${count} primitive edge triples split into ${classes.length} closed ${classes.length===1?'cycle':'cycles'}, giving ${classCount(classes.length)} under proper equivalence.
    Each line repeats its starting triple at the end.</p><ol class="river-cycles">${cycles}</ol></details>`
}

export function splitEnumeration(d: bigint, classes: Form[]) {
  const n = sqrtFloor(d)
  return T`<details class="class-calculation"><summary>Enumerate the pairs of lakes</summary>
    <p>Here $D=${n}^2$. Choose a primitive null vector as the second column of a determinant-one basis.
    The two null lines give opposite signs for the middle coefficient. Use the line giving $+${n}$, so the form is $[a,${n},0]$.</p>
    <p>Adding $k$ times the second column to the first changes $a$ by $k\cdot${n}$. These are all choices of the first column for the fixed second column.
    Thus each proper class has one representative with $0\le a<${n}$. Primitivity requires $\gcd(a,${n})=1$.</p>
    <p>The surviving residues are ${classes.map(f=>f[0]).join(', ')}, giving ${classCount(classes.length)} under proper equivalence.</p></details>`
}
