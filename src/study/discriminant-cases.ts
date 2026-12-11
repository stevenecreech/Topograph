import { T, face, pell, type Lesson } from './lesson'

export const semidefiniteCriterion: Lesson = {
  slug:'semidefinite-discriminant',title:'Semidefinite forms and the discriminant',form:[2n,4n,2n],
  bigIdea:[
    T`A <dfn>positive semidefinite</dfn> form takes only nonnegative values on real vectors. A <dfn>negative semidefinite</dfn> form takes only nonpositive values. What happens when such a form vanishes at a nonzero vector?`,
  ],
  result:{
    title:'Discriminant criterion',
    statement:T`A nonzero integral form is semidefinite and vanishes at a nonzero vector exactly when $D(f)=0$. Its zeros then form one rational line. The zero form is both positive and negative semidefinite and vanishes everywhere.`,
  },
  frames:()=>[
    {title:'Find the line of zeros',text:T`The form is twice a square, so all its values are nonnegative. It vanishes precisely on the line $x+y=0$. The highlighted face represents the primitive direction of that line.`,
      tex:T`f(x,y)=2(x+y)^2,\qquad D(f)=4^2-4\cdot2\cdot2=0`,select:face([1n,-1n])},
    {title:'Change the sign',text:T`The two diagrams show $f$ and $g=-f$. On the marked coordinate face the value changes from $2$ to $-2$. Both forms vanish on the same line.`,
      tex:T`g(x,y)=-2(x+y)^2,\qquad D(g)=0`,marks:[face([1n,0n])],
      compareWith:{form:[-2n,-4n,-2n],marks:[face([1n,0n])]}},
  ],
  proof:()=>[
    {title:'A zero discriminant gives a multiple of a square',text:T`If $D(f)=0$ and $a\ne0$, completing the square gives the identity below. The sign away from $2ax+by=0$ is the sign of $a$. If $a=0$, then $b=0$ and the nonzero form is $cy^2$, with zero line $y=0$.`,
      tex:T`4af(x,y)=(2ax+by)^2`,select:face([1n,-1n])},
    {title:'Use the sign and the zero',text:T`Suppose $a\ne0$. The two values below cannot have opposite signs, so $D(f)\le0$. Since $f$ vanishes at a nonzero vector, the <a href="#/proofs/definiteness">definiteness criterion</a> rules out $D(f)<0$. If $a=0$, then $f(x,1)=bx+c$ takes both signs unless $b=0$, which again gives $D(f)=0$.`,
      tex:T`f(1,0)=a,\qquad f(-b,2a)=-aD(f)`,marks:[face([1n,0n]),face([1n,-1n])]},
  ],
}

export const reducibilityCriterion: Lesson = {
  slug:'reducibility',title:'Reducible forms and the discriminant',form:[1n,1n,-2n],
  bigIdea:[
    T`A nonzero quadratic form is <dfn>reducible over $\mathbb Q$</dfn> if it is a product of two linear forms with rational coefficients. Each factor gives a line on which the form vanishes.`,
  ],
  result:{
    title:'Discriminant criterion',
    statement:T`An integral form $f\ne0$ is reducible over $\mathbb Q$ exactly when $D(f)$ is a perfect square. A positive square gives two distinct rational zero lines. A zero discriminant gives a repeated line.`,
  },
  frames:()=>[
    {title:'Read a direction from each factor',text:T`The first factor vanishes on $x=y$ and the second on $x=-2y$. The two marked faces show the primitive directions on those lines.`,
      tex:T`x^2+xy-2y^2=(x-y)(x+2y),\qquad D=9`,marks:[face([1n,1n]),face([2n,-1n])]},
    {title:'Let the two lines coincide',text:T`Here both factors vanish on $x+y=0$. There is just one primitive zero direction up to sign, and the discriminant is zero.`,
      tex:T`2(x+y)^2=(2x+2y)(x+y),\qquad D=0`,form:[2n,4n,2n],select:face([1n,-1n])},
  ],
  proof:()=>[
    {title:'Compute the discriminant of a product',text:T`For $f=(px+qy)(rx+sy)$, expanding the product gives the discriminant below. Since $D(f)$ is an integer, a rational square root of it must be an integer. The two linear factors are proportional exactly when $ps-qr=0$.`,
      tex:T`D(f)=(ps+qr)^2-4prqs=(ps-qr)^2`,marks:[face([1n,1n]),face([2n,-1n])]},
    {title:'Factor a form with square discriminant',text:T`Write $D(f)=n^2$. If $a\ne0$, the difference of squares below gives rational factors after division by $4a$. If $a=0$, the factorization is already $f=y(bx+cy)$ and $D(f)=b^2$.`,
      tex:T`4af(x,y)=\bigl(2ax+(b-n)y\bigr)\bigl(2ax+(b+n)y\bigr)`,marks:[face([1n,1n]),face([2n,-1n])]},
  ],
}

export const indefiniteCriterion: Lesson = {
  slug:'indefinite-discriminant',title:'Indefinite forms and the discriminant',form:pell,
  bigIdea:[
    T`An <dfn>indefinite</dfn> form takes both positive and negative values. Two integer vectors with values of opposite signs are enough to see this on a topograph.`,
  ],
  result:{
    title:'Discriminant criterion',
    statement:T`An integral binary quadratic form is indefinite exactly when $D(f)>0$. An indefinite form vanishes at a nonzero integer vector exactly when its discriminant is a square.`,
  },
  frames:()=>[
    {title:'Find both signs',text:T`For $x^2-2y^2$, the two coordinate faces have values $1$ and $-2$. Its discriminant is $8$. An integer solution to $x^2=2y^2$ with $y\ne0$ would give a rational square root of $2$, so only the origin has value zero.`,
      tex:T`f(1,0)=1,\qquad f(0,1)=-2,\qquad D(f)=8`,marks:[face([1n,0n]),face([0n,1n])]},
    {title:'Compare a positive square discriminant',text:T`The form $x^2-y^2$ also takes both signs. This time the factorization over the integers gives two zero directions, marked in the diagram.`,
      tex:T`x^2-y^2=(x-y)(x+y),\qquad D=4`,form:[1n,0n,-1n],marks:[face([1n,1n]),face([1n,-1n])]},
  ],
  proof:()=>[
    {title:'Exhibit two opposite signs',text:T`Suppose $D(f)>0$. If $a\ne0$, evaluate at the two integer vectors below. Their values have opposite signs. If $a=0$, then $D(f)=b^2>0$, and $f(x,1)=bx+c$ takes both signs as $x$ runs through the integers.`,
      tex:T`f(1,0)=a,\qquad f(-b,2a)=-aD(f)`,marks:[face([1n,0n]),face([0n,1n])]},
    {title:'Exclude the other discriminants',text:T`For $D(f)<0$ the form is definite. For $D(f)=0$ it is semidefinite. Neither case gives opposite signs, so an indefinite form must have $D(f)>0$. A nonzero integer zero gives a rational zero line and hence a rational linear factor. The <a href="#/proofs/reducibility">factorization criterion</a> then decides exactly when a zero occurs.`,
      tex:T`f(u)>0>f(v)\quad\Longrightarrow\quad D(f)>0`,marks:[face([1n,0n]),face([0n,1n])]},
  ],
}
