# A style guide for mathematical sites

Give the reader a mathematical object to examine, a question about it, and a calculation they can repeat. In The Topograph, a face gives a value, an edge encodes a change, and the reader can move outward to see that change again.

## Color and appearance

[series.css](../src/series.css) is the source of the light and dark palettes. Use its variables in HTML, SVG, and native controls.

| Role | Variable | Light | Dark |
| --- | --- | --- | --- |
| Paper | `--paper` | #FFFFFF | #0F1217 |
| Main text and strokes | `--ink` | #10131A | #F3EEE8 |
| Supporting text | `--muted` | #535964 | #B8BEC6 |
| Selection and primary action | `--red` | #C1121F | #FF8891 |
| Primary action text | `--button-ink` | #FFFFFF | #201013 |
| Links and rivers | `--blue` | #0B4F8A | #85BDE9 |
| Lakes | `--water` | #C7E4FA | #213F59 |
| Lake-shore edges | `--shore` | #00646B | #7DDADC |
| Positive faces | `--face-positive` | #F8F1DF | #2A271E |
| Negative faces | `--face-negative` | #E8DEF1 | #362E43 |
| Well rim and label | `--well` | #764700 | #FFE298 |
| Well fill | `--well-fill` | #FFBF35 | #FABB37 |
| Walks and marked objects | `--diagram-mark` | #13654B | #7CD9AD |
| Figure surface | `--field` | #FCFBF9 | #14191E |
| Rules | `--rule` | #D7D8D7 | #393E44 |
| Figure and control borders | `--field-rule` | #C7C9CC | #49515B |

On a topograph, read the sign from the face value and use its tint to find other faces of the same sign. Give a lake a blue fill. On a nonzero form, draw a solid teal line along each edge that borders a lake, including an edge shared by two lakes. Give a river a solid blue line and a well a gold disc with a contrasting rim and central dot. Trace a walk with green dashes along its edges. Draw a solid red outline around the current selection. Place a key beneath each diagram or group of diagrams with the symbols present in that view.

Use a filled arrowhead pointing toward the larger end value. On a highlighted edge or face boundary, match the arrowhead to the highlight and outline it in the diagram’s background color. Leave room beside the arrowhead for the edge label.

Follow the system theme by default. A moon button switches to dark mode and a sun button switches to light mode. Remember an override in the browser. Switching back to the system’s current theme resumes automatic updates.

## Type, figures, and navigation

Set prose in locally bundled Literata and equations in KaTeX. Aim for about 60 characters per line in sustained reading. Give large diagrams more room. Use sentence-case headings that name a mathematical object or pose a question.

Place the first example beside the idea it explains. Keep vector labels attached to face values. Write lax primitive vectors as columns with a single ± applying to the entire column. Show signed representatives when a matrix calculation requires a particular choice of basis.

Use the same notation whenever a chapter or tool names the faces around an edge. For signed basis columns \(u,v\), write \(A=f(u)\), \(B=f(v)\), \(C=f(u-v)\), and \(D=f(u+v)\). Read from \(C\) to \(D\). The progression \(C,A+B,D\) has signed step \(t=D-A-B=A+B-C\). For the matrix \(M=(u\ v)\), write \(g=f\circ M=[A,t,B]\). Recover the standard-coordinate form as \(f=g\circ M^{-1}\). At the sum vertex the three face values are \(A,B,D\). An outward crossing from that vertex toward \(C\) has step \(-t\). Use \(D(f)\) for the discriminant wherever \(D\) also denotes a face.

For an edge with end values 1 and 3, show the two side faces of value 1. Their sum supplies the missing middle term of the progression 1, 2, 3. Let the reader select the edge or step through that calculation.

Keep the site title linked to its introduction and identify the current destination. Give interactive figures labeled keyboard controls, visible focus, and a reduced-motion mode. In a long proof, give each step a short caption and allow the reader to go back.

## Start another site

1. Copy [series.css](../src/series.css), the [early appearance script](../public/appearance.js), and the [theme controller](../src/appearance.ts). Install `@fontsource-variable/literata` and retain its license. Install `katex` and import its bundled stylesheet for equations.
2. Copy the `data-appearance` button and its icons into the masthead. Load the public script before styles and import the controller in the page entry. The controller keeps the tooltip and accessible name in sync with the action. [Theme markup](../index.html)
3. Choose a first figure, a worked input, and a meaningful change the reader can make. Check it with keyboard, touch, both themes, and a shared deep link.

Trace Formulas pairs mathematical reading with clear chapter orientation. The Circulant Hadamard site develops one example into a navigable proof. [Trace Formulas](https://stevenecreech.github.io/TraceFormulas/) · [Circulant Hadamard](https://tomasortega.net/circulant-Hadamard/)
