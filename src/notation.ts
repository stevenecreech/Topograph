import type { Mat, Vec } from './math/core'

/** The sign belongs to the whole column. Basis matrices use signed representatives. */
export function column([x,y]: Vec, lax = true) {
  return (lax ? '\\pm' : '') + `\\begin{pmatrix}${x}\\\\${y}\\end{pmatrix}`
}
export function matrix([a,b,c,d]: Mat) {
  return `\\begin{pmatrix}${a}&${b}\\\\${c}&${d}\\end{pmatrix}`
}
