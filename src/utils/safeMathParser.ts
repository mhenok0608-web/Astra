/**
 * Safe recursive-descent math expression parser for the Desmos-style SVG graphing explorer.
 * Supports: +, -, *, /, ^, parentheses, variables x, a, b, c, constants pi & e,
 * and functions sin, cos, tan, sqrt, abs, ln, log, exp.
 * NEVER uses eval() or new Function().
 */

type Token =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

const FUNC_SET = new Set(['sin', 'cos', 'tan', 'sqrt', 'abs', 'ln', 'log', 'exp']);

function tokenize(input: string): Token[] {
  const s = input
    .toLowerCase()
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/\s+/g, '');

  const raw: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let j = i;
      let dotCount = 0;
      while (j < s.length && ((s[j] >= '0' && s[j] <= '9') || s[j] === '.')) {
        if (s[j] === '.') dotCount++;
        if (dotCount > 1) break;
        j++;
      }
      const num = Number(s.slice(i, j));
      if (!Number.isFinite(num)) return [];
      raw.push({ type: 'num', value: num });
      i = j;
    } else if (ch >= 'a' && ch <= 'z') {
      let j = i;
      while (j < s.length && s[j] >= 'a' && s[j] <= 'z') j++;
      const word = s.slice(i, j);
      if (FUNC_SET.has(word) || word === 'pi') {
        raw.push({ type: 'id', value: word });
      } else {
        // Split compact implicit multiplications like "ax" or "bx" or "cx" into single-letter ids
        for (const letter of word) {
          raw.push({ type: 'id', value: letter });
        }
      }
      i = j;
    } else if ('+-*/^'.includes(ch)) {
      raw.push({ type: 'op', value: ch });
      i++;
    } else if (ch === '(') {
      raw.push({ type: 'lparen' });
      i++;
    } else if (ch === ')') {
      raw.push({ type: 'rparen' });
      i++;
    } else {
      return [];
    }
  }

  // Insert implicit multiplication tokens (e.g. 2x -> 2*x, )( -> )*(, 2( -> 2*(, xsin(x) -> x*sin(x))
  const out: Token[] = [];
  for (let k = 0; k < raw.length; k++) {
    const cur = raw[k];
    if (k > 0) {
      const prev = raw[k - 1];
      const prevEndsVal =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'id' && !FUNC_SET.has(prev.value));
      const curStartsVal =
        cur.type === 'num' || cur.type === 'lparen' || cur.type === 'id';
      if (prevEndsVal && curStartsVal) {
        out.push({ type: 'op', value: '*' });
      }
    }
    out.push(cur);
  }
  return out;
}

export interface MathEnv {
  x: number;
  a: number;
  b: number;
  c: number;
}

export function compileMathExpression(
  expr: string
): ((env: MathEnv) => number) | null {
  const cleaned = expr.trim().replace(/^y\s*=\s*/i, '').replace(/^[fgh]\s*\(\s*x\s*\)\s*=\s*/i, '');
  if (!cleaned) return null;
  const tokens = tokenize(cleaned);
  if (tokens.length === 0) return null;

  return (env: MathEnv): number => {
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const parseExpr = (): number => {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parseUnary();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseUnary();
        left = op === '*' ? left * right : left / right;
      }
      return left;
    };

    const parseUnary = (): number => {
      if (peek()?.type === 'op') {
        const op = (peek() as { type: 'op'; value: string }).value;
        if (op === '+') {
          consume();
          return parseUnary();
        }
        if (op === '-') {
          consume();
          return -parseUnary();
        }
      }
      return parsePower();
    };

    const parsePower = (): number => {
      const base = parsePrimary();
      if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
        consume();
        const exp = parseUnary();
        return Math.pow(base, exp);
      }
      return base;
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (!tok) return NaN;
      if (tok.type === 'num') {
        consume();
        return tok.value;
      }
      if (tok.type === 'lparen') {
        consume();
        const val = parseExpr();
        if (peek()?.type === 'rparen') consume();
        return val;
      }
      if (tok.type === 'id') {
        consume();
        const name = tok.value;
        if (name === 'x') return env.x;
        if (name === 'a') return env.a;
        if (name === 'b') return env.b;
        if (name === 'c') return env.c;
        if (name === 'pi') return Math.PI;
        if (name === 'e') return Math.E;
        if (FUNC_SET.has(name)) {
          let arg = NaN;
          if (peek()?.type === 'lparen') {
            consume();
            arg = parseExpr();
            if (peek()?.type === 'rparen') consume();
          } else {
            arg = parseUnary();
          }
          switch (name) {
            case 'sin': return Math.sin(arg);
            case 'cos': return Math.cos(arg);
            case 'tan': return Math.tan(arg);
            case 'sqrt': return arg >= 0 ? Math.sqrt(arg) : NaN;
            case 'abs': return Math.abs(arg);
            case 'ln': return arg > 0 ? Math.log(arg) : NaN;
            case 'log': return arg > 0 ? Math.log10(arg) : NaN;
            case 'exp': return Math.exp(arg);
          }
        }
      }
      return NaN;
    };

    const result = parseExpr();
    if (pos !== tokens.length) return NaN;
    return Number.isFinite(result) ? result : NaN;
  };
}
