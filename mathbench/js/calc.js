// Safe expression evaluator (no eval) + number formatting.
const MathCalc = (() => {
  let angle = 'deg';
  const toRad = x => angle === 'deg' ? x * Math.PI / 180 : x;
  const fromRad = x => angle === 'deg' ? x * 180 / Math.PI : x;
  const fact = n => {
    if (n < 0 || !Number.isInteger(n)) throw new Error('Factorial needs a whole number, 0 or higher');
    if (n > 170) throw new Error('Factorial is too large');
    let r = 1; for (let i = 2; i <= n; i++) r *= i; return r;
  };
  const fns = {
    sin: x => Math.sin(toRad(x)), cos: x => Math.cos(toRad(x)), tan: x => Math.tan(toRad(x)),
    asin: x => fromRad(Math.asin(x)), acos: x => fromRad(Math.acos(x)), atan: x => fromRad(Math.atan(x)),
    ln: Math.log, log: Math.log10, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs
  };

  function evaluate(src) {
    const s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt');
    const re = /\s*(\d+\.?\d*|\.\d+|[a-z]+|\S)/y, tk = [];
    let m; while (re.lastIndex < s.length && (m = re.exec(s))) tk.push(m[1]);
    let i = 0;
    const peek = () => tk[i], next = () => tk[i++];
    const isNum = t => t && /^[\d.]/.test(t), isName = t => t && /^[a-z]/.test(t);

    function expr() {
      let v = term();
      while (peek() === '+' || peek() === '-') { const o = next(), r = term(); v = o === '+' ? v + r : v - r; }
      return v;
    }
    function term() {
      let v = unary();
      for (;;) {
        const t = peek();
        if (t === '*' || t === '/') {
          next(); const r = unary();
          if (t === '/' && r === 0) throw new Error('Cannot divide by zero');
          v = t === '*' ? v * r : v / r;
        } else if (isNum(t) || isName(t) || t === '(') v *= unary(); // implicit: 2(3), 2π
        else return v;
      }
    }
    function unary() {
      if (peek() === '-') { next(); return -unary(); }
      if (peek() === '+') { next(); return unary(); }
      return power();
    }
    function power() {
      const b = postfix();
      if (peek() === '^') { next(); return Math.pow(b, unary()); }
      return b;
    }
    function postfix() {
      let v = primary();
      for (;;) {
        if (peek() === '!') { next(); v = fact(v); }
        else if (peek() === '%') { next(); v /= 100; }
        else return v;
      }
    }
    function primary() {
      const t = next();
      if (t === undefined) throw new Error('The expression is incomplete');
      if (isNum(t)) { const n = Number(t); if (isNaN(n)) throw new Error('Check the number “' + t + '”'); return n; }
      if (t === '(') { const v = expr(); if (next() !== ')') throw new Error('Missing a closing bracket'); return v; }
      if (isName(t)) {
        if (t === 'pi') return Math.PI;
        if (t === 'e') return Math.E;
        if (fns[t]) {
          if (next() !== '(') throw new Error(t + ' needs brackets, like ' + t + '(30)');
          const v = expr(); if (next() !== ')') throw new Error('Missing a closing bracket');
          return fns[t](v);
        }
        throw new Error('Unknown name “' + t + '”');
      }
      throw new Error('Unexpected “' + t + '”');
    }
    const v = expr();
    if (i < tk.length) throw new Error('Unexpected “' + peek() + '”');
    if (!isFinite(v)) throw new Error('The result is not a real number');
    return parseFloat(v.toPrecision(12));
  }

  function fmt(n) {
    if (typeof n !== 'number' || isNaN(n)) return '—';
    if (!isFinite(n)) return n > 0 ? '∞' : '−∞';
    const r = parseFloat(n.toPrecision(12));
    if (Math.abs(r) >= 1e15 || (r !== 0 && Math.abs(r) < 1e-9)) return r.toExponential(6).replace(/\.?0+e/, 'e');
    return r.toLocaleString('en', { maximumFractionDigits: 10 });
  }
  return { evaluate, fmt, setAngle: a => { angle = a; } };
})();
if (typeof module !== 'undefined') module.exports = MathCalc;
