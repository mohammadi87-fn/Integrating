/* IntegralX - symbolic differentiation rules */
(function (g) {
  const N = value => ({ type: 'num', value });
  const V = name => ({ type: 'var', name });
  const C = name => ({ type: 'const', name });
  const F = (name, arg) => ({ type: 'func', name, arg });
  const B = (op, left, right) => ({ type: 'bin', op, left, right });
  const neg = arg => ({ type: 'neg', arg });
  const zero = n => n.type === 'num' && Math.abs(n.value) < 1e-14;
  const one = n => n.type === 'num' && Math.abs(n.value - 1) < 1e-14;

  function simplify(n) {
    if (!n) return n;
    if (n.type === 'num' || n.type === 'var' || n.type === 'const') return n;
    if (n.type === 'neg') {
      const a = simplify(n.arg);
      if (zero(a)) return N(0);
      if (a.type === 'num') return N(-a.value);
      if (a.type === 'neg') return a.arg;
      return neg(a);
    }
    if (n.type === 'func') return F(n.name, simplify(n.arg));
    const a = simplify(n.left), b = simplify(n.right);
    if (n.op === '+') { if (zero(a)) return b; if (zero(b)) return a; }
    if (n.op === '-') { if (zero(b)) return a; if (JSON.stringify(a) === JSON.stringify(b)) return N(0); }
    if (n.op === '*') { if (zero(a) || zero(b)) return N(0); if (one(a)) return b; if (one(b)) return a; }
    if (n.op === '/') { if (zero(a)) return N(0); if (one(b)) return a; }
    if (n.op === '^') { if (zero(b)) return N(1); if (one(b)) return a; if (one(a)) return N(1); }
    if (a.type === 'num' && b.type === 'num') {
      const x = a.value, y = b.value;
      const z = ({ '+': () => x + y, '-': () => x - y, '*': () => x * y, '/': () => x / y, '^': () => x ** y })[n.op]();
      if (Number.isFinite(z)) return N(z);
    }
    return B(n.op, a, b);
  }

  function derive(n, variable) {
    switch (n.type) {
      case 'num': case 'const': return N(0);
      case 'var': return N(n.name === variable ? 1 : 0);
      case 'neg': return neg(derive(n.arg, variable));
      case 'bin': {
        const u = n.left, v = n.right, du = derive(u, variable), dv = derive(v, variable);
        if (n.op === '+') return B('+', du, dv);
        if (n.op === '-') return B('-', du, dv);
        if (n.op === '*') return B('+', B('*', du, v), B('*', u, dv));
        if (n.op === '/') return B('/', B('-', B('*', du, v), B('*', u, dv)), B('^', v, N(2)));
        if (n.op === '^') {
          if (v.type === 'num') return B('*', B('*', v, B('^', u, N(v.value - 1))), du);
          return B('*', B('^', u, v), B('+', B('*', dv, F('ln', u)), B('*', v, B('/', du, u))));
        }
        throw Error('عملگر مشتق‌گیری پشتیبانی نمی‌شود.');
      }
      case 'func': {
        const u = n.arg, du = derive(u, variable);
        const sq = B('^', u, N(2));
        const rules = {
          sin: () => B('*', F('cos', u), du),
          cos: () => neg(B('*', F('sin', u), du)),
          tan: () => B('*', B('/', N(1), B('^', F('cos', u), N(2))), du),
          sec: () => B('*', B('*', F('sec', u), F('tan', u)), du),
          csc: () => neg(B('*', B('*', F('csc', u), F('cot', u)), du)),
          cot: () => neg(B('*', B('^', F('csc', u), N(2)), du)),
          asin: () => B('/', du, F('sqrt', B('-', N(1), sq))),
          acos: () => neg(B('/', du, F('sqrt', B('-', N(1), sq)))),
          atan: () => B('/', du, B('+', N(1), sq)),
          sinh: () => B('*', F('cosh', u), du),
          cosh: () => B('*', F('sinh', u), du),
          tanh: () => B('*', B('/', N(1), B('^', F('cosh', u), N(2))), du),
          ln: () => B('/', du, u),
          log: () => B('/', du, B('*', u, N(Math.LN10))),
          exp: () => B('*', F('exp', u), du),
          sqrt: () => B('/', du, B('*', N(2), F('sqrt', u)))
        };
        if (!rules[n.name]) throw Error('مشتق تابع «' + n.name + '» در این نسخه پیاده‌سازی نشده است.');
        return rules[n.name]();
      }
      default: throw Error('ساختار عبارت برای مشتق‌گیری شناخته نشد.');
    }
  }

  g.DerivativeEngine = { differentiate: (ast, variable) => simplify(derive(ast, variable)), simplify };
})(window);
