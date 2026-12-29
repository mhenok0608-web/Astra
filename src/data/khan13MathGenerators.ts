import type { Khan13Question } from '../types/khan13Mastery';
import {
  buildVerifiedMcq,
  hashString,
  makeExponentialGraph,
  makeLinearGraph,
  makeParabolaGraph,
  makeRng,
} from './khan13Builder';

export type MathFamilyId =
  | 'linear_solve'
  | 'percent_ratio'
  | 'signed_eval'
  | 'slope_points'
  | 'intercept_model'
  | 'parallel_perp'
  | 'system_linear'
  | 'inequality_solve'
  | 'func_eval'
  | 'domain_restrict'
  | 'avg_rate'
  | 'transform_shift'
  | 'exponent_rules'
  | 'radical_simplify'
  | 'quad_factor'
  | 'quad_vertex'
  | 'discriminant'
  | 'poly_eval_deg'
  | 'rational_asymp'
  | 'pythag_trig'
  | 'circle_area_arc'
  | 'unit_circle_rad'
  | 'trig_identity'
  | 'exp_growth'
  | 'log_solve'
  | 'seq_arith_geom'
  | 'limit_deriv_power'
  | 'chain_rule_ln'
  | 'logic_proof'
  | 'synthesis_opt';

function rInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function buildMathFamilyQuestions(
  family: MathFamilyId,
  skillId: string,
  unitNumber: number,
  conceptTag: string,
  difficulty: Khan13Question['difficulty'],
  variantOffset: number,
  count: number
): Khan13Question[] {
  const out: Khan13Question[] = [];
  for (let i = 0; i < count; i++) {
    const seed = hashString(`${skillId}_${family}_${variantOffset + i}`);
    const rng = makeRng(seed);
    const id = `${skillId}_q${variantOffset + i}`;
    const isWritten = i === 3 && count === 4; // 4th practice Q is written input for true active recall!

    if (family === 'linear_solve') {
      const a = rInt(rng, 2, 7);
      const x = rInt(rng, -5, 9) || 3;
      const b = rInt(rng, -9, 12);
      const c = a * x + b;
      const expr = `${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}`;
      if (isWritten) {
        out.push({
          id, skillId, unitNumber, conceptTag, format: 'written', difficulty,
          prompt: `Solve for $x$: $${expr}$. Enter only the numeric value of $x$.`,
          acceptedAnswers: [String(x), `x=${x}`, `x = ${x}`],
          hints: [`Undo the constant term ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} on both sides.`, `You should get $${a}x = ${c - b}$.`, `Divide both sides by $${a}$.`],
          solutionSteps: [`$${expr}$`, `$${a}x = ${c} ${b >= 0 ? '-' : '+'} ${Math.abs(b)} = ${c - b}$`, `$x = \\frac{${c - b}}{${a}} = ${x}$`],
          explanation: `Subtracting/adding ${Math.abs(b)} isolates $${a}x = ${c - b}$, then dividing by $${a}$ gives $x = ${x}$. Check: $${a}(${x}) ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}$.`,
          desmosHint: `Graph $y = ${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}$ and $y = ${c}$ and click their intersection.`,
          commonTrap: 'Dividing before isolating the variable term or flipping the sign when moving the constant.',
        });
      } else {
        out.push(buildVerifiedMcq({
          id, skillId, unitNumber, conceptTag, difficulty,
          prompt: `Solve the equation for $x$: $${expr}$`,
          correct: `$x = ${x}$`,
          correctWhy: `Isolating $x$ gives $${a}x = ${c - b}$, and dividing by $${a}$ yields $x = ${x}$.`,
          traps: [
            { text: `$x = ${Math.round(((c + b) / a) * 10) / 10}$`, why: 'Moved the constant term with the wrong sign instead of applying the inverse operation.' },
            { text: `$x = ${c - b}$`, why: `Forgot to divide both sides by the coefficient $${a}$.` },
            { text: `$x = ${x + 2}$`, why: 'Arithmetic slip during subtraction or division; always plug back in to check.' },
          ],
          hints: [`First isolate $${a}x$ by applying the opposite of ${b >= 0 ? `+${b}` : b}.`, `Divide both sides by $${a}$.`],
          solutionSteps: [`$${a}x = ${c - b}$`, `$x = \\frac{${c - b}}{${a}} = ${x}$`],
          explanation: `Peel away the constant first ($${a}x = ${c - b}$), then divide by $${a}$ to get $x = ${x}$.`,
          desmosHint: `Plot $f(x) = ${a}*x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}$ and $g(x) = ${c}$ in the grapher.`,
          commonTrap: 'Sign error when moving the constant across the equals sign.',
          rotateBy: i + variantOffset,
        }));
      }
      continue;
    }

    if (family === 'percent_ratio') {
      const base = rInt(rng, 4, 15) * 20; // 80..300
      const pct = [10, 15, 20, 25, 30, 40][rInt(rng, 0, 5)];
      const increase = rng() > 0.5;
      const delta = (base * pct) / 100;
      const ans = increase ? base + delta : base - delta;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `A research supply kit costs $${base}. Its price ${increase ? 'increases' : 'decreases'} by $${pct}\\%$. What is the new price?`,
        correct: `$${ans}`,
        correctWhy: `Multiply by $${increase ? `1 + ${pct / 100}` : `1 - ${pct / 100}`} = ${increase ? (1 + pct / 100).toFixed(2) : (1 - pct / 100).toFixed(2)}$: $${base} \\times ${increase ? (1 + pct / 100).toFixed(2) : (1 - pct / 100).toFixed(2)} = ${ans}$.`,
        traps: [
          { text: `$${delta}`, why: `This is only the $${pct}\\%$ change itself, not the new final price.` },
          { text: `$${increase ? base - delta : base + delta}`, why: `Applied the percentage in the wrong direction (${increase ? 'subtracted' : 'added'} instead).` },
          { text: `$${base + (increase ? pct : -pct)}`, why: `Added/subtracted $${pct}$ as a flat dollar amount instead of $${pct}\\%$ of $${base}$.` },
        ],
        hints: [`Convert $${pct}\\%$ into a decimal: $${(pct / 100).toFixed(2)}$.`, `Compute $${pct}\\%$ of $${base}$ ($${delta}$), then ${increase ? 'add it to' : 'subtract it from'} $${base}$.`],
        solutionSteps: [`Multiplier $= 1 ${increase ? '+' : '-'} ${(pct / 100).toFixed(2)} = ${(increase ? 1 + pct / 100 : 1 - pct / 100).toFixed(2)}$`, `New price $= ${base} \\cdot ${(increase ? 1 + pct / 100 : 1 - pct / 100).toFixed(2)} = ${ans}$`],
        explanation: `Use the multiplier shortcut: multiply by $${(increase ? 1 + pct / 100 : 1 - pct / 100).toFixed(2)}$ to compute a $${pct}\\%$ ${increase ? 'increase' : 'decrease'} in one step.`,
        commonTrap: 'Reporting only the dollar change instead of the final value, or treating % as a flat number.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'signed_eval') {
      const a = rInt(rng, 2, 5);
      const b = rInt(rng, -6, 6) || 2;
      const x = rInt(rng, -4, -1);
      const val = a * x * x - b * x;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Evaluate $${a}x^2 ${-b >= 0 ? '+' : '-'} ${Math.abs(b)}x$ when $x = ${x}$.`,
        correct: `$${val}$`,
        correctWhy: `Substitute with parentheses: $${a}(${x})^2 - (${b})(${x}) = ${a}(${x * x}) + ${-b * x} = ${val}$.`,
        traps: [
          { text: `$${-a * x * x - b * x}$`, why: `Computed $-${x * x}$ instead of $(${x})^2 = +${x * x}$ — squaring a negative number is always positive!` },
          { text: `$${a * x * x + b * x}$`, why: 'Dropped a negative sign on the linear term $-bx$.' },
          { text: `$${val + a}$`, why: 'Arithmetic slip while combining the two signed terms.' },
        ],
        hints: [`Wrap negative substitutions in parentheses: $(${x})^2 = ${x * x}$.`, `Evaluate each term separately before adding.`],
        solutionSteps: [`$${a}(${x})^2 = ${a * x * x}$`, `$${-b >= 0 ? '+' : '-'} ${Math.abs(b)}(${x}) = ${-b * x}$`, `Sum $= ${a * x * x} + (${-b * x}) = ${val}$`],
        explanation: `Always use parentheses when substituting negatives so exponents apply to the sign too: $(${x})^2 = ${x * x}$.`,
        commonTrap: 'Treating $-x^2$ and $(-x)^2$ as the same value.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'slope_points') {
      const m = [-3, -2, -1, 1, 2, 3, 4][rInt(rng, 0, 6)];
      const x1 = rInt(rng, -3, 2);
      const dx = rInt(rng, 2, 5);
      const x2 = x1 + dx;
      const y1 = rInt(rng, -4, 6);
      const y2 = y1 + m * dx;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `What is the slope of the line passing through $(${x1}, ${y1})$ and $(${x2}, ${y2})$?`,
        visual: makeLinearGraph(`Line through (${x1}, ${y1}) and (${x2}, ${y2})`, m, y1 - m * x1, 'Count rise over run moving left to right.'),
        correct: `$${m}$`,
        correctWhy: `$m = \\frac{${y2} - (${y1})}{${x2} - (${x1})} = \\frac{${y2 - y1}}{${dx}} = ${m}$.`,
        traps: [
          { text: `$${-m}$`, why: 'Subtracted $y$ in one order and $x$ in the opposite order, flipping the sign.' },
          { text: `$${Number((1 / m).toFixed(2))}$`, why: 'Flipped the fraction into run over rise ($\\Delta x / \\Delta y$).' },
          { text: `$${y2 - y1}$`, why: `Reported only the vertical rise without dividing by horizontal run ($${dx}$).` },
        ],
        hints: [`Use $m = \\frac{y_2 - y_1}{x_2 - x_1}$.`, `Rise is $${y2 - y1}$ and run is $${dx}$.`],
        solutionSteps: [`$\\Delta y = ${y2} - (${y1}) = ${y2 - y1}$`, `$\\Delta x = ${x2} - (${x1}) = ${dx}$`, `$m = \\frac{${y2 - y1}}{${dx}} = ${m}$`],
        explanation: `Slope measures vertical change per 1 unit right: $\\frac{\\Delta y}{\\Delta x} = ${m}$.`,
        commonTrap: 'Inverting rise and run or flipping subtraction order.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'intercept_model') {
      const m = rInt(rng, 2, 12);
      const b = rInt(rng, 15, 65);
      const askSlope = i % 2 === 0;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: askSlope
          ? `A lab rental costs $C(h) = ${m}h + ${b}$, where $h$ is hours booked. What does $${m}$ represent?`
          : `A lab rental costs $C(h) = ${m}h + ${b}$, where $h$ is hours booked. What is the flat fee before any hours are used ($h=0$)?`,
        visual: makeLinearGraph(`Cost Model C(h) = ${m}h + ${b}`, m, b, 'y-intercept is the starting value; slope is the rate per hour.'),
        correct: askSlope ? `The cost added for each additional hour ($${m}/hr)` : `$${b}`,
        correctWhy: askSlope
          ? `In $y = mx + b$, the coefficient $m = ${m}$ multiplies $h$, so it is the constant hourly rate.`
          : `Setting $h = 0$ leaves $C(0) = ${b}$, the fixed starting fee.`,
        traps: askSlope
          ? [
              { text: `The one-time booking fee before starting`, why: `That is the constant term $b = ${b}$, not the coefficient on $h$.` },
              { text: `Total cost for ${b} hours`, why: 'Confused rate with a total evaluated cost.' },
              { text: `Maximum hours allowed`, why: 'Linear models do not cap hours from the slope alone.' },
            ]
          : [
              { text: `$${m}`, why: `That is the per-hour rate $m$, not the starting fee at $h = 0$.` },
              { text: `$${m + b}`, why: `That is the cost after 1 hour ($C(1)$), not $h = 0$.` },
              { text: `$0`, why: 'There is a nonzero vertical intercept $b$ in the model.' },
            ],
        hints: [`Match $C(h) = ${m}h + ${b}$ to $y = mx + b$.`, askSlope ? `Look at the number attached to $h$.` : `Plug in $h = 0$.`],
        solutionSteps: [`Compare with $y = mx + b$`, `$m = ${m}$ (hourly rate), $b = ${b}$ (initial flat fee)`],
        explanation: `Slope $m$ is always "change per 1 unit of input"; intercept $b$ is always "output when input is 0."`,
        commonTrap: 'Swapping the meanings of slope ($m$) and y-intercept ($b$).',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'parallel_perp') {
      const mNum = rInt(rng, 2, 5);
      const isPerp = i % 2 === 1;
      const b1 = rInt(rng, -6, 6);
      const ans = isPerp ? `$-\\frac{1}{${mNum}}$` : `$${mNum}$`;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `What is the slope of a line ${isPerp ? 'perpendicular' : 'parallel'} to $y = ${mNum}x ${b1 >= 0 ? '+' : '-'} ${Math.abs(b1)}$?`,
        correct: ans,
        correctWhy: isPerp
          ? `Perpendicular slopes are negative reciprocals: flip $${mNum}$ to $\\frac{1}{${mNum}}$ and negate it to $-\\frac{1}{${mNum}}$.`
          : `Parallel lines have identical steepness, so the slope remains $${mNum}$.`,
        traps: [
          { text: isPerp ? `$${mNum}$` : `$-\\frac{1}{${mNum}}$`, why: isPerp ? 'Kept the slope the same (that gives a parallel line).' : 'Took the negative reciprocal (that gives a perpendicular line).' },
          { text: `$-${mNum}$`, why: 'Negated the slope without taking its reciprocal.' },
          { text: `$\\frac{1}{${mNum}}$`, why: 'Took the reciprocal without flipping the sign.' },
        ],
        hints: [isPerp ? `Negative reciprocal means $m_1 \\cdot m_2 = -1$.` : `Parallel lines never cross because their slopes match.`, `Original slope is $m = ${mNum}$.`],
        solutionSteps: [`Read $m_1 = ${mNum}$`, isPerp ? `$m_2 = -\\frac{1}{m_1} = -\\frac{1}{${mNum}}$` : `$m_2 = m_1 = ${mNum}$`],
        explanation: isPerp ? `Flip and negate: $-1/${mNum}$.` : `Parallel means same slope: $${mNum}$.`,
        commonTrap: 'Only negating OR only flipping when finding a perpendicular slope.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'system_linear') {
      const x = rInt(rng, 1, 6);
      const y = rInt(rng, 1, 6);
      const s = x + y;
      const d = x - y;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Solve the system: $x + y = ${s}$ and $x - y = ${d}$. What is the value of $x$?`,
        correct: `$${x}$`,
        correctWhy: `Adding both equations eliminates $y$: $2x = ${s + d} \\implies x = ${x}$. Then $y = ${y}$.`,
        traps: [
          { text: `$${y}$`, why: `Solved for $y$ instead of $x$ — always double-check which variable is requested!` },
          { text: `$${s + d}$`, why: `Added the two equations to get $2x = ${s + d}$ but forgot to divide by $2$.` },
          { text: `$${Math.abs(s - d)}$`, why: `Subtracted the equations ($2y = ${s - d}$) instead of adding.` },
        ],
        hints: [`Notice $+y$ and $-y$ cancel immediately if you add the equations.`, `You get $2x = ${s + d}$.`],
        solutionSteps: [`$(x+y)+(x-y) = ${s} + (${d})$`, `$2x = ${s + d}$`, `$x = ${x}$ (and $y = ${y}$)`],
        explanation: `Elimination cancels opposite coefficients ($+y$ and $-y$) in one clean addition step.`,
        desmosHint: `Type both equations into the Desmos-style grapher and read the intersection $x$-coordinate.`,
        commonTrap: 'Reporting $y$ when the question asks for $x$, or forgetting to divide $2x$ by $2$.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'inequality_solve') {
      const a = rInt(rng, 2, 6);
      const k = rInt(rng, -5, 5);
      const c = -a * k;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Solve the inequality: $-${a}x > ${c}$`,
        correct: `$x < ${k}$`,
        correctWhy: `Dividing both sides by a NEGATIVE number ($-${a}$) reverses the inequality sign from $>$ to $<$.`,
        traps: [
          { text: `$x > ${k}$`, why: `Forgot to flip the inequality sign when dividing by $-${a}$!` },
          { text: `$x < ${-k}$`, why: `Sign error while dividing $${c}$ by $-${a}$.` },
          { text: `$x \\le ${k}$`, why: 'Strict inequality $>$ reverses to strict $<$, not $\\le$.' },
        ],
        hints: [`Divide both sides by $-${a}$.`, `What happens to the inequality symbol when multiplying/dividing by a negative?`],
        solutionSteps: [`$-${a}x > ${c}$`, `Divide by $-${a}$ and FLIP sign: $x < \\frac{${c}}{-${a}} = ${k}$`],
        explanation: `Always flip $>$ ↔ $<$ whenever you multiply or divide both sides of an inequality by a negative number.`,
        commonTrap: 'Forgetting to reverse the inequality sign when dividing by a negative.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'func_eval') {
      const a = rInt(rng, 2, 4);
      const b = rInt(rng, -5, 5);
      const x = rInt(rng, 2, 6);
      const fx = a * x + b;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `If $f(x) = ${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}$, what is $f(${x})$?`,
        correct: `$${fx}$`,
        correctWhy: `Replace every $x$ with $${x}$: $f(${x}) = ${a}(${x}) ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${fx}$.`,
        traps: [
          { text: `$${a * x - b}$`, why: `Flipped the sign of the constant term.` },
          { text: `$${(x - b) / a === Math.floor((x - b) / a) ? (x - b) / a : fx + a}$`, why: `Solved $f(x) = ${x}$ instead of evaluating $f(${x})$ (input vs output mix-up).` },
          { text: `$${fx + 2}$`, why: 'Arithmetic error during multiplication or addition.' },
        ],
        hints: [`$f(${x})$ means "plug $${x}$ in as the input $x$."`, `Compute $${a} \\times ${x}$ first.`],
        solutionSteps: [`$f(${x}) = ${a}(${x}) ${b >= 0 ? '+' : '-'} ${Math.abs(b)}$`, `$= ${a * x} ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${fx}$`],
        explanation: `Function notation $f(${x})$ is NOT multiplication — it tells you to substitute $${x}$ into the formula.`,
        commonTrap: 'Treating $f(x)$ as $f \\times x$ or solving $f(x) = k$ instead of evaluating.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'domain_restrict') {
      const r = rInt(rng, 2, 9);
      const isSqrt = i % 2 === 1;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: isSqrt
          ? `What is the domain of $g(x) = \\sqrt{x - ${r}}$ over the real numbers?`
          : `Which value of $x$ is EXCLUDED from the domain of $f(x) = \\frac{1}{x - ${r}}$?`,
        correct: isSqrt ? `$x \\ge ${r}$` : `$x = ${r}$`,
        correctWhy: isSqrt
          ? `The expression inside a real square root must be non-negative: $x - ${r} \\ge 0 \\implies x \\ge ${r}$.`
          : `Setting the denominator to zero gives $x - ${r} = 0 \\implies x = ${r}$, which causes division by zero.`,
        traps: isSqrt
          ? [
              { text: `$x > ${r}$`, why: `$\\sqrt{0} = 0$ IS defined in the real numbers, so $x = ${r}$ must be included.` },
              { text: `$x \\ge -${r}$`, why: 'Flipped the sign when solving $x - r \\ge 0$.' },
              { text: `All real numbers`, why: `Negative inputs like $x = ${r - 4}$ make $\\sqrt{${r - 4 - r}}$ non-real.` },
            ]
          : [
              { text: `$x = -${r}$`, why: `At $x = -${r}$, the denominator is $-${2 * r} \\neq 0$, which is completely valid.` },
              { text: `$x = 0$`, why: `At $x = 0$, $f(0) = -\\frac{1}{${r}}$ is defined.` },
              { text: `$x = 1$`, why: 'Setting the numerator to $1$ does not break division.' },
            ],
        hints: [isSqrt ? `Inside $\\sqrt{\\text{expression}}$, require $\\text{expression} \\ge 0$.` : `A fraction breaks only when its denominator equals $0$.`],
        solutionSteps: [isSqrt ? `$x - ${r} \\ge 0 \\implies x \\ge ${r}$` : `$x - ${r} = 0 \\implies x = ${r}$ excluded`],
        explanation: isSqrt ? `Include zero under a square root: $x \\ge ${r}$.` : `Never divide by zero: $x \\neq ${r}$.`,
        commonTrap: isSqrt ? 'Writing $>$ instead of $\\ge$ for square-root domains.' : 'Picking $x = 0$ instead of the root of the denominator.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'avg_rate') {
      const a = rInt(rng, 1, 3);
      const x1 = rInt(rng, 1, 3);
      const x2 = x1 + rInt(rng, 2, 4);
      const y1 = a * x1 * x1;
      const y2 = a * x2 * x2;
      const rate = a * (x1 + x2);
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Find the average rate of change of $f(x) = ${a}x^2$ over the interval $[${x1}, ${x2}]$.`,
        correct: `$${rate}$`,
        correctWhy: `$\\frac{f(${x2}) - f(${x1})}{${x2} - ${x1}} = \\frac{${y2} - ${y1}}{${x2 - x1}} = ${rate}$.`,
        traps: [
          { text: `$${y2 - y1}$`, why: `Forgot to divide by the interval width $${x2 - x1}$.` },
          { text: `$${2 * a * x2}$`, why: `Computed the instantaneous derivative at $x = ${x2}$ instead of average rate across $[${x1}, ${x2}]$.` },
          { text: `$${rate + a}$`, why: 'Arithmetic slip when evaluating $f(x_2) - f(x_1)$.' },
        ],
        hints: [`Compute $f(${x1}) = ${y1}$ and $f(${x2}) = ${y2}$.`, `Divide the change in output by $${x2 - x1}$.`],
        solutionSteps: [`$f(${x2}) - f(${x1}) = ${y2} - ${y1} = ${y2 - y1}$`, `Avg rate $= \\frac{${y2 - y1}}{${x2 - x1}} = ${rate}$`],
        explanation: `Average rate of change is just the slope of the secant line joining $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
        commonTrap: 'Forgetting to divide by $b - a$.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'transform_shift') {
      const h = rInt(rng, 2, 7);
      const k = rInt(rng, 1, 6);
      const right = i % 2 === 0;
      const up = i % 3 !== 0;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Compared to $y = f(x)$, how does the graph of $y = f(x ${right ? '-' : '+'} ${h}) ${up ? '+' : '-'} ${k}$ shift?`,
        correct: `${h} units ${right ? 'right' : 'left'}, ${k} units ${up ? 'up' : 'down'}`,
        correctWhy: `Inside the parentheses, $x - h$ shifts RIGHT and $x + h$ shifts LEFT (counter-intuitive!). Outside, $+k$ shifts UP and $-k$ shifts DOWN.`,
        traps: [
          { text: `${h} units ${right ? 'left' : 'right'}, ${k} units ${up ? 'up' : 'down'}`, why: 'Horizontal shifts act opposite to the visible sign inside $f(x \\pm h)$.' },
          { text: `${h} units ${right ? 'right' : 'left'}, ${k} units ${up ? 'down' : 'up'}`, why: 'Vertical shifts follow the exact sign outside the function.' },
          { text: `${k} units ${right ? 'right' : 'left'}, ${h} units ${up ? 'up' : 'down'}`, why: 'Swapped horizontal ($h$) and vertical ($k$) parameters.' },
        ],
        hints: [`To get the same output as $f(0)$, what must $x$ be in $f(x ${right ? '-' : '+'} ${h})$?`, `Outside $+k / -k$ shifts directly up/down.`],
        solutionSteps: [`Solve $x ${right ? '-' : '+'} ${h} = 0 \\implies x = ${right ? `+${h}` : `-${h}`}$ (${h} ${right ? 'right' : 'left'})`, `Outside constant ${up ? `+${k}` : `-${k}`} moves ${k} ${up ? 'up' : 'down'}`],
        explanation: `Inside shifts are opposite to the sign; outside shifts match the sign.`,
        desmosHint: `Graph $f(x) = x^2$ and $g(x) = (x - b)^2 + c$ and drag sliders $b, c$ to watch the vertex move!`,
        commonTrap: 'Reversing horizontal shift direction.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'exponent_rules') {
      const m = rInt(rng, 2, 5);
      const n = rInt(rng, 2, 4);
      const isPower = i % 2 === 1;
      const ans = isPower ? m * n : m + n;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: isPower
          ? `Simplify $(x^{${m}})^{${n}}$ for any nonzero $x$.`
          : `Simplify $x^{${m}} \\cdot x^{${n}}$ for any nonzero $x$.`,
        correct: `$x^{${ans}}$`,
        correctWhy: isPower
          ? `Power-of-a-power multiplies exponents: $${m} \\times ${n} = ${ans}$.`
          : `Multiplying matching bases adds exponents: $${m} + ${n} = ${ans}$.`,
        traps: [
          { text: `$x^{${isPower ? m + n : m * n}}$`, why: isPower ? 'Added exponents instead of multiplying.' : 'Multiplied exponents instead of adding.' },
          { text: `$${ans}x$`, why: 'Confused an exponent with a multiplying coefficient.' },
          { text: `$x^{${Math.abs(m - n) + 1}}$`, why: 'Incorrectly subtracted exponents (that is for division).' },
        ],
        hints: [isPower ? `Raising a power to a power repeats the base $${n}$ times.` : `Count the total number of $x$ factors multiplied together.`],
        solutionSteps: [isPower ? `$(x^{${m}})^{${n}} = x^{${m} \\cdot ${n}} = x^{${ans}}$` : `$x^{${m}} \\cdot x^{${n}} = x^{${m}+${n}} = x^{${ans}}$`],
        explanation: isPower ? `Power of a power → multiply exponents.` : `Same-base product → add exponents.`,
        commonTrap: 'Mixing up add-exponents vs multiply-exponents rules.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'radical_simplify') {
      const k = rInt(rng, 2, 6);
      const p = [2, 3, 5][rInt(rng, 0, 2)];
      const n = k * k * p;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Simplify $\\sqrt{${n}}$ completely.`,
        correct: `$${k}\\sqrt{${p}}$`,
        correctWhy: `Factor out the largest perfect square: $\\sqrt{${k * k} \\cdot ${p}} = \\sqrt{${k * k}}\\sqrt{${p}} = ${k}\\sqrt{${p}}$.`,
        traps: [
          { text: `$${p}\\sqrt{${k}}$`, why: `Pulled the non-square factor $${p}$ outside instead of $${k}$.` },
          { text: `$${k * k}\\sqrt{${p}}$`, why: `Forgot to take the square root of $${k * k}$ when pulling it outside.` },
          { text: `$${k + p}$`, why: 'Cannot combine coefficient and radicand by addition.' },
        ],
        hints: [`Find the largest perfect square dividing $${n}$.`, `$${n} = ${k * k} \\times ${p}$.`],
        solutionSteps: [`$\\sqrt{${n}} = \\sqrt{${k * k} \\cdot ${p}}$`, `$= ${k}\\sqrt{${p}}$`],
        explanation: `Extract perfect square factors out of the radical by taking their square root.`,
        commonTrap: 'Forgetting to take the square root of the extracted perfect square.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'quad_factor') {
      const r1 = rInt(rng, 1, 5);
      const r2 = rInt(rng, 2, 6);
      const b = -(r1 + r2);
      const c = r1 * r2;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `What are the solutions to $x^2 ${b}x + ${c} = 0$?`,
        visual: makeParabolaGraph(`y = x² ${b}x + ${c}`, 1, (r1 + r2) / 2, -Math.pow((r2 - r1) / 2, 2), 'x-intercepts are the roots of the quadratic.'),
        correct: `$x = ${r1}$ and $x = ${r2}$`,
        correctWhy: `Factor as $(x - ${r1})(x - ${r2}) = 0$. By the zero-product property, $x = ${r1}$ or $x = ${r2}$.`,
        traps: [
          { text: `$x = -${r1}$ and $x = -${r2}$`, why: 'Read the signs inside the factors directly instead of setting each factor equal to $0$.' },
          { text: `$x = ${r1 + r2}$ and $x = ${c}$`, why: 'Reported the sum and product instead of the two roots.' },
          { text: `$x = ${r1}$ only`, why: 'A quadratic with two distinct factors yields two solutions.' },
        ],
        hints: [`Find two numbers that multiply to $${c}$ and add to $${b}$.`, `Set each factor $(x - r) = 0$ to solve for $x$.`],
        solutionSteps: [`$x^2 ${b}x + ${c} = (x - ${r1})(x - ${r2}) = 0$`, `$x = ${r1}$ or $x = ${r2}$`],
        explanation: `Solve each factor equal to zero so the signs flip cleanly.`,
        desmosHint: `Graph $x^2 ${b}x + ${c}$ and locate where it crosses the $x$-axis.`,
        commonTrap: 'Forgetting to flip the signs when going from $(x - r) = 0$ to $x = r$.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'quad_vertex') {
      const a = rInt(rng, 1, 3);
      const h = rInt(rng, -4, 5);
      const k = rInt(rng, -5, 6);
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `What is the vertex of the parabola $y = ${a}(x ${h >= 0 ? '-' : '+'} ${Math.abs(h)})^2 ${k >= 0 ? '+' : '-'} ${Math.abs(k)}$?`,
        visual: makeParabolaGraph(`Vertex Form`, a, h, k, `Minimum point sits directly at (${h}, ${k}).`),
        correct: `$(${h}, ${k})$`,
        correctWhy: `In vertex form $y = a(x - h)^2 + k$, the vertex is directly $(h, k) = (${h}, ${k})$.`,
        traps: [
          { text: `$(${-h}, ${k})$`, why: `Flipped the sign of $h$ — recall the formula already has $(x - h)$.` },
          { text: `$(${h}, ${-k})$`, why: 'Incorrectly negated the vertical shift $k$.' },
          { text: `$(${k}, ${h})$`, why: 'Swapped $x$-coordinate $h$ and $y$-coordinate $k$.' },
        ],
        hints: [`Match to $y = a(x - h)^2 + k$.`, `What $x$ makes the squared term equal $0$?`],
        solutionSteps: [`Set $x ${h >= 0 ? '-' : '+'} ${Math.abs(h)} = 0 \\implies x = ${h}$`, `Then $y = ${k}$, so vertex is $(${h}, ${k})$`],
        explanation: `Vertex form shows the turning point immediately: $(h, k)$.`,
        commonTrap: 'Sign flip on the $h$ coordinate.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'discriminant') {
      const cases: Array<{ a: number; b: number; c: number; disc: number; ans: string }> = [
        { a: 1, b: 6, c: 9, disc: 0, ans: '1 real solution (repeated)' },
        { a: 1, b: 5, c: 2, disc: 17, ans: '2 distinct real solutions' },
        { a: 1, b: 2, c: 5, disc: -16, ans: '0 real solutions (2 complex)' },
      ];
      const pick = cases[(i + variantOffset) % 3];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `How many REAL solutions does $${pick.a}x^2 + ${pick.b}x + ${pick.c} = 0$ have?`,
        correct: pick.ans,
        correctWhy: `The discriminant is $\\Delta = b^2 - 4ac = ${pick.b}^2 - 4(${pick.a})(${pick.c}) = ${pick.disc}$.`,
        traps: [
          { text: '2 distinct real solutions', why: `That requires $\\Delta > 0$, not $\\Delta = ${pick.disc}$.` },
          { text: '1 real solution (repeated)', why: `That requires $\\Delta = 0$, not $\\Delta = ${pick.disc}$.` },
          { text: '0 real solutions (2 complex)', why: `That requires $\\Delta < 0$, not $\\Delta = ${pick.disc}$.` },
        ],
        hints: [`Compute $b^2 - 4ac$ without solving the full quadratic formula.`, `$>0 \\to 2$, $=0 \\to 1$, $<0 \\to 0$ real roots.`],
        solutionSteps: [`$\\Delta = ${pick.b}^2 - 4(${pick.a})(${pick.c}) = ${pick.disc}$`, `Matches: ${pick.ans}`],
        explanation: `The discriminant classifies real solution count in seconds.`,
        commonTrap: 'Forgetting the negative sign in $-4ac$ or squaring $b$ incorrectly.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'poly_eval_deg') {
      const deg = rInt(rng, 3, 6);
      const lead = [-3, -2, 2, 4][rInt(rng, 0, 3)];
      const even = deg % 2 === 0;
      const posLead = lead > 0;
      const desc = even
        ? posLead
          ? 'Both ends rise toward $+\\infty$'
          : 'Both ends fall toward $-\\infty$'
        : posLead
        ? 'Left falls to $-\\infty$, right rises to $+\\infty$'
        : 'Left rises to $+\\infty$, right falls to $-\\infty$';
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `What is the end behavior of $P(x) = ${lead}x^{${deg}} + 5x^2 - 1$?`,
        correct: desc,
        correctWhy: `The leading term $${lead}x^{${deg}}$ has ${even ? 'EVEN' : 'ODD'} degree and ${posLead ? 'POSITIVE' : 'NEGATIVE'} coefficient.`,
        traps: [
          { text: 'Both ends rise toward $+\\infty$', why: 'Requires even degree AND positive leading coefficient.' },
          { text: 'Both ends fall toward $-\\infty$', why: 'Requires even degree AND negative leading coefficient.' },
          { text: 'Left falls to $-\\infty$, right rises to $+\\infty$', why: 'Requires odd degree AND positive leading coefficient.' },
        ],
        hints: [`Ignore all lower-degree terms for huge $|x|$.`, `Check parity (even/odd) and sign of $${lead}x^{${deg}}$.`],
        solutionSteps: [`Leading term: $${lead}x^{${deg}}$`, `Degree ${deg} is ${even ? 'even' : 'odd'}, sign is ${posLead ? 'positive' : 'negative'}`],
        explanation: `For large $|x|$, only the highest-degree term controls the direction of the tails.`,
        commonTrap: 'Looking at the constant term or a non-leading term with a larger coefficient.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'rational_asymp') {
      const a = rInt(rng, 2, 7);
      const b = rInt(rng, 1, 5);
      const c = rInt(rng, 2, 6);
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `What is the horizontal asymptote of $f(x) = \\frac{${a}x + ${b}}{${c}x - 3}$?`,
        correct: `$y = \\frac{${a}}{${c}}$`,
        correctWhy: `Numerator and denominator have the same degree (1), so the horizontal asymptote is the ratio of leading coefficients: $y = ${a}/${c}$.`,
        traps: [
          { text: `$y = 0$`, why: 'Horizontal asymptote is $y = 0$ only when the denominator degree is strictly larger.' },
          { text: `$y = \\frac{${c}}{${a}}$`, why: 'Inverted the ratio (denominator over numerator).' },
          { text: `$x = \\frac{3}{${c}}$`, why: 'That is the VERTICAL asymptote (where the denominator equals 0), not horizontal!' },
        ],
        hints: [`Compare the highest power of $x$ on top and bottom.`, `Equal degrees $\\implies$ ratio of leading coefficients.`],
        solutionSteps: [`Degree top $= 1$, Degree bottom $= 1$`, `HA: $y = \\frac{${a}}{${c}}$`],
        explanation: `As $x \\to \\pm\\infty$, lower-degree constants become negligible leaving $\\frac{${a}x}{${c}x} = \\frac{${a}}{${c}}$.`,
        commonTrap: 'Confusing vertical asymptote ($x = \\dots$) with horizontal asymptote ($y = \\dots$).',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'pythag_trig') {
      const triples = [
        [3, 4, 5],
        [5, 12, 13],
        [6, 8, 10],
        [8, 15, 17],
      ];
      const [a, b, c] = triples[(i + variantOffset) % triples.length];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `A right triangle has legs of length $${a}$ and $${b}$. What is the hypotenuse $c$?`,
        visual: {
          kind: 'geometry_triangle',
          title: 'Right Triangle',
          sideA: String(a),
          sideB: String(b),
          hypotenuse: 'c = ?',
          rightAngle: true,
          highlight: 'c',
          caption: 'Apply a² + b² = c² with legs a and b.',
        },
        correct: `$${c}$`,
        correctWhy: `$c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a} + ${b * b}} = \\sqrt{${c * c}} = ${c}$.`,
        traps: [
          { text: `$${a + b}$`, why: 'Added the legs directly instead of squaring and taking the square root.' },
          { text: `$${c * c}$`, why: 'Stopped at $c^2$ without taking the square root!' },
          { text: `$${Math.abs(b - a) + 2}$`, why: 'Subtracted squares instead of adding them for the hypotenuse.' },
        ],
        hints: [`Use the Pythagorean Theorem: $a^2 + b^2 = c^2$.`, `Take the square root at the end.`],
        solutionSteps: [`$c^2 = ${a * a} + ${b * b} = ${c * c}$`, `$c = \\sqrt{${c * c}} = ${c}$`],
        explanation: `The hypotenuse is always the longest side opposite the $90^\\circ$ angle: $c = ${c}$.`,
        commonTrap: 'Forgetting to take the square root of $a^2 + b^2$.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'circle_area_arc') {
      const r = rInt(rng, 2, 8);
      const isArea = i % 2 === 0;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: isArea
          ? `What is the exact area of a circle with radius $r = ${r}$?`
          : `What is the exact circumference of a circle with radius $r = ${r}$?`,
        correct: isArea ? `$${r * r}\\pi$` : `$${2 * r}\\pi$`,
        correctWhy: isArea ? `$A = \\pi r^2 = \\pi (${r}^2) = ${r * r}\\pi$.` : `$C = 2\\pi r = 2\\pi(${r}) = ${2 * r}\\pi$.`,
        traps: [
          { text: isArea ? `$${2 * r}\\pi$` : `$${r * r}\\pi$`, why: isArea ? 'Used the circumference formula $2\\pi r$ instead of area $\\pi r^2$.' : 'Used the area formula $\\pi r^2$ instead of circumference $2\\pi r$.' },
          { text: `$${r}\\pi$`, why: 'Forgot to multiply by $2$ (or square $r$).' },
          { text: `$${2 * r * r}\\pi$`, why: 'Combined both formulas incorrectly.' },
        ],
        hints: [isArea ? `Area has square units: $\\pi r^2$.` : `Circumference is a length: $2\\pi r$.`],
        solutionSteps: [isArea ? `$A = \\pi (${r})^2 = ${r * r}\\pi$` : `$C = 2\\pi (${r}) = ${2 * r}\\pi$`],
        explanation: `Keep area ($\\pi r^2$) and circumference ($2\\pi r$) distinct by checking units (square vs linear).`,
        commonTrap: 'Swapping area and circumference formulas.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'unit_circle_rad') {
      const angles = [
        { deg: 30, rad: '$\\frac{\\pi}{6}$', cos: '$\\frac{\\sqrt{3}}{2}$', sin: '$\\frac{1}{2}$' },
        { deg: 45, rad: '$\\frac{\\pi}{4}$', cos: '$\\frac{\\sqrt{2}}{2}$', sin: '$\\frac{\\sqrt{2}}{2}$' },
        { deg: 60, rad: '$\\frac{\\pi}{3}$', cos: '$\\frac{1}{2}$', sin: '$\\frac{\\sqrt{3}}{2}$' },
        { deg: 120, rad: '$\\frac{2\\pi}{3}$', cos: '$-\\frac{1}{2}$', sin: '$\\frac{\\sqrt{3}}{2}$' },
      ];
      const pick = angles[(i + variantOffset) % angles.length];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `What is $\\sin(${pick.deg}^\\circ)$ in exact form?`,
        visual: {
          kind: 'unit_circle',
          title: `Unit Circle at ${pick.deg}°`,
          angleDeg: pick.deg,
          label: `${pick.deg}°`,
          cosLabel: pick.cos.replace(/\$/g, ''),
          sinLabel: pick.sin.replace(/\$/g, ''),
          caption: 'On the unit circle, sin(θ) is the y-coordinate and cos(θ) is the x-coordinate.',
        },
        correct: pick.sin,
        correctWhy: `At $${pick.deg}^\\circ$ (${pick.rad}), the $y$-coordinate on the unit circle is ${pick.sin}.`,
        traps: [
          { text: pick.cos, why: 'That is $\\cos(\\theta)$ (the $x$-coordinate), not $\\sin(\\theta)$!' },
          { text: `$-\\frac{1}{2}$`, why: `Sine is positive in Quadrants I and II ($0^\\circ$ to $180^\\circ$).` },
          { text: `$1$`, why: '$\\sin(\\theta) = 1$ occurs only at $90^\\circ$.' },
        ],
        hints: [`On the unit circle, $\\sin(\\theta) = y$ and $\\cos(\\theta) = x$.`, `Check the quadrant sign first.`],
        solutionSteps: [`Angle $= ${pick.deg}^\\circ =$ ${pick.rad}`, `$\\sin(${pick.deg}^\\circ) = y = ${pick.sin.replace(/\$/g, '')}$`],
        explanation: `Use unit circle coordinates $(x, y) = (\\cos\\theta, \\sin\\theta)$ to read exact trig values instantly.`,
        commonTrap: 'Swapping $\\sin$ ($y$) and $\\cos$ ($x$).',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'trig_identity') {
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Which expression is identically equal to $1 - \\sin^2(\\theta)$?`,
        correct: `$\\cos^2(\\theta)$`,
        correctWhy: `Rearranging the Pythagorean identity $\\sin^2\\theta + \\cos^2\\theta = 1$ gives $\\cos^2\\theta = 1 - \\sin^2\\theta$.`,
        traps: [
          { text: `$\\cos(\\theta)$`, why: 'Dropped the square! $1 - \\sin^2\\theta$ equals $\\cos^2\\theta$, not $\\cos\\theta$.' },
          { text: `$\\tan^2(\\theta)$`, why: '$\\tan^2\\theta = \\sec^2\\theta - 1$, not $1 - \\sin^2\\theta$.' },
          { text: `$-\\cos^2(\\theta)$`, why: 'Since $\\sin^2\\theta \\le 1$, $1 - \\sin^2\\theta$ is never negative.' },
        ],
        hints: [`Start from $\\sin^2\\theta + \\cos^2\\theta = 1$.`, `Subtract $\\sin^2\\theta$ from both sides.`],
        solutionSteps: [`$\\sin^2\\theta + \\cos^2\\theta = 1$`, `$\\cos^2\\theta = 1 - \\sin^2\\theta$`],
        explanation: `The Pythagorean identity $\\sin^2\\theta + \\cos^2\\theta = 1$ comes directly from $x^2 + y^2 = 1$ on the unit circle.`,
        commonTrap: 'Forgetting the square on $\\cos^2(\\theta)$.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'exp_growth') {
      const init = [100, 200, 50, 400][rInt(rng, 0, 3)];
      const ratePct = [10, 20, 25, 50][rInt(rng, 0, 3)];
      const base = Number((1 + ratePct / 100).toFixed(2));
      const t = 2;
      const ans = Math.round(init * Math.pow(base, t));
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `A population starts at $${init}$ and grows by $${ratePct}\\%$ per year. What is the population after $${t}$ years?`,
        visual: makeExponentialGraph(`Exponential Growth`, init, base, `Each year multiplies by ${base}, not adding a fixed number.`),
        correct: `$${ans}$`,
        correctWhy: `$P(${t}) = ${init}(${base})^{${t}} = ${init}(${(base * base).toFixed(4)}) = ${ans}$.`,
        traps: [
          { text: `$${init + 2 * (init * ratePct) / 100}$`, why: 'Used linear growth instead of compounding on Year 1’s larger balance!' },
          { text: `$${Math.round(init * base)}$`, why: `Only applied $${ratePct}\\%$ growth for 1 year instead of 2.` },
          { text: `$${init + ratePct * t}$`, why: 'Added percentage points as flat individuals.' },
        ],
        hints: [`Convert $${ratePct}\\%$ growth into multiplier $${base}$.`, `Compute $${init} \\cdot (${base})^2$.`],
        solutionSteps: [`$P(t) = ${init}(${base})^t$`, `$P(2) = ${init} \\cdot ${(base * base).toFixed(2)} = ${ans}$`],
        explanation: `Exponential growth multiplies repeatedly — Year 2 grows on top of Year 1's gain.`,
        commonTrap: 'Treating compound growth as simple linear addition.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'log_solve') {
      const base = [2, 3, 5, 10][rInt(rng, 0, 3)];
      const exp = rInt(rng, 2, 4);
      const val = Math.pow(base, exp);
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Evaluate $\\log_{${base}}(${val})$.`,
        correct: `$${exp}$`,
        correctWhy: `A logarithm asks for the exponent: "${base} to what power equals ${val}?" Since $${base}^{${exp}} = ${val}$, the answer is $${exp}$.`,
        traps: [
          { text: `$${val / base}$`, why: `Divided $${val}$ by $${base}$ instead of finding the exponent!` },
          { text: `$${base}$`, why: 'Reported the base instead of the exponent.' },
          { text: `$${exp + 1}$`, why: `$${base}^{${exp + 1}} = ${val * base} \\neq ${val}$.` },
        ],
        hints: [`Rewrite as $${base}^y = ${val}$.`, `Count how many times $${base}$ multiplies itself to make $${val}$.`],
        solutionSteps: [`$\\log_{${base}}(${val}) = y \\iff ${base}^y = ${val}$`, `$${base}^{${exp}} = ${val} \\implies y = ${exp}$`],
        explanation: `Always translate logarithms back into exponential form: $\\log_b(A) = y \\iff b^y = A$.`,
        commonTrap: 'Dividing $A / b$ instead of solving $b^y = A$.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'seq_arith_geom') {
      const a1 = rInt(rng, 2, 8);
      const d = rInt(rng, 3, 7);
      const n = rInt(rng, 6, 12);
      const an = a1 + (n - 1) * d;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `An arithmetic sequence starts at $a_1 = ${a1}$ with common difference $d = ${d}$. Find the $${n}$th term $a_{${n}}$.`,
        correct: `$${an}$`,
        correctWhy: `$a_{${n}} = a_1 + (n - 1)d = ${a1} + (${n - 1})(${d}) = ${an}$.`,
        traps: [
          { text: `$${a1 + n * d}$`, why: `Used $n$ steps instead of $(n - 1)$ steps from $a_1$ (classic fencepost error!).` },
          { text: `$${an - d}$`, why: `Used $(n - 2)$ steps instead of $(n - 1)$.` },
          { text: `$${a1 * d}$`, why: 'Multiplied first term by $d$ instead of adding $(n - 1)d$.' },
        ],
        hints: [`To reach term $${n}$ starting from term $1$, how many jumps of $${d}$ do you take?`, `Formula: $a_n = a_1 + (n - 1)d$.`],
        solutionSteps: [`$a_{${n}} = ${a1} + (${n}-1)(${d})$`, `$= ${a1} + ${(n - 1) * d} = ${an}$`],
        explanation: `Because the first term takes 0 jumps, the $n$th term takes exactly $(n - 1)$ jumps.`,
        commonTrap: 'Using $a_1 + nd$ instead of $a_1 + (n-1)d$.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'limit_deriv_power') {
      const coeff = rInt(rng, 2, 5);
      const pow = rInt(rng, 2, 4);
      const newC = coeff * pow;
      const newP = pow - 1;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Find the derivative $\\frac{d}{dx}\\left[${coeff}x^{${pow}} + 7\\right]$.`,
        correct: `$${newC}x${newP === 1 ? '' : `^{${newP}}`}$`,
        correctWhy: `Power Rule: bring down $${pow}$ to multiply $${coeff}$ (${newC}), reduce the exponent by $1$ ($x^{${newP}}$), and the constant $7$ differentiates to $0$.`,
        traps: [
          { text: `$${newC}x${newP === 1 ? '' : `^{${newP}}`} + 7$`, why: 'Forgot that the derivative of a standalone constant $7$ is $0$!' },
          { text: `$${newC}x^{${pow}}$`, why: 'Multiplied by the exponent but forgot to decrease the exponent by $1$.' },
          { text: `$${coeff}x^{${newP}}$`, why: 'Lowered the exponent without multiplying the coefficient by the old exponent.' },
        ],
        hints: [`Apply $\\frac{d}{dx}[cx^n] = c \\cdot n x^{n-1}$.`, `What is the slope of the flat line $y = 7$?`],
        solutionSteps: [`$\\frac{d}{dx}[${coeff}x^{${pow}}] = ${coeff}(${pow})x^{${newP}} = ${newC}x^{${newP}}$`, `$\\frac{d}{dx}[7] = 0$`],
        explanation: `Drop the exponent in front, subtract $1$ from the exponent, and eliminate constant terms.`,
        commonTrap: 'Keeping standalone constants unchanged after differentiating.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'chain_rule_ln') {
      const a = rInt(rng, 2, 5);
      const c = rInt(rng, 1, 6);
      const deriv = 2 * a;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Differentiate $f(x) = \\ln(${a}x^2 + ${c})$ using the Chain Rule.`,
        correct: `$\\frac{${deriv}x}{${a}x^2 + ${c}}$`,
        correctWhy: `Outer derivative of $\\ln(u)$ is $\\frac{1}{u}$, times inner derivative $u' = ${deriv}x$, giving $\\frac{${deriv}x}{${a}x^2 + ${c}}$.`,
        traps: [
          { text: `$\\frac{1}{${a}x^2 + ${c}}$`, why: 'Forgot to multiply by the inner derivative $u\' = 2ax$ (incomplete Chain Rule!).' },
          { text: `$\\frac{${a}x}{${a}x^2 + ${c}}$`, why: `Forgot to multiply $${a}$ by $2$ when differentiating $${a}x^2$.` },
          { text: `$\\frac{${deriv}x + ${c}}{${a}x^2 + ${c}}$`, why: `Incorrectly kept the constant $${c}$ in the inner derivative.` },
        ],
        hints: [`Let $u = ${a}x^2 + ${c}$.`, `Compute $\\frac{1}{u} \\cdot u'$.`],
        solutionSteps: [`Outer: $\\frac{1}{u} = \\frac{1}{${a}x^2 + ${c}}$`, `Inner: $u' = ${deriv}x$`, `Product: $\\frac{${deriv}x}{${a}x^2 + ${c}}$`],
        explanation: `For $\\ln(u)$, always remember the shortcut $\\frac{u'}{u}$.`,
        commonTrap: 'Skipping the inner derivative factor $u\'$.',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    if (family === 'logic_proof') {
      const items = [
        {
          p: 'What is the logical CONTRAPOSITIVE of the statement: "If $n$ is divisible by $4$, then $n$ is even"?',
          c: 'If $n$ is not even (odd), then $n$ is not divisible by $4$.',
          w: 'The contrapositive of $P \\implies Q$ is always $\\neg Q \\implies \\neg P$ and has the exact same truth value.',
          tr: [
            { text: 'If $n$ is even, then $n$ is divisible by $4$.', why: 'That is the CONVERSE ($Q \\implies P$), which is FALSE (counterexample: $n = 6$).' },
            { text: 'If $n$ is not divisible by $4$, then $n$ is not even.', why: 'That is the INVERSE ($\\neg P \\implies \\neg Q$), also FALSE (counterexample: $n = 6$).' },
            { text: '$n$ is divisible by $4$ if and only if $n$ is even.', why: 'Biconditional requires both directions to be true; here the converse fails.' },
          ],
        },
        {
          p: 'To disprove the universal claim "For every integer $n \\ge 1$, $n^2 + n + 41$ is prime," what is strictly sufficient?',
          c: 'A single counterexample integer $n \\ge 1$ for which $n^2 + n + 41$ is composite.',
          w: 'Disproving "for all" ($\\forall$) requires only ONE counterexample (here $n = 40$ gives $40^2+40+41 = 41^2$!).',
          tr: [
            { text: 'Proving it fails for infinitely many values of $n$.', why: 'Infinitely many failures are unnecessary; one counterexample refutes a universal statement.' },
            { text: 'Testing $n = 1, 2, 3, 4, 5$ and checking they are all prime.', why: 'Examples support intuition but never prove OR disprove a universal statement by themselves.' },
            { text: 'Showing the polynomial has no real roots.', why: 'Real roots do not determine primality of integer outputs.' },
          ],
        },
      ];
      const pick = items[(i + variantOffset) % items.length];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: pick.p,
        correct: pick.c,
        correctWhy: pick.w,
        traps: pick.tr,
        hints: [`Check the exact logical structure: $P \\implies Q$ vs $\\neg Q \\implies \\neg P$ vs counterexamples.`],
        solutionSteps: [`Identify hypothesis $P$ and conclusion $Q$.`, `Apply the exact logical equivalence or refutation rule.`],
        explanation: pick.w,
        commonTrap: 'Confusing the converse ($Q \\implies P$) with the contrapositive ($\\neg Q \\implies \\neg P$).',
        rotateBy: i + variantOffset,
      }));
      continue;
    }

    // synthesis_opt fallback
    const P = rInt(rng, 12, 30) * 2;
    const side = P / 4;
    const area = side * side;
    out.push(buildVerifiedMcq({
      id, skillId, unitNumber, conceptTag, difficulty,
      prompt: `A rectangle has fixed perimeter $${P}$ meters. What is the MAXIMUM possible area it can enclose?`,
      correct: `$${area}\\text{ m}^2$`,
      correctWhy: `With $w + l = ${P / 2}$, area $A = w(${P / 2} - w)$ is a downward parabola whose vertex occurs at $w = l = ${side}$, giving max area $${side}^2 = ${area}$.`,
      traps: [
        { text: `$${(side - 2) * (side + 2)}\\text{ m}^2$`, why: 'A non-square rectangle encloses strictly less area than a square with the same perimeter.' },
        { text: `$${P}\\text{ m}^2$`, why: 'Confused perimeter (meters) with area (square meters).' },
        { text: `$${Math.pow(P / 2, 2)}\\text{ m}^2$`, why: 'Forgot that perimeter equals $2(w + l)$, not $w + l$.' },
      ],
      hints: [`Write $l = ${P / 2} - w$ so $A(w) = w(${P / 2} - w)$.`, `Find the vertex of this downward parabola.`],
      solutionSteps: [`$2(w + l) = ${P} \\implies w + l = ${P / 2}$`, `Max area occurs when $w = l = ${side}$`, `$A_{\\max} = ${side}^2 = ${area}$`],
      explanation: `Among all rectangles with fixed perimeter, the square maximizes area (also proven instantly via AM-GM!).`,
      desmosHint: `Graph $A(x) = x*(${P / 2} - x)$ and hover over the peak of the parabola.`,
      commonTrap: 'Assuming a long thin rectangle maximizes area instead of the symmetric square.',
      rotateBy: i + variantOffset,
    }));
  }
  return out;
}
