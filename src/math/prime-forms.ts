import { apply, content, evaluate, inverse, mod, mul, transform, type Form, type Mat, type Vec } from './core'
import { classNumbers, reduceForm } from './reduction'
import { descend, faces, laxVector } from './topology'

export const PRIME_FORM_N_LIMIT = 1250n
export const PRIME_LIMIT = 10000n

function checkN(n: bigint) {
  if (n < 1n || n > PRIME_FORM_N_LIMIT) throw new RangeError(`Choose n between 1 and ${PRIME_FORM_N_LIMIT}.`)
}

function primeDivisors(value: bigint): bigint[] {
  const primes: bigint[] = []
  for (let q = 2n; q * q <= value; q++) {
    if (value % q !== 0n) continue
    primes.push(q)
    while (value % q === 0n) value /= q
  }
  if (value > 1n) primes.push(value)
  return primes
}

interface OddCondition {
  prime: bigint
  square: boolean
}

export interface PrimeGenus {
  forms: Form[]
  twoModulus: bigint
  twoResidues: bigint[]
  oddConditions: OddCondition[]
  modulus: bigint
  residues: bigint[]
}

function oddValuesAtTwo(form: Form) {
  const values = new Set<bigint>()
  for (let x = 0n; x < 8n; x++) {
    for (let y = 0n; y < 8n; y++) {
      const r = mod(evaluate(form, [x, y]), 8n)
      if (r % 2n) values.add(r)
    }
  }
  // An odd 2-adic unit is a square exactly when it is 1 modulo 8.
  // Keep only as many residue bits as this particular form needs.
  const units = [1n, 3n, 5n, 7n]
  for (const modulus of [2n, 4n, 8n]) {
    const residues = [...new Set(units.filter(r => values.has(r)).map(r => r % modulus))]
    if (units.every(r => values.has(r) === residues.includes(r % modulus))) return { modulus, residues }
  }
  throw new Error('Unable to classify the odd residues modulo 8.')
}

/** Group the reduced primitive proper classes by the unit residues they represent locally. */
export function primeClassTable(n: bigint) {
  checkN(n)
  const d = -4n * n
  const { classes, ordinary } = classNumbers(d)
  const exceptional = primeDivisors(2n * n)
  const odd = exceptional.filter(q => q !== 2n).map(prime => {
    const squares = new Set<bigint>()
    for (let i = 1n; i <= prime / 2n; i++) squares.add(i * i % prime)
    return { prime, squares }
  })
  const groups = new Map<string, PrimeGenus>()
  for (const form of classes) {
    const two = oddValuesAtTwo(form)
    // Modulo an odd ramified prime a primitive form has rank one. Its
    // nonzero values have the square class of either nonzero diagonal entry.
    const oddConditions = odd.map(({ prime, squares }) => ({
      prime, square: squares.has(mod(form[0] % prime ? form[0] : form[2], prime)),
    }))
    const key = [two.modulus, two.residues, ...oddConditions.map(c => c.square)].join('|')
    let group = groups.get(key)
    if (!group) {
      const modulus = odd.reduce((m, q) => m * q.prime, two.modulus)
      const residues: bigint[] = []
      for (let r = 1n; r < modulus; r += 2n) {
        if (two.residues.includes(r % two.modulus) && odd.every(({ prime, squares }, i) =>
          r % prime !== 0n && squares.has(r % prime) === oddConditions[i].square)) residues.push(r)
      }
      group = { forms: [], twoModulus: two.modulus, twoResidues: two.residues, oddConditions, modulus, residues }
      groups.set(key, group)
    }
    group.forms.push(form)
  }
  return { d, classNumber: ordinary, groups: [...groups.values()], exceptional }
}

export interface PrimeMatch {
  form: Form
  root: bigint
  candidate: Form
  /** candidate = form ∘ matrix. Its first column represents the prime. */
  matrix: Mat
  vector: Vec
  /** Adjacent superbases in reduced-form coordinates, from the well to the first encounter with the prime face. */
  walk: Mat[]
}

export function primeRepresentations(n: bigint, p: bigint) {
  checkN(n)
  if (p < 2n || p > PRIME_LIMIT || primeDivisors(p)[0] !== p) {
    throw new RangeError(`Enter a prime p between 2 and ${PRIME_LIMIT}.`)
  }
  const roots: bigint[] = []
  const matches: PrimeMatch[] = []
  // Balanced representatives minimize shears. After finding a root, its
  // negative exhausts the other possibility in the prime field.
  for (let t = 0n; 2n * t <= p; t++) {
    if ((t * t + n) % p !== 0n) continue
    roots.push(t)
    if (t !== 0n && 2n * t !== p) roots.push(-t)
    break
  }
  for (const root of roots) {
    const candidate: Form = [p, 2n * root, (root * root + n) / p]
    if (content(candidate) !== 1n) continue
    const well = descend(candidate)
    const reduced = reduceForm(transform(candidate, well.basis))
    if (matches.some(m => m.form.toString() === reduced.form.toString())) continue
    let matrix = inverse(mul(well.basis, reduced.matrix))
    const firstColumn = apply(matrix, [1n, 0n])
    const vector = laxVector(firstColumn)
    // M and −M induce the same change of a quadratic form. Display the
    // orientation whose first column agrees with the chosen face label.
    if (firstColumn[0] !== vector[0] || firstColumn[1] !== vector[1]) {
      matrix = [-matrix[0], -matrix[1], -matrix[2], -matrix[3]]
    }
    const walk: Mat[] = []
    for (const basis of [...well.path].reverse()) {
      walk.push(mul(matrix, basis))
      if (faces(basis).some(([x, y]) => x === 1n && y === 0n)) break
    }
    matches.push({ form: reduced.form, root, candidate, matrix, vector, walk })
  }
  return { roots, matches }
}
