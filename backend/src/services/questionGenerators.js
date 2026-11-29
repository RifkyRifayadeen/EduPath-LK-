// Rule-based question generators for Maths and Physics sub-topics.
// Every call picks new numbers and calculates the correct answer, so these
// sub-topics never run out of questions. Math.random() only varies the questions.

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (list) => list[rand(0, list.length - 1)];
const coin = () => Math.random() < 0.5;
const nonZero = (min, max) => { let n = 0; while (n === 0) n = rand(min, max); return n; };
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
const round2 = (n) => Math.round(n * 100) / 100;
const isClean = (n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6; // at most 2 decimals

const signed = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
const term = (c, v) => (c === 1 ? v : c === -1 ? `-${v}` : `${c}${v}`);
const xyEquation = (a, b, c) => `${term(a, 'x')} ${b < 0 ? '-' : '+'} ${term(Math.abs(b), 'y')} = ${c}`;
const quadratic = (a, b, c) => `${a === 1 ? '' : a}x² ${b < 0 ? '-' : '+'} ${term(Math.abs(b), 'x')} ${signed(c)} = 0`;

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Four distinct options: the correct one, common mistakes, then nearby fillers.
function choices(answer, wrong, filler) {
  const options = [answer];
  for (const w of wrong) if (w !== null && !options.includes(w) && options.length < 4) options.push(w);
  for (let k = 1; options.length < 4 && k < 60; k++) {
    const extra = filler(k);
    if (extra !== null && !options.includes(extra)) options.push(extra);
  }
  const mixed = shuffle(options);
  return { options: mixed, correctAnswer: mixed.indexOf(answer) };
}

function numeric(value, mistakes, format, { negativeOk = false } = {}) {
  const ok = (n) => Number.isFinite(n) && (negativeOk || n > 0) && isClean(n) && Math.abs(n - value) > 1e-6;
  const step = Number.isInteger(value) ? 1 : 0.5;
  return choices(
    format(round2(value)),
    mistakes.filter(ok).map((n) => format(round2(n))),
    (k) => {
      const n = value + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step;
      return ok(n) ? format(round2(n)) : null;
    },
  );
}

// "an 8 kg", "an 18 Ω" but "a 12 V"
const an = (n) => (/^8/.test(String(n)) || n === 11 || n === 18 ? 'an' : 'a');
const An = (n) => (an(n) === 'an' ? 'An' : 'A');

const deg = (n) => `${n}°`;
const unit = (u) => (n) => `${n} ${u}`;
const plain = (n) => `${n}`;
const xEquals = (n) => `x = ${n}`;

const gen = (difficulty, skill, concept, build) => ({ difficulty, skill, concept, build });

// ---------- Maths ----------

const AGE_CASES = [];
for (let k = 3; k <= 6; k++) {
  for (let m = 2; m < k; m++) {
    for (let y = 2; y <= 30; y++) {
      const s = (y * (m - 1)) / (k - m);
      if (Number.isInteger(s) && s >= 4 && s <= 18 && k * s <= 70) AGE_CASES.push({ k, m, y, s });
    }
  }
}

const linear = [
  gen('medium', 'application', 'Expanding brackets', () => {
    const a = rand(2, 6), x = nonZero(-6, 12), b = nonZero(-6, 6), c = a * (x + b);
    return {
      question: `Solve for x: ${a}(x ${signed(b)}) = ${c}`,
      ...numeric(x, [x + b, x + 2 * b, (c - b) / a, -x], xEquals, { negativeOk: true }),
      explanation: `Divide both sides by ${a}: x ${signed(b)} = ${c / a}. So x = ${c / a} ${signed(-b)} = ${x}.`,
      params: { kind: 'brackets', a, b, c },
    };
  }),
  gen('medium', 'application', 'Unknown on both sides', () => {
    const x = nonZero(-8, 10), a = rand(3, 9), c = rand(1, a - 1), b = nonZero(-10, 10), d = (a - c) * x + b;
    return {
      question: `Solve for x: ${a}x ${signed(b)} = ${term(c, 'x')}${d === 0 ? '' : ` ${signed(d)}`}`,
      ...numeric(x, [(d - b) / (a + c), (d + b) / (a - c), -x, x + 1], xEquals, { negativeOk: true }),
      explanation: `Collect the x terms: ${term(a - c, 'x')} = ${d - b}. So x = ${x}.`,
      params: { kind: 'bothSides', a, b, c, d },
    };
  }),
  gen('hard', 'application', 'Equations with fractions', () => {
    let p = pick([2, 3, 4, 5, 6]);
    let q = pick([2, 3, 4, 5, 6].filter((v) => v !== p));
    const minus = coin();
    if (minus && p > q) [p, q] = [q, p]; // keeps x/p - x/q positive
    const m = lcm(p, q), x = m * rand(1, 6);
    const r = minus ? x / p - x / q : x / p + x / q;
    return {
      question: `Solve for x: x/${p} ${minus ? '-' : '+'} x/${q} = ${r}`,
      ...numeric(x, [r * p, r * q, r * (minus ? q - p : p + q), x + m, x - m], xEquals),
      explanation: `Multiply every term by ${m}: ${term(m / p, 'x')} ${minus ? '-' : '+'} ${term(m / q, 'x')} = ${r * m}. So x = ${x}.`,
      params: { kind: 'fractions', p, q, minus, r },
    };
  }),
  gen('hard', 'reasoning', 'Consecutive number problems', () => {
    const type = pick(['integers', 'even numbers', 'odd numbers']);
    const step = type === 'integers' ? 1 : 2;
    const first = type === 'integers' ? rand(5, 60) : 2 * rand(3, 40) + (type === 'odd numbers' ? 1 : 0);
    const count = pick([3, 5]);
    const values = Array.from({ length: count }, (_, i) => first + i * step);
    const sum = values.reduce((s, v) => s + v, 0);
    const ask = pick(['smallest', 'largest']);
    const answer = ask === 'smallest' ? values[0] : values[count - 1];
    const middle = sum / count;
    return {
      question: `The sum of ${count === 3 ? 'three' : 'five'} consecutive ${type} is ${sum}. What is the ${ask} one?`,
      ...numeric(answer, [middle, ask === 'smallest' ? values[1] : values[count - 2], answer + 2 * step, answer - step], plain),
      explanation: `The middle number is ${sum} ÷ ${count} = ${middle}. Counting in steps of ${step}, the ${ask} is ${answer}.`,
      params: { kind: 'consecutive', count, step, sum, ask, type },
    };
  }),
  gen('hard', 'reasoning', 'Age word problems', () => {
    const { k, m, y, s } = pick(AGE_CASES);
    return {
      question: `A father is ${k} times as old as his son. In ${y} years, the father will be ${m} times as old as the son. How old is the son now?`,
      ...numeric(s, [s + y, k * s, y, s + 2, s - 2], unit('years')),
      explanation: `If the son is x, the father is ${k}x. In ${y} years: ${k}x + ${y} = ${m}(x + ${y}). So x = ${s}.`,
      params: { kind: 'ages', k, m, y },
    };
  }),
];

const rootPair = (u, v) => {
  const [lo, hi] = u <= v ? [u, v] : [v, u];
  return lo === hi ? `x = ${lo} only` : `x = ${lo} or x = ${hi}`;
};
const factorPair = (u, v) => {
  if (u === 0 || v === 0) return null;
  const [lo, hi] = u <= v ? [u, v] : [v, u];
  return `(x ${signed(lo)})(x ${signed(hi)})`;
};
const fraction = (n, d) => {
  const g = gcd(n, d) || 1;
  let a = n / g, b = d / g;
  if (b < 0) { a = -a; b = -b; }
  return b === 1 ? `${a}` : `${a}/${b}`;
};
const fractionPair = ([n1, d1], [n2, d2]) => {
  const first = n1 / d1 <= n2 / d2 ? [[n1, d1], [n2, d2]] : [[n2, d2], [n1, d1]];
  const [a, b] = first.map(([n, d]) => fraction(n, d));
  return a === b ? `x = ${a} only` : `x = ${a} or x = ${b}`;
};

const quadratics = [
  gen('medium', 'application', 'Solving by factorisation', () => {
    let r1, r2;
    do { r1 = nonZero(-9, 9); r2 = nonZero(-9, 9); } while (r1 === r2 || r1 === -r2);
    const b = -(r1 + r2), c = r1 * r2;
    return {
      question: `Solve: ${quadratic(1, b, c)}`,
      ...choices(rootPair(r1, r2), [rootPair(-r1, -r2), rootPair(r1, -r2), rootPair(-r1, r2), rootPair(r1 + 1, r2 - 1)], (k) => rootPair(r1 + k, r2 + k)),
      explanation: `Factorise: (x ${signed(-r1)})(x ${signed(-r2)}) = 0, so x = ${r1} or x = ${r2}.`,
      params: { kind: 'quadRoots', a: 1, b, c },
    };
  }),
  gen('medium', 'application', 'Factorising trinomials', () => {
    let p, q;
    do { p = nonZero(-9, 9); q = nonZero(-9, 9); } while (p === -q);
    const s = p + q, product = p * q;
    return {
      question: `Factorise: x² ${s < 0 ? '-' : '+'} ${term(Math.abs(s), 'x')} ${signed(product)}`,
      ...choices(factorPair(p, q), [factorPair(-p, -q), factorPair(p, -q), factorPair(-p, q), factorPair(p + 1, q - 1)], (k) => factorPair(p + k, q + k)),
      explanation: `Find two numbers that multiply to ${product} and add to ${s}: ${p} and ${q}.`,
      params: { kind: 'factorise', s, product },
    };
  }),
  gen('hard', 'application', 'Quadratics with a leading coefficient', () => {
    const a = pick([2, 3]);
    let m, n;
    do { m = nonZero(-9, 9); n = nonZero(-8, 8); } while (gcd(m, a) !== 1 || a * n + m === 0 || m === a * n);
    const b = -(a * n + m), c = m * n;
    return {
      question: `Solve: ${quadratic(a, b, c)}`,
      ...choices(
        fractionPair([m, a], [n, 1]),
        [fractionPair([-m, a], [-n, 1]), fractionPair([a, m], [n, 1]), fractionPair([m, 1], [n, a]), fractionPair([m, a], [-n, 1])],
        (k) => fractionPair([m, a], [n + k, 1]),
      ),
      explanation: `Factorise: (${a}x ${signed(-m)})(x ${signed(-n)}) = 0, so x = ${fraction(m, a)} or x = ${n}.`,
      params: { kind: 'quadRoots', a, b, c },
    };
  }),
  gen('hard', 'reasoning', 'Forming a quadratic (area)', () => {
    const w = rand(3, 15), k = rand(1, 10), area = w * (w + k);
    return {
      question: `The length of a rectangle is ${k} cm more than its width. Its area is ${area} cm². What is the width?`,
      ...numeric(w, [w + k, w + 1, k, w - 1], unit('cm')),
      explanation: `w(w + ${k}) = ${area}. Solving gives w = ${w} (a width can't be negative).`,
      params: { kind: 'rectangle', k, area },
    };
  }),
  gen('hard', 'reasoning', 'Forming a quadratic (numbers)', () => {
    const even = coin();
    const step = even ? 2 : 1;
    const n = even ? 2 * rand(2, 14) : rand(3, 25);
    const product = n * (n + step);
    return {
      question: `The product of two consecutive positive ${even ? 'even integers' : 'integers'} is ${product}. What is the smaller one?`,
      ...numeric(n, [n + step, n - step, n + 2 * step, n + 1], plain),
      explanation: `x(x + ${step}) = ${product}. The positive solution is x = ${n}.`,
      params: { kind: 'product', step, product },
    };
  }),
];

const pointPair = (x, y) => `x = ${x}, y = ${y}`;

const simultaneous = [
  gen('medium', 'application', 'Adding and subtracting equations', () => {
    let x, y;
    do { x = rand(2, 15); y = rand(1, 15); } while (x === y);
    const ask = pick(['x', 'y']);
    const answer = ask === 'x' ? x : y;
    return {
      question: `If x + y = ${x + y} and x - y = ${x - y}, what is the value of ${ask}?`,
      ...numeric(answer, [ask === 'x' ? y : x, x + y, 2 * answer, answer + 1], plain, { negativeOk: true }),
      explanation: `Adding the equations gives 2x = ${2 * x}, so x = ${x} and y = ${y}.`,
      params: { kind: 'sumDiff', s: x + y, d: x - y, ask },
    };
  }),
  gen('medium', 'application', 'Elimination', () => {
    const b = rand(1, 4), a = rand(2, 7), x = rand(1, 9), y = rand(1, 9);
    const c = pick([1, 2, 3, 4, 5, 6, 7].filter((v) => v !== a));
    const e = a * x + b * y, f = c * x + b * y;
    return {
      question: `Solve: ${xyEquation(a, b, e)} and ${xyEquation(c, b, f)}`,
      ...choices(pointPair(x, y), [pointPair(y, x), pointPair(x + 1, y), pointPair(x, y + 1), pointPair(x - 1, y + 1)], (k) => pointPair(x + k, y - 1)),
      explanation: `Subtract the equations to remove y: ${term(a - c, 'x')} = ${e - f}, so x = ${x}; then y = ${y}.`,
      params: { kind: 'system2', eq: [[a, b, e], [c, b, f]] },
    };
  }),
  gen('hard', 'application', 'Elimination with multiplying', () => {
    let a1, b1, a2, b2;
    do {
      a1 = nonZero(-6, 6); b1 = nonZero(-6, 6); a2 = nonZero(-6, 6); b2 = nonZero(-6, 6);
    } while (a1 * b2 - a2 * b1 === 0 || Math.abs(a1) === Math.abs(a2) || Math.abs(b1) === Math.abs(b2));
    const x = nonZero(-6, 8), y = nonZero(-6, 8);
    const c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y;
    return {
      question: `Solve: ${xyEquation(a1, b1, c1)} and ${xyEquation(a2, b2, c2)}`,
      ...choices(pointPair(x, y), [pointPair(y, x), pointPair(-x, y), pointPair(x, -y), pointPair(x + 1, y - 1)], (k) => pointPair(x + k, y + k)),
      explanation: `Multiply the equations so one letter has matching coefficients, then eliminate it: x = ${x}, y = ${y}.`,
      params: { kind: 'system2', eq: [[a1, b1, c1], [a2, b2, c2]] },
    };
  }),
  gen('hard', 'reasoning', 'Ticket word problems', () => {
    const adultPrice = pick([150, 200, 250, 300]), childPrice = pick([50, 80, 100, 120]);
    const adults = rand(5, 60), children = rand(5, 60), n = adults + children;
    const total = adults * adultPrice + children * childPrice;
    return {
      question: `${n} tickets were sold for a school concert. Adult tickets cost Rs. ${adultPrice} and child tickets cost Rs. ${childPrice}. The total was Rs. ${total}. How many adult tickets were sold?`,
      ...numeric(adults, [children, Math.round(n / 2), adults + 5, adults - 5], plain),
      explanation: `With a adults: ${adultPrice}a + ${childPrice}(${n} - a) = ${total}, so a = ${adults}.`,
      params: { kind: 'tickets', n, adultPrice, childPrice, total },
    };
  }),
  gen('hard', 'reasoning', 'Coin word problems', () => {
    const fives = rand(3, 25), tens = rand(3, 25), n = fives + tens, value = 5 * fives + 10 * tens;
    const ask = pick([5, 10]);
    const answer = ask === 5 ? fives : tens;
    return {
      question: `A box holds ${n} coins, each worth Rs. 5 or Rs. 10. Their total value is Rs. ${value}. How many Rs. ${ask} coins are there?`,
      ...numeric(answer, [ask === 5 ? tens : fives, Math.round(n / 2), answer + 2, answer - 2], plain),
      explanation: `5f + 10t = ${value} and f + t = ${n}, so there are ${fives} Rs. 5 coins and ${tens} Rs. 10 coins.`,
      params: { kind: 'coins', n, value, ask },
    };
  }),
];

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]];
const scaledTriple = (maxC) => {
  const [a, b, c] = pick(TRIPLES.filter((t) => t[2] <= maxC));
  const k = rand(1, Math.floor(maxC / c));
  return coin() ? [a * k, b * k, c * k] : [b * k, a * k, c * k];
};

const triangles = [
  gen('medium', 'application', 'Angle sum of a triangle', () => {
    const A = rand(25, 100), B = rand(20, 150 - A), C = 180 - A - B;
    return {
      question: `Two angles of a triangle are ${A}° and ${B}°. What is the third angle?`,
      ...numeric(C, [180 - A, A + B, 180 - B, C + 10], deg),
      explanation: `The angles add to 180°: 180 - ${A} - ${B} = ${C}.`,
      params: { kind: 'angleSum', A, B },
    };
  }),
  gen('medium', 'application', "Pythagoras: the hypotenuse", () => {
    const [a, b, c] = scaledTriple(60);
    return {
      question: `A right-angled triangle has shorter sides ${a} cm and ${b} cm. How long is the hypotenuse?`,
      ...numeric(c, [a + b, c + 1, Math.max(a, b) + 1, c - 1], unit('cm')),
      explanation: `c² = ${a}² + ${b}² = ${a * a + b * b}, so c = ${c}.`,
      params: { kind: 'hypotenuse', a, b },
    };
  }),
  gen('medium', 'application', 'Isosceles triangles', () => {
    if (coin()) {
      const v = 2 * rand(10, 70), base = (180 - v) / 2;
      return {
        question: `In an isosceles triangle, the angle between the two equal sides is ${v}°. What is each of the other two angles?`,
        ...numeric(base, [180 - v, v, base + 10, base - 10], deg),
        explanation: `The other two angles are equal: (180 - ${v}) ÷ 2 = ${base}.`,
        params: { kind: 'isoVertex', v },
      };
    }
    const b = rand(20, 80), v = 180 - 2 * b;
    return {
      question: `In an isosceles triangle, each of the two equal angles is ${b}°. What is the third angle?`,
      ...numeric(v, [180 - b, b, v + 10, v - 10], deg),
      explanation: `180 - 2 × ${b} = ${v}.`,
      params: { kind: 'isoBase', b },
    };
  }),
  gen('hard', 'application', 'Exterior angle of a triangle', () => {
    const [m, n] = pick([[1, 2], [2, 3], [3, 4], [1, 3], [3, 5], [4, 5], [2, 5]]);
    const u = rand(Math.ceil(60 / (m + n)), Math.floor(160 / (m + n)));
    const e = (m + n) * u;
    const ask = pick(['larger', 'smaller']);
    const answer = ask === 'larger' ? n * u : m * u;
    return {
      question: `An exterior angle of a triangle is ${e}°. The two opposite interior angles are in the ratio ${m} : ${n}. What is the ${ask} of these two angles?`,
      ...numeric(answer, [e - answer, e / 2, 180 - e, answer + 10], deg),
      explanation: `The two angles add to the exterior angle ${e}°. One part is ${e} ÷ ${m + n} = ${u}°, so the ${ask} angle is ${answer}°.`,
      params: { kind: 'exteriorRatio', e, m, n, ask },
    };
  }),
  gen('hard', 'reasoning', "Pythagoras: finding a shorter side", () => {
    const [a, b, c] = scaledTriple(40);
    const ladder = c <= 15;
    const question = ladder
      ? `A ${c} m ladder leans against a wall. Its foot is ${a} m from the wall. How high up the wall does it reach?`
      : `A rectangle has a diagonal of ${c} cm and one side of ${a} cm. What is the length of the other side?`;
    return {
      question,
      ...numeric(b, [c - a, c + a, b + 1, b - 1], unit(ladder ? 'm' : 'cm')),
      explanation: `${c}² - ${a}² = ${c * c - a * a}, and its square root is ${b}.`,
      params: { kind: 'missingSide', a, c },
    };
  }),
  gen('hard', 'reasoning', 'Angles in a ratio', () => {
    const ratio = shuffle(pick([[1, 2, 3], [2, 3, 4], [3, 4, 5], [2, 3, 5], [4, 5, 6], [1, 4, 5], [3, 5, 7], [2, 2, 5], [5, 6, 7], [1, 3, 5], [1, 2, 2]]));
    const sum = ratio[0] + ratio[1] + ratio[2];
    const part = 180 / sum;
    const ask = pick(['largest', 'smallest']);
    const answer = part * (ask === 'largest' ? Math.max(...ratio) : Math.min(...ratio));
    return {
      question: `The angles of a triangle are in the ratio ${ratio.join(' : ')}. What is the ${ask} angle?`,
      ...numeric(answer, [part * (ask === 'largest' ? Math.min(...ratio) : Math.max(...ratio)), part, 180 - answer, answer + 10], deg),
      explanation: `One part is 180 ÷ ${sum} = ${part}°, so the ${ask} angle is ${answer}°.`,
      params: { kind: 'angleRatio', ratio, ask },
    };
  }),
];

const PI = 22 / 7;

const circles = [
  gen('medium', 'application', 'Circumference', () => {
    const k = rand(1, 12), useDiameter = coin(), r = 7 * k;
    return {
      question: `Find the circumference of a circle with ${useDiameter ? `diameter ${2 * r}` : `radius ${r}`} cm. (π = 22/7)`,
      ...numeric(44 * k, [22 * k, 154 * k * k, 88 * k, 44 * k + 7], unit('cm')),
      explanation: `C = 2πr = 2 × 22/7 × ${r} = ${44 * k} cm.`,
      params: { kind: 'circumference', r, shown: useDiameter ? 2 * r : r },
    };
  }),
  gen('medium', 'application', 'Area of a circle', () => {
    const k = rand(1, 10), useDiameter = coin(), r = 7 * k;
    return {
      question: `Find the area of a circle with ${useDiameter ? `diameter ${2 * r}` : `radius ${r}`} cm. (π = 22/7)`,
      ...numeric(154 * k * k, [44 * k, 616 * k * k, 308 * k * k, 22 * k * k], unit('cm²')),
      explanation: `A = πr² = 22/7 × ${r} × ${r} = ${154 * k * k} cm².`,
      params: { kind: 'circleArea', r, shown: useDiameter ? 2 * r : r },
    };
  }),
  gen('medium', 'application', 'Angle at the centre', () => {
    if (coin()) {
      const x = rand(20, 80);
      return {
        question: `An arc of a circle makes an angle of ${x}° at a point on the rest of the circle. What angle does the same arc make at the centre?`,
        ...numeric(2 * x, [x, 180 - x, 180 - 2 * x, x / 2], deg),
        explanation: `The angle at the centre is twice the angle at the circumference: 2 × ${x} = ${2 * x}°.`,
        params: { kind: 'centreFromEdge', x },
      };
    }
    const y = 2 * rand(25, 80);
    return {
      question: `An arc makes an angle of ${y}° at the centre of a circle. What angle does the same arc make at a point on the rest of the circle?`,
      ...numeric(y / 2, [y, 180 - y / 2, (360 - y) / 2, y / 2 + 10], deg),
      explanation: `The angle at the circumference is half the angle at the centre: ${y} ÷ 2 = ${y / 2}°.`,
      params: { kind: 'edgeFromCentre', y },
    };
  }),
  gen('medium', 'application', 'Angle in a semicircle', () => {
    const x = rand(15, 75);
    return {
      question: `AB is a diameter of a circle and C is another point on the circle. If angle CAB = ${x}°, what is angle ABC?`,
      ...numeric(90 - x, [180 - x, x, 90 + x, 180 - 2 * x], deg),
      explanation: `The angle in a semicircle (angle ACB) is 90°, so angle ABC = 90 - ${x} = ${90 - x}°.`,
      params: { kind: 'semicircle', x },
    };
  }),
  gen('hard', 'application', 'Cyclic quadrilaterals', () => {
    let x, p, q, A, C;
    do {
      x = rand(20, 50); p = nonZero(-15, 40); q = 180 - 3 * x - p; A = x + p; C = 2 * x + q;
    } while (q === 0 || q < -40 || q > 60 || A < 30 || C < 30 || A > 150 || A === C);
    return {
      question: `ABCD is a cyclic quadrilateral. Angle A = (x ${signed(p)})° and angle C = (2x ${signed(q)})°. What is the size of angle A?`,
      ...numeric(A, [x, C, 180 - x, A + 10], deg),
      explanation: `Opposite angles add to 180°: 3x ${signed(p + q)} = 180, so x = ${x} and angle A = ${A}°.`,
      params: { kind: 'cyclic', p, q },
    };
  }),
  gen('hard', 'application', 'Sectors of a circle', () => {
    const angle = pick([45, 90, 135, 180, 270]), k = rand(1, 6), r = 7 * k;
    const arc = (angle / 360) * 2 * PI * r;
    const ask = pick(['perimeter', 'arc length']);
    const answer = ask === 'perimeter' ? arc + 2 * r : arc;
    return {
      question: `A sector has radius ${r} cm and angle ${angle}°. What is its ${ask}? (π = 22/7)`,
      ...numeric(round2(answer), ask === 'perimeter' ? [arc, arc + r, 44 * k, arc + 2 * r + 7] : [arc + 2 * r, 44 * k, arc / 2, arc * 2], unit('cm')),
      explanation: `Arc = ${angle}/360 × 2πr = ${round2(arc)} cm${ask === 'perimeter' ? `, plus two radii = ${round2(answer)} cm` : ''}.`,
      params: { kind: 'sector', r, angle, ask },
    };
  }),
  gen('hard', 'reasoning', 'Area between two circles', () => {
    const a = rand(2, 6), b = rand(1, a - 1), R = 7 * a, r = 7 * b;
    return {
      question: `A circular pond of radius ${r} m is in the middle of a circular garden of radius ${R} m. What area of the garden is not covered by the pond? (π = 22/7)`,
      ...numeric(154 * (a * a - b * b), [154 * (a - b) * (a - b), 154 * a * a, 44 * (a - b), 154 * (a * a + b * b)], unit('m²')),
      explanation: `Big circle minus small circle: π(${R}² - ${r}²) = ${154 * (a * a - b * b)} m².`,
      params: { kind: 'annulus', R, r },
    };
  }),
];

const areaVolume = [
  gen('medium', 'application', 'Area of a trapezium', () => {
    const a = rand(4, 20), b = a + rand(1, 10);
    let h = rand(2, 12);
    if (((a + b) * h) % 2) h += 1;
    const area = ((a + b) * h) / 2;
    return {
      question: `A trapezium has parallel sides ${a} cm and ${b} cm, and height ${h} cm. What is its area?`,
      ...numeric(area, [(a + b) * h, a * h, b * h, (a * b) / 2], unit('cm²')),
      explanation: `Area = ½(${a} + ${b}) × ${h} = ${area} cm².`,
      params: { kind: 'trapezium', a, b, h },
    };
  }),
  gen('medium', 'application', 'Volume of a cuboid', () => {
    const l = rand(4, 20), w = rand(2, 12), h = rand(2, 10);
    return {
      question: `What is the volume of a cuboid ${l} cm long, ${w} cm wide and ${h} cm high?`,
      ...numeric(l * w * h, [2 * (l * w + w * h + l * h), l * w, l + w + h, (l * w * h) / 2], unit('cm³')),
      explanation: `Volume = ${l} × ${w} × ${h} = ${l * w * h} cm³.`,
      params: { kind: 'cuboid', l, w, h },
    };
  }),
  gen('medium', 'application', 'Area of a triangle', () => {
    const base = 2 * rand(2, 15), h = rand(3, 20), area = (base * h) / 2;
    return {
      question: `A triangle has base ${base} cm and perpendicular height ${h} cm. What is its area?`,
      ...numeric(area, [base * h, base + h, (base + h) / 2, (base * h) / 4], unit('cm²')),
      explanation: `Area = ½ × ${base} × ${h} = ${area} cm².`,
      params: { kind: 'triangleArea', base, h },
    };
  }),
  gen('hard', 'application', 'Volume of a cylinder', () => {
    const r = pick([7, 14, 21]), h = rand(2, 20), v = (22 * r * r * h) / 7;
    return {
      question: `Find the volume of a cylinder with radius ${r} cm and height ${h} cm. (π = 22/7)`,
      ...numeric(v, [(2 * 22 * r * h) / 7, (22 * r * h) / 7, 2 * v, v / 2], unit('cm³')),
      explanation: `V = πr²h = 22/7 × ${r}² × ${h} = ${v} cm³.`,
      params: { kind: 'cylinder', r, h },
    };
  }),
  gen('hard', 'reasoning', 'Capacity in litres', () => {
    let l, w, h, num, den, full, part;
    do {
      l = 10 * rand(3, 12); w = 10 * rand(2, 8); h = 10 * rand(2, 8);
      [num, den] = pick([[1, 2], [3, 4], [2, 5], [1, 4], [3, 5]]);
      full = (l * w * h) / 1000; part = (full * num) / den;
    } while (!Number.isInteger(part));
    return {
      question: `A water tank is ${l} cm long, ${w} cm wide and ${h} cm high. It is ${num}/${den} full. How many litres of water are in it? (1 litre = 1000 cm³)`,
      ...numeric(part, [full, (full * (den - num)) / den, part * 10, part / 10], unit('litres')),
      explanation: `Full capacity = ${l} × ${w} × ${h} ÷ 1000 = ${full} litres. ${num}/${den} of this is ${part} litres.`,
      params: { kind: 'tank', l, w, h, num, den },
    };
  }),
  gen('hard', 'reasoning', 'Total surface area', () => {
    const l = rand(4, 15), w = rand(3, 12), h = rand(2, 10), sa = 2 * (l * w + w * h + l * h);
    return {
      question: `All six faces of a closed box ${l} cm × ${w} cm × ${h} cm are to be covered with paper. What area of paper is needed (without overlaps)?`,
      ...numeric(sa, [l * w * h, l * w + w * h + l * h, 2 * (l + w + h), sa - 2 * l * w], unit('cm²')),
      explanation: `2 × (${l}×${w} + ${w}×${h} + ${l}×${h}) = ${sa} cm².`,
      params: { kind: 'surfaceArea', l, w, h },
    };
  }),
  gen('hard', 'reasoning', 'Finding a height from a volume', () => {
    const h = rand(3, 20);
    if (coin()) {
      const v = 154 * h;
      return {
        question: `A cylinder with radius 7 cm has a volume of ${v} cm³. What is its height? (π = 22/7)`,
        ...numeric(h, [v / 44, v / 49, h + 2, v / 22], unit('cm')),
        explanation: `h = V ÷ (πr²) = ${v} ÷ 154 = ${h} cm.`,
        params: { kind: 'cylinderHeight', v },
      };
    }
    const l = rand(4, 12), w = rand(2, 10), v = l * w * h;
    return {
      question: `A cuboid has a volume of ${v} cm³, length ${l} cm and width ${w} cm. What is its height?`,
      ...numeric(h, [v / l, v / w, h + 1, h + 3], unit('cm')),
      explanation: `h = ${v} ÷ (${l} × ${w}) = ${h} cm.`,
      params: { kind: 'cuboidHeight', v, l, w },
    };
  }),
];

// ---------- Physics (g = 10 m/s²) ----------

const forceMotion = [
  gen('medium', 'application', 'Speed', () => {
    const s = rand(3, 30), t = rand(2, 20), d = s * t;
    return {
      question: `An object travels ${d} m in ${t} s at a steady speed. What is its speed?`,
      ...numeric(s, [d * t, d - t, s + 2, t], unit('m/s')),
      explanation: `Speed = distance ÷ time = ${d} ÷ ${t} = ${s} m/s.`,
      params: { kind: 'speed', d, t },
    };
  }),
  gen('medium', 'application', "Newton's second law", () => {
    const m = rand(2, 50), a = rand(2, 10), f = m * a;
    if (coin()) {
      return {
        question: `What force is needed to give ${an(m)} ${m} kg object an acceleration of ${a} m/s²?`,
        ...numeric(f, [m + a, m / a, f * 10, f + m], unit('N')),
        explanation: `F = ma = ${m} × ${a} = ${f} N.`,
        params: { kind: 'force', m, a },
      };
    }
    return {
      question: `A resultant force of ${f} N acts on ${an(m)} ${m} kg object. What is its acceleration?`,
      ...numeric(a, [f * m, f - m, a + 1, a * 2], unit('m/s²')),
      explanation: `a = F ÷ m = ${f} ÷ ${m} = ${a} m/s².`,
      params: { kind: 'accelFromForce', f, m },
    };
  }),
  gen('medium', 'application', 'Mass and weight', () => {
    const m = rand(2, 90);
    return {
      question: `What is the weight of an object with a mass of ${m} kg? (g = 10 m/s²)`,
      ...numeric(10 * m, [m, 100 * m, m / 10, m + 10], unit('N')),
      explanation: `W = mg = ${m} × 10 = ${10 * m} N.`,
      params: { kind: 'weight', m },
    };
  }),
  gen('medium', 'application', 'Acceleration', () => {
    const u = rand(2, 20), a = rand(1, 6), t = rand(2, 10), v = u + a * t;
    return {
      question: `A vehicle speeds up from ${u} m/s to ${v} m/s in ${t} s. What is its acceleration?`,
      ...numeric(a, [(v + u) / t, v / t, v - u, a + 1], unit('m/s²')),
      explanation: `a = (v - u) ÷ t = (${v} - ${u}) ÷ ${t} = ${a} m/s².`,
      params: { kind: 'accel', u, v, t },
    };
  }),
  gen('hard', 'reasoning', 'Resultant force with friction', () => {
    const m = rand(2, 20), a = rand(1, 8), friction = rand(5, 40), push = friction + m * a;
    return {
      question: `A box of mass ${m} kg is pushed forward with ${push} N while friction of ${friction} N acts backward. What is its acceleration?`,
      ...numeric(a, [push / m, (push + friction) / m, friction / m, push - friction], unit('m/s²')),
      explanation: `Resultant force = ${push} - ${friction} = ${m * a} N, so a = ${m * a} ÷ ${m} = ${a} m/s².`,
      params: { kind: 'resultant', m, push, friction },
    };
  }),
  gen('hard', 'reasoning', 'Distance while accelerating', () => {
    const u = rand(2, 15), a = rand(1, 6), t = pick([2, 4, 6, 8, 10]), s = u * t + (a * t * t) / 2;
    return {
      question: `A cyclist moving at ${u} m/s accelerates steadily at ${a} m/s² for ${t} s. How far does the cyclist travel in this time?`,
      ...numeric(s, [u * t, (u + a * t) * t, (a * t * t) / 2, u + a * t], unit('m')),
      explanation: `Final speed = ${u + a * t} m/s. Distance = average speed × time = (${u} + ${u + a * t}) ÷ 2 × ${t} = ${s} m.`,
      params: { kind: 'distanceAccel', u, a, t },
    };
  }),
  gen('hard', 'application', 'Kinetic energy', () => {
    const m = 2 * rand(1, 10), v = rand(2, 20), ke = (m * v * v) / 2;
    return {
      question: `What is the kinetic energy of ${an(m)} ${m} kg object moving at ${v} m/s?`,
      ...numeric(ke, [m * v, m * v * v, (m * v) / 2, ((m * v) ** 2) / 2], unit('J')),
      explanation: `KE = ½mv² = ½ × ${m} × ${v}² = ${ke} J.`,
      params: { kind: 'kinetic', m, v },
    };
  }),
];

const PARALLEL = [[6, 3], [12, 4], [12, 6], [20, 5], [30, 20], [10, 10], [20, 20], [60, 30], [15, 10], [18, 9], [24, 8], [24, 12], [36, 18], [40, 10], [30, 15], [45, 30], [28, 21]];
const parallelOf = ([a, b]) => (a * b) / (a + b);

const electricity = [
  gen('medium', 'application', "Ohm's law", () => {
    const i = rand(1, 10), r = rand(2, 50), v = i * r;
    const ask = pick(['V', 'I', 'R']);
    if (ask === 'V') {
      return {
        question: `A current of ${i} A flows through ${an(r)} ${r} Ω resistor. What is the voltage across it?`,
        ...numeric(v, [r / i, r + i, v * 10, v + r], unit('V')),
        explanation: `V = IR = ${i} × ${r} = ${v} V.`,
        params: { kind: 'ohmV', i, r },
      };
    }
    if (ask === 'I') {
      return {
        question: `${An(v)} ${v} V supply is connected across ${an(r)} ${r} Ω resistor. What current flows?`,
        ...numeric(i, [v * r, v - r, r / v, i + 2], unit('A')),
        explanation: `I = V ÷ R = ${v} ÷ ${r} = ${i} A.`,
        params: { kind: 'ohmI', v, r },
      };
    }
    return {
      question: `A current of ${i} A flows when ${v} V is applied across a resistor. What is its resistance?`,
      ...numeric(r, [v * i, v - i, i / v, r + 5], unit('Ω')),
      explanation: `R = V ÷ I = ${v} ÷ ${i} = ${r} Ω.`,
      params: { kind: 'ohmR', v, i },
    };
  }),
  gen('medium', 'application', 'Resistors in series', () => {
    const list = Array.from({ length: pick([2, 3]) }, () => rand(2, 30));
    const total = list.reduce((s, n) => s + n, 0);
    return {
      question: `Resistors of ${list.map((n) => `${n} Ω`).join(', ')} are connected in series. What is the total resistance?`,
      ...numeric(total, [parallelOf(list), list[0] + list[1] + (list.length > 2 ? 0 : 10), Math.max(...list), total / list.length], unit('Ω')),
      explanation: `In series, add them: ${list.join(' + ')} = ${total} Ω.`,
      params: { kind: 'series', list },
    };
  }),
  gen('medium', 'application', 'Electrical power', () => {
    const v = pick([6, 9, 12, 24, 230]), i = rand(1, 10), p = v * i;
    return {
      question: `A device uses a current of ${i} A from ${an(v)} ${v} V supply. What is its power?`,
      ...numeric(p, [v / i, v + i, p * 10, i * i * v], unit('W')),
      explanation: `P = VI = ${v} × ${i} = ${p} W.`,
      params: { kind: 'power', v, i },
    };
  }),
  gen('hard', 'application', 'Resistors in parallel', () => {
    const pair = pick(PARALLEL);
    const [r1, r2] = coin() ? pair : [pair[1], pair[0]];
    const rp = parallelOf(pair);
    return {
      question: `${An(r1)} ${r1} Ω resistor and ${an(r2)} ${r2} Ω resistor are connected in parallel. What is their combined resistance?`,
      ...numeric(rp, [r1 + r2, (r1 + r2) / 2, r1 * r2, Math.abs(r1 - r2)], unit('Ω')),
      explanation: `R = (R1 × R2) ÷ (R1 + R2) = ${r1 * r2} ÷ ${r1 + r2} = ${rp} Ω.`,
      params: { kind: 'parallel', r1, r2 },
    };
  }),
  gen('hard', 'reasoning', 'Series and parallel circuits', () => {
    const pair = pick(PARALLEL);
    const [r1, r2] = pair, rs = rand(1, 20), rp = parallelOf(pair), current = rand(1, 5), volts = current * (rs + rp);
    return {
      question: `${An(rs)} ${rs} Ω resistor is in series with a parallel pair of ${r1} Ω and ${r2} Ω resistors. The battery gives ${volts} V. What current flows from the battery?`,
      ...numeric(current, [volts / (rs + r1 + r2), volts / rs, volts / rp, current + 1], unit('A')),
      explanation: `Parallel pair = ${rp} Ω, total = ${rs} + ${rp} = ${rs + rp} Ω, so I = ${volts} ÷ ${rs + rp} = ${current} A.`,
      params: { kind: 'combined', rs, r1, r2, volts },
    };
  }),
  gen('hard', 'reasoning', 'Cost of electrical energy', () => {
    let watts, hours, days, price, cost;
    do {
      watts = pick([40, 60, 100, 500, 1000, 1500, 2000]); hours = rand(1, 10); days = pick([10, 20, 30]);
      price = pick([10, 15, 20, 25, 30]); cost = (watts * hours * days * price) / 1000;
    } while (!Number.isInteger(cost));
    const units = (watts * hours * days) / 1000;
    return {
      question: `A ${watts} W appliance is used for ${hours} hours a day for ${days} days. At Rs. ${price} per unit (1 unit = 1 kWh), what is the cost?`,
      ...numeric(cost, [(watts * hours * price) / 1000, units, cost * 10, (watts * days * price) / 1000], (n) => `Rs. ${n}`),
      explanation: `Energy = ${watts} × ${hours} × ${days} ÷ 1000 = ${units} units. Cost = ${units} × ${price} = Rs. ${cost}.`,
      params: { kind: 'energyCost', watts, hours, days, price },
    };
  }),
];

const lightSound = [
  gen('medium', 'application', 'Wave speed', () => {
    const f = 10 * rand(2, 50), wl = pick([0.5, 1, 2, 3, 4, 5]), v = f * wl;
    return {
      question: `A wave has a frequency of ${f} Hz and a wavelength of ${wl} m. What is its speed?`,
      ...numeric(v, [f / wl, f + wl, v * 10, v / 2], unit('m/s')),
      explanation: `v = fλ = ${f} × ${wl} = ${v} m/s.`,
      params: { kind: 'waveSpeed', f, wl },
    };
  }),
  gen('medium', 'application', 'Laws of reflection', () => {
    const t = rand(15, 75);
    return {
      question: `A ray of light makes an angle of ${t}° with the surface of a plane mirror. What is the angle of reflection?`,
      ...numeric(90 - t, [t, 180 - t, 2 * t, 90 + t], deg),
      explanation: `Angles are measured from the normal: 90 - ${t} = ${90 - t}°.`,
      params: { kind: 'mirrorAngle', t },
    };
  }),
  gen('medium', 'application', 'Incident and reflected rays', () => {
    const i = rand(10, 80);
    return {
      question: `The angle of incidence on a plane mirror is ${i}°. What is the angle between the incident ray and the reflected ray?`,
      ...numeric(2 * i, [i, 180 - 2 * i, 90 - i, 180 - i], deg),
      explanation: `The angle of reflection is also ${i}°, so the angle between the rays is 2 × ${i} = ${2 * i}°.`,
      params: { kind: 'betweenRays', i },
    };
  }),
  gen('medium', 'reasoning', 'Speed of light and sound', () => {
    const t = rand(2, 15);
    return {
      question: `Thunder is heard ${t} s after a lightning flash is seen. If sound travels at 340 m/s, about how far away was the lightning? (Light arrives almost instantly.)`,
      ...numeric(340 * t, [170 * t, 340 / t, 340 + t, 3400 * t], unit('m')),
      explanation: `Distance = 340 × ${t} = ${340 * t} m.`,
      params: { kind: 'thunder', t },
    };
  }),
  gen('hard', 'reasoning', 'Echoes', () => {
    const t = rand(1, 12) / 2;
    return {
      question: `A student claps facing a tall wall and hears the echo ${t} s later. Sound travels at 340 m/s. How far away is the wall?`,
      ...numeric(170 * t, [340 * t, 340 / t, 170 / t, 85 * t], unit('m')),
      explanation: `The sound goes to the wall and back, so distance = 340 × ${t} ÷ 2 = ${170 * t} m.`,
      params: { kind: 'echo', t },
    };
  }),
  gen('hard', 'reasoning', 'Images in a plane mirror', () => {
    const d = rand(30, 120), k = rand(5, d - 10);
    return {
      question: `An object is ${d} cm in front of a plane mirror. It is moved ${k} cm closer to the mirror. How far is it from its image now?`,
      ...numeric(2 * (d - k), [2 * d - k, d - k, 2 * d, d + k], unit('cm')),
      explanation: `The object is now ${d - k} cm from the mirror; the image is the same distance behind it, so 2 × ${d - k} = ${2 * (d - k)} cm.`,
      params: { kind: 'mirrorImage', d, k },
    };
  }),
  gen('hard', 'reasoning', 'Period and wavelength', () => {
    const period = pick([0.002, 0.004, 0.005, 0.008, 0.01, 0.02]), v = pick([330, 340]);
    const wl = round2(v * period);
    return {
      question: `A sound wave has a period of ${period} s and travels at ${v} m/s. What is its wavelength?`,
      ...numeric(wl, [wl * 10, wl / 2, wl * 2, round2(v / 100)], unit('m')),
      explanation: `λ = v × T = ${v} × ${period} = ${wl} m.`,
      params: { kind: 'periodWave', period, v },
    };
  }),
];

// Sub-topic name (as in the curriculum) -> its generators.
const GENERATORS = {
  'Linear Equations': linear,
  'Quadratic Equations': quadratics,
  'Simultaneous Equations': simultaneous,
  Triangles: triangles,
  Circles: circles,
  'Area & Volume': areaVolume,
  'Force & Motion': forceMotion,
  Electricity: electricity,
  'Light & Sound': lightSound,
};

const generatorsFor = (subtopicName) => GENERATORS[subtopicName] || [];

function build(generator) {
  const { params, ...question } = generator.build();
  return { ...question, difficulty: generator.difficulty, skill: generator.skill, concept: generator.concept, params };
}

// One new question for a sub-topic at the requested difficulty, or null.
function generate(subtopicName, difficulty) {
  const list = generatorsFor(subtopicName).filter((g) => g.difficulty === difficulty);
  return list.length ? build(pick(list)) : null;
}

module.exports = { GENERATORS, generatorsFor, generate, build };
