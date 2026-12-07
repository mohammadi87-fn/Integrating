/* IntegralX - polynomial extraction, real roots and inequality intervals */
(function (g) {
  const trim = a => { while (a.length > 1 && Math.abs(a[a.length - 1]) < 1e-12) a.pop(); return a; };
  const add = (a,b,sign=1) => trim(Array.from({length:Math.max(a.length,b.length)},(_,i)=>(a[i]||0)+sign*(b[i]||0)));
  const mul = (a,b) => { const r=Array(a.length+b.length-1).fill(0); a.forEach((x,i)=>b.forEach((y,j)=>r[i+j]+=x*y)); return trim(r); };
  const scale = (a,k) => trim(a.map(x=>x*k));
  const power = (a,n) => { let r=[1]; for(let i=0;i<n;i++)r=mul(r,a); return r; };
  function constant(ast) { return g.IntegralParser.evaluate(ast,{}); }
  function coefficients(ast, variable) {
    switch(ast.type) {
      case 'num': return [ast.value];
      case 'const': return [constant(ast)];
      case 'var': if(ast.name!==variable) throw Error('عبارت بیش از یک متغیر دارد؛ فقط چندجمله‌ای تک‌متغیره پشتیبانی می‌شود.'); return [0,1];
      case 'neg': return scale(coefficients(ast.arg,variable),-1);
      case 'bin': {
        const a=coefficients(ast.left,variable), b=coefficients(ast.right,variable);
        if(ast.op==='+')return add(a,b); if(ast.op==='-')return add(a,b,-1);
        if(ast.op==='*')return mul(a,b);
        if(ast.op==='/'){if(b.length!==1||Math.abs(b[0])<1e-14)throw Error('مخرج باید یک ثابت غیرصفر باشد.');return scale(a,1/b[0]);}
        if(ast.op==='^'){if(b.length!==1||!Number.isInteger(b[0])||b[0]<0||b[0]>30)throw Error('توان چندجمله‌ای باید عدد صحیحی بین صفر تا ۳۰ باشد.');return power(a,b[0]);}
        break;
      }
      default: throw Error('معادله و نامعادله این بخش باید چندجمله‌ای باشد؛ توابعی مثل sin و ln در این حل‌گر پشتیبانی نمی‌شوند.');
    }
    throw Error('عبارت چندجمله‌ای قابل تبدیل نیست.');
  }
  const evalPoly=(a,x)=>{let y=0;for(let i=a.length-1;i>=0;i--)y=y*x+a[i];return y;};
  const derivative=a=>trim(a.slice(1).map((v,i)=>v*(i+1)).concat(a.length<=1?[]:[]));
  const norm=a=>{a=trim(a.slice());const m=Math.max(...a.map(Math.abs));return m?a.map(v=>v/m):[0];};
  function rootsReal(coeff) {
    const a=norm(coeff), degree=a.length-1;
    if(degree<=0)return [];
    if(degree===1)return [-a[0]/a[1]];
    if(degree===2){const [c,b,aa]=a, d=b*b-4*aa*c;if(d < -1e-12)return [];if(Math.abs(d)<1e-12)return [-b/(2*aa)];const q=-.5*(b+Math.sign(b||1)*Math.sqrt(d));return [q/aa,c/q].sort((x,y)=>x-y);}
    const crit=rootsReal(derivative(a)).filter(Number.isFinite).sort((x,y)=>x-y);
    const lead=Math.abs(a[degree]);let bound=1;for(let i=0;i<degree;i++)bound=Math.max(bound,1+Math.abs(a[i])/lead);bound=Math.min(bound,1e8);
    const cuts=[-bound,...crit.filter(x=>x>-bound&&x<bound),bound];
    const roots=[];const addRoot=x=>{if(Number.isFinite(x)&&!roots.some(r=>Math.abs(r-x)<1e-7*Math.max(1,Math.abs(x))))roots.push(x);};
    const tol=1e-9;
    for(const x of crit)if(Math.abs(evalPoly(a,x))<tol)addRoot(x);
    for(let i=0;i<cuts.length-1;i++){
      let lo=cuts[i],hi=cuts[i+1],fl=evalPoly(a,lo),fh=evalPoly(a,hi);
      if(Math.abs(fl)<tol)addRoot(lo); if(Math.abs(fh)<tol)addRoot(hi);
      if(Math.abs(fl)<tol||Math.abs(fh)<tol||fl*fh>0)continue;
      for(let k=0;k<180;k++){const mid=(lo+hi)/2,fm=evalPoly(a,mid);if(Math.abs(fm)<1e-13||Math.abs(hi-lo)<1e-12*Math.max(1,Math.abs(mid))){lo=hi=mid;break;}if(fl*fm<=0){hi=mid;fh=fm;}else{lo=mid;fl=fm;}}
      addRoot((lo+hi)/2);
    }
    return roots.sort((x,y)=>x-y);
  }
  function fmt(x){if(Math.abs(x)<1e-9)return '0';return Number(x.toPrecision(9)).toString();}
  function polynomialText(a,v){let terms=[];for(let i=a.length-1;i>=0;i--){const c=a[i];if(Math.abs(c)<1e-10)continue;const abs=Math.abs(c),body=i===0?fmt(abs):(abs===1?'':fmt(abs))+(i===1?v:v+'^'+i);terms.push({sign:c<0?-1:1,body});}if(!terms.length)return '0';return terms.map((t,i)=>(i===0?(t.sign<0?'−':''):(t.sign<0?' − ':' + '))+t.body).join('');}
  function solveEquation(a){const degree=a.length-1;if(degree>12)throw Error('حداکثر درجه قابل پشتیبانی در این نسخه ۱۲ است.');const roots=rootsReal(a);if(degree===0)return {degree,roots,constant:a[0],exact:a[0]===0?'هر عدد حقیقی جواب است.':'معادله جواب حقیقی ندارد.'};if(degree===1)return {degree,roots,exact:'x = '+fmt(roots[0])};if(degree===2){const [c,b,aa]=a,d=b*b-4*aa*c;return {degree,roots,discriminant:d,exact:d<0?'Δ < 0؛ ریشه حقیقی ندارد.':d===0?'Δ = 0 ؛ x = '+fmt(roots[0]):'x = (−b ± √Δ) / (2a)\nΔ = '+fmt(d)+'\nx₁ ≈ '+fmt(roots[0])+' ، x₂ ≈ '+fmt(roots[1])};}return {degree,roots,exact:roots.length?roots.map((x,i)=>'x'+(i+1)+' ≈ '+fmt(x)).join(' ، '):'ریشه حقیقی ندارد.'};}
  function solveInequality(a,op){if(a.length-1>12)throw Error('حداکثر درجه قابل پشتیبانی در این نسخه ۱۲ است.');const roots=rootsReal(a),bounds=[-Infinity,...roots,Infinity],test=(x)=>{const y=evalPoly(a,x);if(op==='>')return y>1e-9;if(op==='>=')return y>=-1e-9;if(op==='<')return y< -1e-9;return y<=1e-9;};const intervals=[];for(let i=0;i<bounds.length-1;i++){const l=bounds[i],r=bounds[i+1],sample=!Number.isFinite(l)&&!Number.isFinite(r)?0:!Number.isFinite(l)?r-Math.max(1,Math.abs(r)+1):!Number.isFinite(r)?l+Math.max(1,Math.abs(l)+1):(l+r)/2;if(test(sample))intervals.push({l,r});}
    const inclusive=op==='>='||op==='<=';const parts=intervals.map(({l,r})=>(Number.isFinite(l)?(inclusive?'[':'('):'(')+(Number.isFinite(l)?fmt(l):'−∞')+', '+(Number.isFinite(r)?fmt(r):'+∞')+(Number.isFinite(r)?(inclusive?']':')'):')'));
    if(inclusive&&roots.length){for(const x of roots){if(Math.abs(evalPoly(a,x))<1e-7&&!intervals.some(({l,r})=>Math.abs(x-l)<1e-7*Math.max(1,Math.abs(x))||Math.abs(x-r)<1e-7*Math.max(1,Math.abs(x))))parts.push('{'+fmt(x)+'}');}}
    return {roots,intervals:parts,empty:parts.length===0};
  }
  g.PolynomialEngine={coefficients,rootsReal,solveEquation,solveInequality,polynomialText,formatNumber:fmt};
})(window);
