(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { evaluate, fmt, setAngle } = MathCalc;
  const num = id => { const v = $('#' + id).value.trim(); return v === '' ? NaN : Number(v); };
  const esc = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const ib = (id, l) => `<input class="ib" id="${id}" inputmode="decimal" autocomplete="off" aria-label="${l}">`;
  const fld = (id, l) => `<label class="f"><span>${l}</span><input id="${id}" inputmode="decimal" autocomplete="off"></label>`;
  const out = rows => `<dl class="out">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const note = (t, bad) => `<p class="note${bad ? ' bad' : ''}">${t}</p>`;
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const live = (el, fn) => { const run = () => { $('.result', el).innerHTML = fn(); }; el.addEventListener('input', run); run(); };
  const list = s => s.split(/[\s,;]+/).filter(Boolean).map(Number);
  const hist = [];

  /* ---------- Calculator ---------- */
  function calcView(el) {
    const keys = [['AC', 'clear', 'fn'], ['(', '(', 'op'], [')', ')', 'op'], ['÷', '÷', 'op'],
      ['7'], ['8'], ['9'], ['×', '×', 'op'], ['4'], ['5'], ['6'], ['−', '−', 'op'],
      ['1'], ['2'], ['3'], ['+', '+', 'op'], ['0'], ['.'], ['⌫', 'back', 'fn'], ['=', 'eq', 'eq']];
    const sci = [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['π', 'π'], ['ln', 'ln('], ['log', 'log('],
      ['√', '√('], ['e', 'e'], ['x²', '^2'], ['xʸ', '^'], ['n!', '!'], ['%', '%']];
    const btn = ([l, v, c]) => `<button type="button" data-v="${v || l}" class="${c || ''}">${l}</button>`;
    el.innerHTML = `<h1>Calculator</h1>
      <div class="screen"><input id="ex" aria-label="Expression" autocomplete="off" spellcheck="false" placeholder="0"><output id="pv" aria-live="polite"></output></div>
      <div class="tools"><button type="button" class="chip" id="sc" aria-pressed="false">Scientific</button><button type="button" class="chip" id="ang" hidden>Degrees</button></div>
      <div class="keys sci" id="sckeys" hidden>${sci.map(btn).join('')}</div>
      <div class="keys">${keys.map(btn).join('')}</div>
      <h2>History</h2><ol class="hist" id="hist"></ol>`;
    const ex = $('#ex', el), pv = $('#pv', el);
    const show = commit => {
      if (!ex.value.trim()) { pv.textContent = ''; pv.className = ''; return null; }
      try { const v = evaluate(ex.value); pv.textContent = '= ' + fmt(v); pv.className = ''; return v; }
      catch (e) { pv.textContent = commit ? e.message : ''; pv.className = commit ? 'bad' : ''; return null; }
    };
    const renderHist = () => {
      $('#hist', el).innerHTML = hist.slice(0, 8).map(([e, v], i) =>
        `<li><button type="button" data-h="${i}">${esc(e)} <b>= ${fmt(v)}</b></button></li>`).join('') ||
        '<li class="note">Your finished calculations appear here.</li>';
    };
    const equals = () => {
      const v = show(true); if (v === null) return;
      hist.unshift([ex.value, v]); ex.value = String(v); renderHist(); pv.textContent = '';
    };
    el.addEventListener('click', e => {
      const h = e.target.closest('[data-h]');
      if (h) { ex.value = hist[h.dataset.h][0]; show(); ex.focus(); return; }
      const b = e.target.closest('button[data-v]'); if (!b) return;
      const v = b.dataset.v;
      if (v === 'clear') { ex.value = ''; show(); }
      else if (v === 'back') {
        const s = ex.selectionStart, t = ex.selectionEnd;
        if (s !== t) ex.setRangeText('', s, t, 'end'); else if (s > 0) ex.setRangeText('', s - 1, s, 'end');
        ex.focus(); show();
      } else if (v === 'eq') equals();
      else { ex.setRangeText(v, ex.selectionStart, ex.selectionEnd, 'end'); ex.focus(); show(); }
    });
    ex.addEventListener('input', () => show());
    ex.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); equals(); } });
    $('#sc', el).onclick = e => {
      const on = $('#sckeys', el).hidden; $('#sckeys', el).hidden = !on; $('#ang', el).hidden = !on;
      e.currentTarget.setAttribute('aria-pressed', on);
    };
    $('#ang', el).onclick = e => {
      const rad = e.currentTarget.textContent === 'Degrees';
      e.currentTarget.textContent = rad ? 'Radians' : 'Degrees'; setAngle(rad ? 'rad' : 'deg'); show();
    };
    renderHist(); ex.focus();
  }

  /* ---------- Percentages ---------- */
  function percentView(el) {
    el.innerHTML = `<h1>Percentages</h1><p class="lead">Fill in the blanks in any sentence.</p>
      <div class="card"><p class="q">What is ${ib('p1a', 'Percent')} % of ${ib('p1b', 'Number')}?</p><p class="ans" id="p1r"></p></div>
      <div class="card"><p class="q">${ib('p2a', 'Part')} is what percent of ${ib('p2b', 'Whole')}?</p><p class="ans" id="p2r"></p></div>
      <div class="card"><p class="q">Percent change from ${ib('p3a', 'Old value')} to ${ib('p3b', 'New value')}</p><p class="ans" id="p3r"></p></div>`;
    const set = (id, v) => { $('#' + id).textContent = v; };
    el.addEventListener('input', () => {
      let a = num('p1a'), b = num('p1b');
      set('p1r', isNaN(a + b) ? '' : '= ' + fmt(a * b / 100));
      a = num('p2a'); b = num('p2b');
      set('p2r', isNaN(a + b) ? '' : b === 0 ? 'The whole can’t be 0' : '= ' + fmt(a / b * 100) + '%');
      a = num('p3a'); b = num('p3b');
      set('p3r', isNaN(a + b) ? '' : a === 0 ? 'The old value can’t be 0' : `${b >= a ? 'Increase' : 'Decrease'} of ${fmt(Math.abs((b - a) / a * 100))}%`);
    });
  }

  /* ---------- Fractions ---------- */
  function fractionView(el) {
    const fr = (n, d) => `<span class="fr">${ib(n, 'Numerator')}<i></i>${ib(d, 'Denominator')}</span>`;
    el.innerHTML = `<h1>Fractions</h1><p class="lead">Add, subtract, multiply or divide with whole numbers.</p>
      <div class="card frac-row">${fr('fa', 'fb')}<select id="fop" aria-label="Operation"><option>+</option><option>−</option><option>×</option><option>÷</option></select>${fr('fc', 'fd')}</div>
      <div class="result"></div>`;
    live(el, () => {
      const [a, b, c, d] = ['fa', 'fb', 'fc', 'fd'].map(num);
      if ([a, b, c, d].some(isNaN)) return '';
      if (![a, b, c, d].every(Number.isInteger)) return note('Use whole numbers for every numerator and denominator.', 1);
      if (b === 0 || d === 0) return note('A denominator can’t be 0.', 1);
      const o = $('#fop').value; let n, m;
      if (o === '+') { n = a * d + c * b; m = b * d; }
      else if (o === '−') { n = a * d - c * b; m = b * d; }
      else if (o === '×') { n = a * c; m = b * d; }
      else { if (c === 0) return note('You can’t divide by zero.', 1); n = a * d; m = b * c; }
      if (m < 0) { n = -n; m = -m; }
      const g = gcd(n, m) || 1; n /= g; m /= g;
      const w = Math.trunc(n / m), r = Math.abs(n) % m;
      return out([['Simplified', m === 1 ? fmt(n) : `${n}/${m}`],
        ['Mixed number', r === 0 ? fmt(w) : `${w !== 0 ? w + ' ' : n < 0 ? '-' : ''}${r}/${m}`],
        ['Decimal', fmt(n / m)]]);
    });
  }

  /* ---------- Quadratic ---------- */
  function quadView(el) {
    el.innerHTML = `<h1>Quadratic solver</h1><p class="lead">Solve ax² + bx + c = 0.</p>
      <div class="row">${fld('qa', 'a')}${fld('qb', 'b')}${fld('qc', 'c')}</div><div class="result"></div>`;
    live(el, () => {
      const [a, b, c] = ['qa', 'qb', 'qc'].map(num);
      if ([a, b, c].some(isNaN)) return '';
      if (a === 0) return note('“a” can’t be 0. That would be a straight line, not a quadratic.', 1);
      const D = b * b - 4 * a * c, rows = [['Discriminant (b² − 4ac)', fmt(D)]];
      if (D > 0) {
        const s = Math.sqrt(D);
        rows.push(['Roots', `x₁ = ${fmt((-b + s) / (2 * a))}<br>x₂ = ${fmt((-b - s) / (2 * a))}`], ['Type', 'Two real roots']);
      } else if (D === 0) rows.push(['Root', `x = ${fmt(-b / (2 * a))}`], ['Type', 'One repeated real root']);
      else {
        const re = -b / (2 * a), im = Math.abs(Math.sqrt(-D) / (2 * a));
        rows.push(['Roots', `x₁ = ${fmt(re)} + ${fmt(im)}i<br>x₂ = ${fmt(re)} − ${fmt(im)}i`], ['Type', 'Two complex roots']);
      }
      const vx = -b / (2 * a);
      rows.push(['Vertex', `(${fmt(vx)}, ${fmt(a * vx * vx + b * vx + c)})`]);
      return out(rows);
    });
  }

  /* ---------- Statistics ---------- */
  function statsView(el) {
    el.innerHTML = `<h1>Statistics</h1><p class="lead">Enter numbers separated by commas, spaces or new lines.</p>
      <label class="f"><span>Numbers</span><textarea id="sd" rows="4" placeholder="4, 8, 15, 16, 23, 42"></textarea></label><div class="result"></div>`;
    live(el, () => {
      const xs = list($('#sd').value); if (!xs.length) return '';
      if (xs.some(isNaN)) return note('Use numbers only, separated by commas or spaces.', 1);
      const n = xs.length, sum = xs.reduce((s, x) => s + x, 0), mean = sum / n, so = [...xs].sort((p, q) => p - q);
      const med = n % 2 ? so[(n - 1) / 2] : (so[n / 2 - 1] + so[n / 2]) / 2;
      const cnt = new Map(); xs.forEach(x => cnt.set(x, (cnt.get(x) || 0) + 1));
      const top = Math.max(...cnt.values());
      const modes = top === 1 ? 'No repeated value' : [...cnt].filter(([, v]) => v === top).map(([k]) => fmt(k)).join(', ');
      const ss = xs.reduce((s, x) => s + (x - mean) ** 2, 0), pv = ss / n, sv = n > 1 ? ss / (n - 1) : NaN;
      return out([['Count', n], ['Sum', fmt(sum)], ['Mean', fmt(mean)], ['Median', fmt(med)], ['Mode', modes],
        ['Smallest', fmt(so[0])], ['Largest', fmt(so[n - 1])], ['Range', fmt(so[n - 1] - so[0])],
        ['Variance (population)', fmt(pv)], ['Std deviation (population)', fmt(Math.sqrt(pv))],
        ['Variance (sample)', fmt(sv)], ['Std deviation (sample)', fmt(Math.sqrt(sv))]]);
    });
  }

  /* ---------- GCD, LCM, primes ---------- */
  function factor(n) {
    if (n === 1) return '1 has no prime factors';
    const f = []; let p = 2;
    while (p * p <= n) {
      let k = 0; while (n % p === 0) { n /= p; k++; }
      if (k) f.push(k > 1 ? `${p}<sup>${k}</sup>` : p);
      p += p === 2 ? 1 : 2;
    }
    if (n > 1) f.push(n);
    return f.join(' × ') + (f.length === 1 && typeof f[0] === 'number' ? ' (prime)' : '');
  }
  function factorsView(el) {
    el.innerHTML = `<h1>GCD, LCM and primes</h1><p class="lead">Enter whole numbers separated by commas.</p>
      <label class="f"><span>Numbers</span><input id="gl" autocomplete="off" placeholder="12, 18, 30"></label><div class="result"></div>`;
    live(el, () => {
      const xs = list($('#gl').value); if (!xs.length) return '';
      if (xs.some(x => !Number.isInteger(x) || x < 1 || x > 1e12)) return note('Use whole numbers from 1 to 1,000,000,000,000.', 1);
      const g = xs.reduce(gcd), l = xs.reduce((a, b) => a / gcd(a, b) * b);
      return out([['Greatest common divisor', fmt(g)], ['Least common multiple', Number.isSafeInteger(l) ? fmt(l) : 'Too large to show exactly'],
        ...xs.map(x => [`Prime factors of ${x}`, factor(x)])]);
    });
  }

  /* ---------- Router ---------- */
  const tools = [
    { id: 'calculator', name: 'Calculator', g: '=', view: calcView },
    { id: 'percent', name: 'Percentages', g: '%', view: percentView },
    { id: 'fractions', name: 'Fractions', g: '½', view: fractionView },
    { id: 'quadratic', name: 'Quadratic solver', g: 'x²', view: quadView },
    { id: 'statistics', name: 'Statistics', g: 'σ', view: statsView },
    { id: 'primes', name: 'GCD, LCM, primes', g: 'p', view: factorsView }
  ];
  const nav = $('nav');
  nav.innerHTML = tools.map(t => `<a href="#${t.id}" data-id="${t.id}"><span>${t.g}</span>${t.name}</a>`).join('');
  function route() {
    const t = tools.find(x => x.id === location.hash.slice(1)) || tools[0];
    $$('a', nav).forEach(a => a.setAttribute('aria-current', a.dataset.id === t.id ? 'page' : 'false'));
    const p = $('#panel'), s = document.createElement('section');
    p.replaceChildren(s); t.view(s); document.title = t.name + ' – Mathbench';
  }
  addEventListener('hashchange', route); route();
})();
