import { describe, expect, it } from 'vitest'
import { renderToString } from 'katex'
import { presets } from '../src/explorer-state'
import { apply, det, discriminant, evaluate, ID, inverse, mul, transform, type Form, type Mat } from '../src/math/core'
import { edgeAt, faces, laxVector, vertexKey } from '../src/math/topology'
import { reduceForm, riverPeriod } from '../src/math/reduction'
import { matrix } from '../src/notation'
import { basisAtFace, radialLayout, radialValues } from '../src/topograph/radial-layout'
import { inlineTeX, landscapeWalk, pathMarks, renderInlineMath } from '../src/study/common'
import { lessons } from '../src/study/lessons'
import { compareTopographs } from '../src/study/equivalence-tool'
import { readingDiagrams, readingExtent } from '../src/study/reading-figures'
import { basisForEdge, edgeDiagramLabels, edgeValues } from '../src/topograph/edge-notation'

function expectTypesetParagraph(paragraph: string) {
  // KaTeX preserves the source TeX in a MathML annotation for copying.
  const markup = renderInlineMath(paragraph).replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/g, '')
  expect(markup, paragraph).not.toMatch(/[$\\]/)
}

describe('growing a picture from a selected face', () => {
  it('keeps the clicked face at the new root and propagates exact values beyond the old frontier', () => {
    let basis: Mat = ID
    const form: Form = [3n, 7n, -2n]
    for (let step = 0; step < 5; step++) {
      const old = radialLayout(basis, 3)
      const frontier = old.regions[old.regions.length-1]
      basis = basisAtFace(frontier.vector, old)
      expect(det(basis)).toBe(1n)
      expect(faces(basis)).toContainEqual(frontier.vector)
      const enlarged = radialLayout(basis, 3)
      const known = new Set(old.regions.map(r => String(r.vector)))
      expect(enlarged.regions.some(r => !known.has(String(r.vector)))).toBe(true)
      const { values } = radialValues(form, enlarged)
      for (const { vector } of enlarged.regions) {
        expect(values.get(String(vector))).toBe(evaluate(form, vector))
      }
    }
  })

  it('can open a primitive direction without loading its previous neighborhood', () => {
    for (const v of [[0n,1n], [1n,-4n], [29718n,3805n]] as const) {
      const basis = basisAtFace(v)
      expect(det(basis)).toBe(1n)
      expect(faces(basis)).toContainEqual(v)
    }
  })
})

describe('illustrated proofs', () => {
  it('keeps adjacent punctuation with inline math in authored and calculated prose', () => {
    const markup = 'Use ($v$), then <em>evaluate</em> ' + inlineTeX('a+b=c') + '.'
    expect(renderInlineMath(markup)).toBe(
      'Use ' + renderToString(String.raw`\text{(}v\text{),}`) +
      ' then <em>evaluate</em> ' + renderToString(String.raw`a+b=c\text{.}`),
    )
  })

  it('reads C to D in the same signed basis in the lesson, reflected panels, and explorer', () => {
    for (const form of [[2n,-3n,5n],[0n,0n,0n],[1n,2n,-1n]] as const) {
      const [original,reflected] = readingDiagrams(form,{title:'',text:'',tex:'',
        labelBasis:ID,compareInBasis:[1n,2n,0n,-1n]})
      const labels = edgeDiagramLabels(form,ID)
      expect(edgeDiagramLabels(reflected.form,reflected.labelBasis!).map(l=>l.text)).toEqual(labels.map(l=>l.text))
      expect(original.labelBasis).toEqual(basisForEdge(ID,2))
      for (const side of [0,1,2] as const) {
        const basis = basisForEdge(ID,side)
        const {A,B,C,D,t} = edgeValues(transform(form,basis))
        const named = edgeDiagramLabels(form,basis)
        expect(named.slice(0,4).map(label => label.at.kind === 'face' && evaluate(form,label.at.vector))).toEqual([A,B,C,D])
        expect(D-A-B).toBe(t)
        expect(A+B-C).toBe(t)
        expect(t*t-4n*A*B).toBe(discriminant(form))
      }
    }
  })
  it('typesets every worked step and covers its selected object from home or offers a distant detail', () => {
    const examples: Form[] = [...presets.map(p => p.form), [0n,0n,0n]]
    for (const lesson of lessons) {
      const forms = [lesson.form, ...(lesson.accepts ? examples.filter(lesson.accepts) : [])]
      const parameters = lesson.slug === 'two-squares' ? [5,13,17,29,37,41,53,61,73,89,97] :
        lesson.slug === 'unbounded' ? [1,2,3,4,5,6,7,8] : [4]
      for (const form of forms) for (const parameter of parameters) {
        for (const frame of [...lesson.frames(form,parameter), ...(lesson.proof?.(form) ?? [])]) {
          expect(renderToString(frame.tex)).toContain('class="katex"')
          for (const paragraph of [...frame.text.split('\n\n'), ...(frame.detail?.paragraphs ?? [])]) {
            expectTypesetParagraph(paragraph)
          }
          const diagrams = readingDiagrams(form,frame,lesson.labelHomeEdge)
          for (const diagram of diagrams) {
            const {depth,distant} = readingExtent(diagram)
            const patch = radialLayout(ID,depth)
            if (diagram.select && diagram.select !== distant) {
              const selected = diagram.select
              if (selected.kind === 'face') expect(patch.regions.map(r=>r.vector)).toContainEqual(selected.vector)
              if (selected.kind === 'vertex') expect(patch.nodes.map(n=>vertexKey(n.basis))).toContain(vertexKey(selected.basis))
              if (selected.kind === 'edge') {
                const key = (basis:Mat,side:number) => faces(basis).filter((_,i)=>i!==side).map(String).sort().join('/')
                expect(patch.edges.map(e=>key(e.start.basis,e.side))).toContain(key(selected.basis,selected.side))
              }
            }
          }
          if (frame.compareInBasis) {
            const [original, changed] = diagrams
            for (const {vector} of radialLayout(ID,readingExtent(changed).depth).regions) {
              const oldVector = laxVector(apply(frame.compareInBasis,vector))
              expect(evaluate(original.form,oldVector)).toBe(evaluate(changed.form,vector))
            }
          }
        }
      }
    }
  })

  it('has unique reading routes and typesets the mathematics in introductions, results and definitions', () => {
    const slugs = lessons.map(lesson => lesson.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const lesson of lessons) {
      const prose = [...lesson.bigIdea, ...(lesson.definitions ?? []).flatMap(group => group.entries.map(([, meaning]) => meaning))]
      if (lesson.result) prose.push(lesson.result.statement)
      for (const paragraph of prose) expectTypesetParagraph(paragraph)
    }
  })

  it('labels the current edge on each step around a face', () => {
    const lesson = lessons.find(l=>l.slug==='face-rule')!
    for (const form of [lesson.form,[1n,-3n,2n],[0n,5n,0n]] as const) {
      for (const [i,frame] of lesson.frames(form,0).entries()) {
        const n = BigInt(i)
        const basis:Mat = [1n,n,0n,1n]
        expect(frame.select).toEqual({kind:'edge',basis,side:2})
        expect(frame.labelBasis).toEqual(basis)
        expect(transform(form,frame.labelBasis!)).toEqual([form[0],form[1]+2n*n*form[0],evaluate(form,[n,1n])])
      }
    }
  })

  it('reads each Chapter 13 arrow from the marked face, including a largest face below the sum and a level edge', () => {
    const chapter = lessons.find(lesson => lesson.slug === 'vertex-rule')!
    for (const form of [[2n,-1n,3n],[1n,0n,1n],[1n,1n,1n],[1n,0n,-2n]] as const) {
      for (const frame of chapter.frames(form,0)) {
        const selected = frame.select
        if (selected?.kind !== 'edge') throw new Error('Expected the edge opposite the marked face')
        const { arrow, endFaces } = edgeAt(form,selected.basis,selected.side)
        expect(frame.marks).toEqual([{kind:'face',vector:endFaces[0]}])
        const faceName = ['A','B','D'][selected.side]
        const direction = arrow === 'none' ? 'has no arrow' :
          (arrow === 'in' ? 'points toward ' : 'points away from ') + inlineTeX(faceName)
        expect(frame.text).toContain(direction)
      }
    }
  })

  it('labels the two smallest well faces A and B and reads t outward from C in Chapter 18', () => {
    const chapter = lessons.find(lesson => lesson.slug === 'discriminant')!
    for (const [form,expected] of [
      [[2n,2n,3n],[2n,3n,3n,2n]],
      [[1n,0n,5n],[1n,5n,6n,0n]],
      [[1n,1n,1n],[1n,1n,1n,1n]],
      [transform([2n,-1n,5n],[1n,3n,0n,1n]),[2n,5n,6n,1n]],
    ] as const) {
      const frame = chapter.frames(form,0)[0]
      if (!frame.labelBasis || frame.select?.kind !== 'edge') throw new Error('Expected a labeled well edge')
      const {A,B,C,t} = edgeValues(transform(form,frame.labelBasis))
      expect([A,B,C,t]).toEqual(expected)
      const {endFaces,sideFaces,signedLabel} = edgeAt(form,frame.select.basis,frame.select.side)
      expect(evaluate(form,endFaces[0])).toBe(C)
      expect(signedLabel).toBe(t)
      expect(frame.marks).toEqual(expect.arrayContaining(sideFaces.map(vector=>({kind:'face',vector}))))
    }
  })

  it('walks each Euclidean subtraction and the last boundary edge back to the home basis', () => {
    const lesson = lessons.find(l => l.slug === 'connected')!
    const slides = lesson.frames(lesson.form,0)
    const vertices = slides.slice(0,-1).map(slide => {
      if (slide.select?.kind !== 'vertex') throw new Error('Expected a vertex on the walk')
      return faces(slide.select.basis)
    })
    expect(vertices[0]).toContainEqual([5n,7n])
    const exposed = [[1n,1n],[1n,2n],[0n,1n],[1n,0n]]
    for (const [i,vector] of exposed.entries()) {
      const before = vertices[i].map(String)
      const after = vertices[i+1].map(String)
      const shared = before.filter(v => after.includes(v)).sort()
      const edge = slides[i+1].marks?.find(mark => mark.kind === 'edge')
      if (edge?.kind !== 'edge') throw new Error('Expected the crossed edge')
      expect(faces(edge.basis).filter((_,side) => side !== edge.side).map(String).sort()).toEqual(shared)
      expect(after.filter(v => !before.includes(v))).toEqual([String(vector)])
      expect(slides[i+1].marks).toContainEqual({kind:'face',vector})
    }
    expect(vertices.at(-1)).toEqual(faces(ID))
    expect(slides.at(-1)?.select).toEqual({kind:'edge',basis:ID,side:2})
  })

  it('preserves the highlighted value when the coordinates of the preface face change', () => {
    const preface = lessons.find(lesson => lesson.slug === 'preface')!
    const comparison = preface.frames(preface.form, 0)[2]
    const [first,changed] = readingDiagrams(preface.form,comparison)
    expect(changed.form).toEqual([1n,2n,2n])
    for (const [frame,vector] of [[first,[2n,1n]],[changed,[1n,1n]]] as const) {
      expect(frame.select).toEqual({kind:'face',vector})
      expect(evaluate(frame.form,vector)).toBe(5n)
    }
  })

  it('distinguishes the two coordinate superbases from the matched superbase in Chapter 1', () => {
    const lesson = lessons.find(l=>l.slug==='matrices')!
    const [f,g] = readingDiagrams(lesson.form,lesson.frames(lesson.form,0)[1])
    expect([f,g].map(diagram => readingExtent(diagram).depth)).toEqual([4,4])
    expect(faces(ID).map(v=>evaluate(f.form,v))).toEqual([1n,1n,3n])
    expect(faces(ID).map(v=>evaluate(g.form,v))).toEqual([1n,3n,7n])
    expect(f.select).toEqual({kind:'vertex',basis:[1n,1n,0n,1n]})
    expect(g.select).toEqual({kind:'vertex',basis:ID})
  })

  it('reconstructs the Chapter 7 form from labels in a nonstandard basis and returns to standard coordinates', () => {
    const lesson = lessons.find(l=>l.slug==='reconstruction')!
    const f: Form = [2n,-3n,5n]
    const [home,choose,read,restore] = lesson.frames(f,0)
    const [original,changed] = readingDiagrams(f,choose,lesson.labelHomeEdge)
    expect(home.tex).toContain('A&=f(1,0)=a=2')
    expect(home.tex).toContain('B&=f(0,1)=c=5')
    expect(home.tex).toContain('D&=f(1,1)=a+b+c=4')
    expect(home.tex).toContain('t&=D-A-B=b=-3')
    expect(home.marks).toEqual(faces(ID).map(vector=>({kind:'face',vector})))
    expect(original.labelBasis).toEqual([1n,1n,0n,1n])
    expect(changed.labelBasis).toEqual(ID)
    expect(changed.form).toEqual([2n,1n,4n])
    expect(read.tex).toContain('g=f\\circ M=[2,1,4]')
    expect(restore.tex).toContain('f=[A,t-2A,A-t+B]=[2,-3,5]')
  })

  it('preserves the marked side of an edge when a comparison reverses orientation', () => {
    const [oldView,newView] = readingDiagrams([2n,1n,3n], {
      title:'Reflection', text:'', tex:'', compareInBasis:[1n,0n,0n,-1n],
      select:{kind:'edge',basis:ID,side:0}, marks:[{kind:'face',vector:[1n,1n]}],
    })
    expect(newView.form).toEqual([2n,-1n,3n])
    expect(newView.select).toEqual({kind:'edge',basis:[0n,1n,-1n,0n],side:1})
    expect(newView.marks).toEqual([{kind:'face',vector:[1n,-1n]}])
    if (oldView.select?.kind !== 'edge' || newView.select?.kind !== 'edge') throw new Error('Expected two selected edges')
    const [a,b,c] = faces(oldView.select.basis).map(v => evaluate(oldView.form,v))
    expect(faces(newView.select.basis).map(v => evaluate(newView.form,v))).toEqual([b,a,c])
  })

  it('recovers the Chapter 8 equivalence from both matched bases in the correct order', () => {
    const lesson = lessons.find(l=>l.slug==='equivalence')!
    const [home,reflection] = lesson.frames(lesson.form,0)
    const general = lesson.proof!(lesson.form)[1]
    for (const [frame,sign] of [[home,1n],[reflection,-1n],[general,1n]] as const) {
      const [left,right] = readingDiagrams(lesson.form,frame)
      const U=left.labelBasis!, V=right.labelBasis!
      const M=mul(U,inverse(V))
      expect(transform(left.form,U)).toEqual(transform(right.form,V))
      expect(transform(left.form,M)).toEqual(right.form)
      expect(det(M)).toBe(sign)
      if (frame===general) {
        expect(V).not.toEqual(ID)
        expect(mul(inverse(V),U)).not.toEqual(M)
      } else {
        expect(V).toEqual(ID)
      }
    }
  })

  it('shows three distinct unit faces versus one in the chapter following equivalence', () => {
    const lesson = lessons[lessons.findIndex(l=>l.slug==='equivalence')+1]
    expect(lesson.slug).toBe('same-values')
    const [frame,three] = lesson.frames(lesson.form,0)
    const diagrams = readingDiagrams(lesson.form,frame)
    expect(diagrams.map(d=>discriminant(d.form))).toEqual([-3n,-12n])
    expect(diagrams.map(d=>d.marks?.map(mark=>{
      if (mark.kind!=='face') throw new Error('Expected a highlighted face')
      expect(evaluate(d.form,mark.vector)).toBe(1n)
      return String(mark.vector)
    }).sort())).toEqual([['0,1','1,-1','1,0'],['1,0']])
    for (const diagram of readingDiagrams(lesson.form,three)) {
      for (const mark of diagram.marks!) {
        if (mark.kind!=='face') throw new Error('Expected a highlighted face')
        expect(evaluate(diagram.form,mark.vector)).toBe(3n)
      }
    }
  })

  it('uses a discriminant −4 basis whose first column represents each displayed prime', () => {
    const lesson = lessons.find(l => l.slug === 'two-squares')!
    for (const p of [5,13,29,97]) {
      const [root,,conclusion] = lesson.frames(lesson.form,p)
      expect(discriminant(root.form!)).toBe(-4n)
      const [x,,y] = conclusion.focus!
      expect(x*x+y*y).toBe(BigInt(p))
    }
  })

  it('shows every possible river triple at discriminant 8 before walking their period', () => {
    const chapter = lessons.find(l=>l.slug==='river-labels')!
    const diagrams = chapter.frames(chapter.form,0).slice(1).flatMap(frame=>readingDiagrams(chapter.form,frame))
    const candidates = diagrams.map(({form,labelBasis}) => transform(form,labelBasis!))
    expect(candidates.every(([A,t,B])=>A>0n && B<0n && t*t-4n*A*B===8n)).toBe(true)
    const walked = riverPeriod(chapter.form).edges.map(e=>String(e.form)).sort()
    expect(candidates.map(String).sort()).toEqual(walked)
  })

  it('shows each river edge through the first repeated labels on a distinct final edge', () => {
    const lesson = lessons.find(l=>l.slug==='rivers')!
    for (const f of [lesson.form,[1n,4n,2n],[1n,0n,-61n]] as const) {
      const frames = lesson.frames(f,0)
      const {edges,automorph} = riverPeriod(f)
      const bases = frames.map(frame=>{
        if (frame.select?.kind !== 'edge') throw new Error('Expected a selected river edge')
        return frame.select.basis
      })
      expect(bases.slice(0,-1)).toEqual(edges.map(e=>e.matrix))
      expect(bases.at(-1)).toEqual(mul(automorph,bases[0]))
      expect(new Set(bases.map(b=>faces(b).slice(0,2).join('/'))).size).toBe(frames.length)
      const final = frames.at(-1)!
      expect(final.tex).toContain(matrix(automorph))
      expect(transform(f,automorph)).toEqual(f)
      const [original,local] = readingDiagrams(f,final)
      expect(transform(original.form,original.labelBasis!)).toEqual(transform(f,bases.at(-1)!))
      expect(transform(local.form,local.labelBasis!)).toEqual(edges[0].form)
      expect(local.select).toEqual({kind:'edge',basis:ID,side:2})
    }
  })

  it('reaches the first new Pell solution before its home triple returns', () => {
    const lesson = lessons.find(l=>l.slug==='pell')!
    for (const [N,expected] of [[2n,[3n,2n]],[3n,[2n,1n]],[61n,[1766319049n,226153980n]]] as const) {
      const f:Form = [1n,0n,-N]
      const [,arrival,first,second] = lesson.frames(f,0)
      const firstNewFace = riverPeriod(f).edges.find(({form,matrix})=>form[0]===1n && matrix[2]!==0n)!
      expect(arrival.compareInBasis).toEqual(firstNewFace.matrix)
      expect(apply(firstNewFace.matrix,[1n,0n])).toEqual(expected)
      expect(firstNewFace.form[1]).toBeLessThan(0n)
      const M = first.compareInBasis!
      expect(transform(f,M)).toEqual(f)
      expect(apply(M,[1n,0n])).toEqual(expected)
      expect(second.compareInBasis).toEqual(mul(M,M))
      for (const frame of [arrival,first,second]) {
        expect(frame.form).toEqual(f)
        const v = apply(frame.compareInBasis!,[1n,0n])
        expect(evaluate(f,v)).toBe(1n)
        expect(frame.tex).toContain(String(v[0]))
      }
    }
  })

  it('aligns two equivalent periodic rivers at the same oriented edge', () => {
    for (const form of [[1n,0n,-2n], [1n,4n,2n], [-2n,0n,1n]] as const) {
      const walk = landscapeWalk(form)
      const end = walk.path[walk.path.length-1]
      expect(walk.mark.kind).toBe('river')
      expect(transform(form,end)).toEqual(reduceForm([1n,0n,-2n]).form)
      expect(walk.path[0]).toEqual(ID)
    }
  })

  it('reads the reducible normal form from the lake at the end of the illustrated walk', () => {
    const start = lessons.findIndex(l=>l.slug==='river-at-a-lake')
    const [shore,walk,classification] = lessons.slice(start,start+3)
    expect([shore.slug,walk.slug,classification.slug]).toEqual(['river-at-a-lake','reducible','reducible-classes'])
    for (const f of [walk.form,[1n,0n,-1n],[6n,2n,-4n],[0n,-4n,0n]] as const) {
      const frames = walk.frames(f,0)
      const normal = classification.frames(f,0)[0].compareInBasis!
      const [a,n,c] = transform(f,normal)
      expect(c).toBe(0n)
      expect(det(normal)).toBe(1n)
      if (a===0n) {
        expect(frames).toHaveLength(1)
        expect(frames[0].marks?.map(mark=>mark.kind==='face' && evaluate(f,mark.vector))).toEqual([0n,0n])
        continue
      }
      const triples = frames.slice(1).map(frame=>transform(f,frame.labelBasis!))
      const [A,t,B] = triples[0]
      expect(A+B-t).toBe(0n)
      expect(triples.at(-1)).toEqual([a,n-2n*a,a-n])
      expect(new Set(triples.map(String)).size).toBe(triples.length)
      expect(frames.at(-1)!.marks).toContainEqual({kind:'face',vector:laxVector(apply(normal,[0n,1n]))})
    }
    const reflection = classification.frames(classification.form,0).at(-1)!
    expect(det(reflection.compareInBasis!)).toBe(-1n)
    expect(transform(reflection.form!,reflection.compareInBasis!)).toEqual([3n,5n,0n])
  })

  it('joins both home walks at the same feature under the actual matrix witness', () => {
    const pairs: [Form,Form][] = [
      [[1n,4n,5n],[2n,6n,5n]], [[2n,1n,3n],[2n,-1n,3n]],
      [[2n,4n,2n],[2n,0n,0n]], [[-2n,-4n,-2n],[-2n,0n,0n]],
      [[3n,16n,21n],[1n,2n,0n]], [[0n,-3n,0n],[0n,3n,0n]],
      [[1n,4n,2n],[1n,0n,-2n]], [[0n,0n,0n],[0n,0n,0n]],
    ]
    for (const [f,g] of pairs) {
      const {legs,match,meeting,last}=compareTopographs(f,g)
      const M=match.matrix!
      expect(transform(f,M)).toEqual(g)
      const [left,right]=legs
      expect(transform(f,left.basis)).toEqual(transform(g,right.basis))
      expect(last-meeting).toBe(right.path.length-1)
      for (const leg of legs) {
        expect(vertexKey(leg.path[0])).toBe(vertexKey(ID))
        expect(pathMarks(leg.path)).toHaveLength(leg.path.length-1)
        expect(leg.simplest).toEqual(reduceForm(leg.form).form)
      }
      const vectors=(leg:typeof left)=>{
        const s=leg.feature
        return s.kind==='face'?[s.vector]:faces(s.basis).filter((_,i)=>s.kind==='vertex'||i!==s.side)
      }
      expect(vectors(right).map(v=>laxVector(apply(M,v)).join()).sort()).toEqual(vectors(left).map(v=>v.join()).sort())
    }
    const split=compareTopographs([3n,16n,21n],[1n,2n,0n])
    expect(split.legs[0].simplest).toEqual([1n,2n,0n])
    const different=compareTopographs([1n,0n,5n],[2n,2n,3n])
    expect(different.match.kind).toBe('none')
    expect(different.legs[0].simplest).not.toEqual(different.legs[1].simplest)
  })

  it('walks by adjacent vertices all the way to a zero face of a split form', () => {
    const form: Form = [3n, 16n, 21n]
    const walk = landscapeWalk(form)
    expect(walk.mark.kind).toBe('lake')
    expect(walk.path.length).toBeGreaterThan(1)
    expect(pathMarks(walk.path)).toHaveLength(walk.path.length-1)
    expect(faces(walk.path[walk.path.length-1]).some(v=>evaluate(form,v)===0n)).toBe(true)
  })
})
