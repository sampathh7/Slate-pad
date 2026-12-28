export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.trunc(a));
  const y = Math.abs(Math.trunc(b));
  if (x === 0 || y === 0) return 1;
  return (x / gcd(x, y)) * y;
}

export type FractionOp = '+' | '-' | '*' | '/';

export interface SolvedFractionProblem {
  n1: number;
  d1: number;
  n2: number;
  d2: number;
  op: FractionOp;
  opSymbol: string;
  commonDen: number;
  eqN1: number;
  eqN2: number;
  resNum: number;
  resDen: number;
  simpNum: number;
  simpDen: number;
  mixedWhole: number;
  mixedRem: number;
  expressionText: string;
  simplifiedText: string;
  mixedText: string | null;
  finalAnswerText: string;
  decimalApprox: string;
  steps: Array<{
    stepNumber: number;
    title: string;
    expression: string;
    explanation: string;
  }>;
}

/**
 * Parses and accurately solves two-fraction arithmetic expressions such as:
 * "Calculate 3/4 + 2/3. Show the common denominator (12) step-by-step."
 */
export function solveFractionExpression(input: string): SolvedFractionProblem | null {
  if (!input) return null;
  const cleaned = input.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');

  const match = cleaned.match(
    /(-?\d+)\s*\/\s*(\d+)\s*(\+|-|\*|x|÷|\/)\s*(-?\d+)\s*\/\s*(\d+)/i
  );
  if (!match) return null;

  const n1 = parseInt(match[1], 10);
  const d1 = parseInt(match[2], 10);
  const rawOp = match[3].toLowerCase();
  const n2 = parseInt(match[4], 10);
  const d2 = parseInt(match[5], 10);

  if (d1 === 0 || d2 === 0) return null;
  if (rawOp === '/' && n2 === 0) return null;

  const op: FractionOp =
    rawOp === '+'
      ? '+'
      : rawOp === '-'
      ? '-'
      : rawOp === '*' || rawOp === 'x'
      ? '*'
      : '/';

  const opSymbol =
    op === '+' ? '+' : op === '-' ? '-' : op === '*' ? '×' : '÷';

  const commonDen = lcm(d1, d2);
  const mul1 = commonDen / d1;
  const mul2 = commonDen / d2;
  const eqN1 = n1 * mul1;
  const eqN2 = n2 * mul2;

  let resNum = 0;
  let resDen = commonDen;
  const steps: SolvedFractionProblem['steps'] = [];
  const expressionText = `${n1}/${d1} ${opSymbol} ${n2}/${d2}`;

  if (op === '+' || op === '-') {
    resNum = op === '+' ? eqN1 + eqN2 : eqN1 - eqN2;
    resDen = commonDen;
    const stepVerb = op === '+' ? 'Add' : 'Subtract';
    steps.push({
      stepNumber: 1,
      title: 'Find Least Common Denominator (LCD)',
      expression: `LCD(${d1}, ${d2}) = ${commonDen}`,
      explanation:
        d1 === d2
          ? `Both fractions already share the denominator ${d1}.`
          : `Find the least common multiple of ${d1} and ${d2}, which is ${commonDen}.`,
    });
    steps.push({
      stepNumber: 2,
      title: 'Convert to Equivalent Fractions',
      expression: `${n1}/${d1} = (${n1}×${mul1})/(${d1}×${mul1}) = ${eqN1}/${commonDen}; ${n2}/${d2} = (${n2}×${mul2})/(${d2}×${mul2}) = ${eqN2}/${commonDen}`,
      explanation: `Multiply each numerator and denominator so both fractions use ${commonDen}.`,
    });
    steps.push({
      stepNumber: 3,
      title: `${stepVerb} the Numerators`,
      expression: `${eqN1}/${commonDen} ${opSymbol} ${eqN2}/${commonDen} = ${resNum}/${resDen}`,
      explanation: `${stepVerb} the top numbers (${eqN1} ${opSymbol} ${eqN2} = ${resNum}) and keep the denominator ${resDen}.`,
    });
  } else if (op === '*') {
    resNum = n1 * n2;
    resDen = d1 * d2;
    steps.push({
      stepNumber: 1,
      title: 'Multiply the Numerators',
      expression: `${n1} × ${n2} = ${resNum}`,
      explanation: 'Multiply the top numbers straight across.',
    });
    steps.push({
      stepNumber: 2,
      title: 'Multiply the Denominators',
      expression: `${d1} × ${d2} = ${resDen}`,
      explanation: 'Multiply the bottom numbers straight across.',
    });
    steps.push({
      stepNumber: 3,
      title: 'Write the Product',
      expression: `${expressionText} = ${resNum}/${resDen}`,
      explanation: `Combine numerator and denominator to form ${resNum}/${resDen}.`,
    });
  } else {
    resNum = n1 * d2;
    resDen = d1 * n2;
    if (resDen < 0) {
      resNum = -resNum;
      resDen = -resDen;
    }
    steps.push({
      stepNumber: 1,
      title: 'Keep, Change, Flip (Reciprocal)',
      expression: `${n1}/${d1} ÷ ${n2}/${d2} = ${n1}/${d1} × ${d2}/${n2}`,
      explanation: 'Division by a fraction equals multiplying by its reciprocal.',
    });
    steps.push({
      stepNumber: 2,
      title: 'Multiply Numerators & Denominators',
      expression: `(${n1}×${d2}) / (${d1}×${n2}) = ${resNum}/${resDen}`,
      explanation: 'Multiply across to compute the quotient.',
    });
  }

  const g = gcd(resNum, resDen);
  let simpNum = resNum / g;
  let simpDen = resDen / g;
  if (simpDen < 0) {
    simpNum = -simpNum;
    simpDen = -simpDen;
  }

  const simplifiedText = simpDen === 1 ? `${simpNum}` : `${simpNum}/${simpDen}`;
  const absNum = Math.abs(simpNum);
  const sign = simpNum < 0 ? '-' : '';
  let mixedWhole = 0;
  let mixedRem = 0;
  let mixedText: string | null = null;

  if (simpDen > 1 && absNum > simpDen) {
    mixedWhole = Math.floor(absNum / simpDen);
    mixedRem = absNum % simpDen;
    mixedText =
      mixedRem === 0
        ? `${sign}${mixedWhole}`
        : `${sign}${mixedWhole} ${mixedRem}/${simpDen}`;
  }

  const finalAnswerText = mixedText
    ? `${simplifiedText} (or ${mixedText})`
    : simplifiedText;

  if (g > 1 || mixedText) {
    steps.push({
      stepNumber: steps.length + 1,
      title: 'Simplify Result',
      expression: mixedText
        ? `${resNum}/${resDen} = ${simplifiedText} = ${mixedText}`
        : `${resNum}/${resDen} = ${simplifiedText}`,
      explanation: mixedText
        ? `Divide by GCD(${Math.abs(resNum)}, ${resDen}) = ${g} and rewrite as mixed number ${mixedText}.`
        : `Divide top and bottom by GCD = ${g} to get simplest form.`,
    });
  }

  return {
    n1,
    d1,
    n2,
    d2,
    op,
    opSymbol,
    commonDen,
    eqN1,
    eqN2,
    resNum,
    resDen,
    simpNum,
    simpDen,
    mixedWhole,
    mixedRem,
    expressionText,
    simplifiedText,
    mixedText,
    finalAnswerText,
    decimalApprox: (simpNum / simpDen).toFixed(3).replace(/\.?0+$/, ''),
    steps,
  };
}

export interface SolvedLinearEquation {
  variable: string;
  equation: string;
  answer: number;
  answerText: string;
  steps: Array<{
    stepNumber: number;
    title: string;
    expression: string;
    explanation: string;
  }>;
}

/**
 * Solves common linear equations:
 * - ax + b = c / ax - b = c / x + b = c / x - b = c
 * - k(x + b) = c / k(x - b) = c
 */
export function solveLinearEquation(input: string): SolvedLinearEquation | null {
  if (!input) return null;
  const cleaned = input.replace(/−/g, '-').replace(/×/g, '*');

  // Pattern 1: k(x + b) = c
  const parenMatch = cleaned.match(
    /(-?\d+)\s*\(\s*([a-zA-Z])\s*([+-])\s*(\d+)\s*\)\s*=\s*(-?\d+)/
  );
  if (parenMatch) {
    const k = parseInt(parenMatch[1], 10);
    const variable = parenMatch[2];
    const sign = parenMatch[3] === '+' ? 1 : -1;
    const b = sign * parseInt(parenMatch[4], 10);
    const c = parseInt(parenMatch[5], 10);
    if (k !== 0) {
      const inner = c / k;
      const ans = inner - b;
      const bStr = b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`;
      const ansFormatted = Number.isInteger(ans) ? `${ans}` : ans.toFixed(2).replace(/\.?0+$/, '');
      const innerFormatted = Number.isInteger(inner) ? `${inner}` : inner.toFixed(2).replace(/\.?0+$/, '');
      const invOp = b >= 0 ? `Subtract ${b}` : `Add ${Math.abs(b)}`;
      return {
        variable,
        equation: `${k}(${variable} ${bStr}) = ${c}`,
        answer: ans,
        answerText: `${variable} = ${ansFormatted}`,
        steps: [
          {
            stepNumber: 1,
            title: 'Divide Both Sides by Factor',
            expression: `${variable} ${bStr} = ${c} ÷ ${k} = ${innerFormatted}`,
            explanation: `Remove the outer multiplier ${k} by dividing both sides by ${k}.`,
          },
          {
            stepNumber: 2,
            title: `${invOp} on Both Sides`,
            expression: `${variable} = ${innerFormatted} ${b >= 0 ? '-' : '+'} ${Math.abs(b)} = ${ansFormatted}`,
            explanation: `Isolate ${variable} to get ${variable} = ${ansFormatted}.`,
          },
        ],
      };
    }
  }

  // Pattern 2: ax + b = c
  const linMatch = cleaned.match(
    /(-?\d*)\s*([a-zA-Z])\s*(?:([+-])\s*(\d+))?\s*=\s*(-?\d+)/
  );
  if (linMatch) {
    const rawA = linMatch[1];
    const a = rawA === '' ? 1 : rawA === '-' ? -1 : parseInt(rawA, 10);
    const variable = linMatch[2];
    const hasB = Boolean(linMatch[3] && linMatch[4]);
    const b = hasB ? (linMatch[3] === '+' ? 1 : -1) * parseInt(linMatch[4], 10) : 0;
    const c = parseInt(linMatch[5], 10);
    if (a !== 0 && !Number.isNaN(a) && !Number.isNaN(c)) {
      const rhs = c - b;
      const ans = rhs / a;
      const aStr = a === 1 ? '' : a === -1 ? '-' : `${a}`;
      const bStr = hasB ? (b >= 0 ? ` + ${b}` : ` - ${Math.abs(b)}`) : '';
      const ansFormatted = Number.isInteger(ans) ? `${ans}` : ans.toFixed(2).replace(/\.?0+$/, '');
      const eq = `${aStr}${variable}${bStr} = ${c}`;
      const steps: SolvedLinearEquation['steps'] = [];
      if (hasB) {
        const invLabel = b >= 0 ? `Subtract ${b}` : `Add ${Math.abs(b)}`;
        steps.push({
          stepNumber: 1,
          title: `${invLabel} on Both Sides`,
          expression: `${aStr}${variable} = ${c} ${b >= 0 ? '-' : '+'} ${Math.abs(b)} = ${rhs}`,
          explanation: `${invLabel} to isolate the ${variable} term.`,
        });
      }
      steps.push({
        stepNumber: steps.length + 1,
        title: a === 1 ? 'Read Solution' : `Divide Both Sides by ${a}`,
        expression: a === 1 ? `${variable} = ${ansFormatted}` : `${variable} = ${rhs} ÷ ${a} = ${ansFormatted}`,
        explanation: `Check: ${aStr}(${ansFormatted})${bStr} = ${c}.`,
      });
      return {
        variable,
        equation: eq,
        answer: ans,
        answerText: `${variable} = ${ansFormatted}`,
        steps,
      };
    }
  }

  return null;
}

/**
 * Returns true when a prompt clearly describes eating/removing slices or pieces from a whole pizza/pie.
 * Avoids falsely hijacking fraction arithmetic like "3/4 + 2/3".
 */
export function isPizzaSliceWordProblem(text: string): boolean {
  const lower = (text || '').toLowerCase();
  if (solveFractionExpression(text)) return false;
  const hasWholeWord = /\b(pizza|pie|slice|slices|piece|pieces|cake)\b/.test(lower);
  const hasAction = /\b(eat|eats|eating|eaten|take|takes|taken|gave|left|remaining|shade|shaded)\b/.test(lower);
  return hasWholeWord && hasAction;
}
