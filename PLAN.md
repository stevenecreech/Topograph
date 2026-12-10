# The Topograph

Build a static teaching site for Conway’s topograph in six reviewable milestones. Each milestone ends with a passing Vitest suite and a pause for review.

## Pages

| Route | Live figure and reader activity |
| --- | --- |
| `#/` | Pan the topograph of the sum of two squares, then choose Learn, Explore or Tools. |
| `#/explore` | Change the form, inspect faces, edges and superbases, move the focus, and compare radial, river and Farey disk layouts. |
| `#/proofs/:chapter` | Read the illustrated course, step through a proof or worked example, and follow the highlighted faces and edges. |
| `#/representations` | Locate primitive faces and imprimitive representations, browse values through a bound, and compare with a discriminant. |
| `#/equivalence` | Follow the two home vertices through a shared feature, inspect the change of basis, and explore each diagram independently. |
| `#/simplest` | Find a proper representative for one form and its determinant-one change of basis. |
| `#/pell` | Walk a river period, read its turns, and verify its Pell solution and automorph. |
| `#/class` | Enumerate primitive classes and inspect their wells or river cycles. |
| `#/primes` | Group the classes of discriminant −4n by local conditions and trace a prime to a representing face. |
| `#/about` | Read the mathematical conventions, references, and examples of links to saved views. |

## Modules

- `src/math/core.ts` supplies exact integer arithmetic, form evaluation and integral basis changes. Forms use tuples `[a,b,c]`, vectors use `[x,y]`, and matrices use row-major tuples `[p,q,r,s]` with basis vectors as columns. All entries are bigint.
- `src/math/topology.ts` supplies lax primitive vectors, oriented superbases, adjacency, face addresses, edge and vertex rules, and descent to a well, lake or river.
- `src/math/reduction.ts` supplies canonical representatives with basis-change witnesses, river cycles, proper and improper equivalence, and class enumeration.
- `src/math/pell.ts` and `src/math/representations.ts` supply exact Pell solutions, automorphs, and finite representation searches. Infinite families need orbit representatives or a family description.
- `src/topograph/` caches radial geometry around a focus and draws selectable SVG faces, edges, labels and landmarks. Its camera handles pointer, keyboard and touch input.
- `src/explorer-state.ts` parses exact forms and shareable hash parameters. `src/main.ts` connects the home figure and explorer controls to the renderer. `src/inspector.ts` typesets the selected object's arithmetic with KaTeX.

## Milestones and review points

1. **Mathematical foundation.** Set up Vite, TypeScript, KaTeX and Vitest. Implement the DOM-free math modules. Check local identities on 10,000 examples, uniqueness in the primitive-vector box, climbing, square and singular normal forms, class counts against independent enumerations, Pell fixtures, representation counts and 1,000 equivalence witnesses. Verify the static build.
2. **Radial explorer.** Build the home figure and explorer with editable forms, pan and zoom, selection, highlights, depth, labels, presets and shareable hash state.
3. **Proofs 1–6.** Animate primitive-vector navigation, the edge progression, face and vertex rules, climbing and wells. Distinguish hypotheses and boundary cases when a reader changes the form.
4. **Rivers and Pell.** Add the horizontal river layout, proofs 7–12, period playback and the Pell tool.
5. **Representations and equivalence.** Visualize finite search regions and families of solutions. Show reductions, orientation, ambiguity and verified matrices.
6. **Class numbers and polish.** Add class browsing and thumbnails, the Farey disk, and About. Check phone layouts, keyboard operation, dark mode, reduced motion and performance at depth eight. Build with relative asset paths for GitHub Pages.

## Mathematical checks for the text and figures

The face rule gives a progression of **signed** boundary labels. The displayed magnitudes can turn around at zero. In an indefinite form, a finite search modulo automorphisms can describe infinitely many faces. The zero form needs its own treatment because every primitive face is a lake. The implementation and proof captions must preserve these distinctions.

Adjacent lakes such as the two axes of `xy` have zero river edges between them. Multiplying a form by a nonzero integer preserves its automorphisms, so the shortest river translation uses the discriminant of its primitive part. The lengths of consecutive left and right runs give continued-fraction digits up to cyclic rotation. An odd digit period appears twice during one oriented river period. [Topographs for binary quadratic forms and class numbers](https://arxiv.org/abs/2408.14405)

## Review the mathematical foundation

Milestone one completed with 41 tests, including independent enumeration of negative discriminants through −1000 and nonsquare positive discriminants through 500. The compiled module reproduces both the river translation for `x² − 61y²` and the four primitive classes at discriminant −84.

From a fresh checkout, install the locked dependencies with `npm ci`. Run `npm run dev` and open the local address printed by Vite. Run `npm test` for the test suite and `npm run build` for the type check and static output in `dist/`. The build also produces an importable math module.

For example, this prints the fundamental solution of the negative Pell equation for 61 and the four lax primitive vectors where the sum of two squares equals 25.

```sh
node --input-type=module <<'JS'
import { pell, representations } from './dist/assets/math.js'
console.log(pell(61n, -1))
console.log(representations([1n, 0n, 1n], 25n).primitive)
JS
```

## Review the radial explorer

The home figure opens on the double well of the sum of two squares. Choose **River** or **Lakes** to compare landscapes. In the explorer, select one of the eleven presets or enter coefficients or a polynomial. A face reveals its vector and address, an edge reveals its change of basis, and a vertex recentres the drawing and shows its three arrow calculations.

Copy the address after changing the form, focus, depth, labels, selection, or camera. For example, `#/explore?f=1,0,-2` opens the river of the Pell form for 2. Keyboard users can focus the figure to pan with the arrow keys, then Tab to an object and use the arrows and Enter to inspect it. Selecting a face also places its label at the center and grows the neighboring branches with the arithmetic progression rule.

## Read and calculate

**Read** opens a question-led preface and 30 short illustrated chapters. The course goes from forms and lattice bases through local rules and reduction to rivers, Pell’s equation, and primes of the form x² + ny². The rule chapters have shareable proof and example modes. **Tools** compares two forms, reduces a single form to its simplest representative, tests representation by a given form, enumerates primitive classes at a discriminant, and classifies primes represented by forms of discriminant −4n. Each proof step, pair of forms, target integer, and class page has a shareable URL. The tools accept coefficient magnitudes through 1,000, discriminant magnitudes through 5,000, and target magnitudes through 10,000.

The [style guide for authors](docs/STYLE_GUIDE.md) documents the shared appearance controls, palettes, typography, and mathematical notation.
