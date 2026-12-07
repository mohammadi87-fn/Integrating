/* IntegralX - symbolic integration rules and numerical fallback */
(function(g){
 const P=g.IntegralParser;
 const clone=n=>JSON.parse(JSON.stringify(n));
 const num=v=>({type:'num',value:v}), variable=v=>({type:'var',name:v}), bin=(op,left,right)=>({type:'bin',op,left,right}), func=(name,arg)=>({type:'func',name,arg});
 const isNum=(n,v)=>n&&n.type==='num'&&(v===undefined||n.value===v), isVar=(n,v)=>n&&n.type==='var'&&n.name===v;
 function depends(n,v){if(n.type==='var')return n.name===v;if(n.type==='num'||n.type==='const')return false;if(n.type==='neg')return depends(n.arg,v);if(n.type==='func')return depends(n.arg,v);return depends(n.left,v)||depends(n.right,v)}
 function simplify(n){if(!n)return n;if(n.type==='bin'){n.left=simplify(n.left);n.right=simplify(n.right);if(isNum(n.left)&&isNum(n.right)){let a=n.left.value,b=n.right.value;return num(({'+':()=>a+b,'-':()=>a-b,'*':()=>a*b,'/':()=>a/b,'^':()=>a**b})[n.op]())}if(n.op==='*'&&isNum(n.left,0)||n.op==='*'&&isNum(n.right,0))return num(0);if(n.op==='*'&&isNum(n.left,1))return n.right;if(n.op==='*'&&isNum(n.right,1))return n.left;if(n.op==='+'&&isNum(n.left,0))return n.right;if(n.op==='+'&&isNum(n.right,0))return n.left;if(n.op==='-'&&isNum(n.right,0))return n.left;if(n.op==='^'&&isNum(n.right,1))return n.left;if(n.op==='^'&&isNum(n.right,0))return num(1);}else if(n.type==='neg'){n.arg=simplify(n.arg);if(isNum(n.arg))return num(-n.arg.value);}return n;}
 function splitConstantProduct(n,v){if(n.type==='bin'&&n.op==='*'){if(!depends(n.left,v))return {c:n.left,f:n.right};if(!depends(n.right,v))return {c:n.right,f:n.left};}if(n.type==='bin'&&n.op==='/'&&!depends(n.right,v))return {c:bin('/',num(1),n.right),f:n.left};return null;}
 function linear(n,v){if(isVar(n,v))return {a:num(1),b:num(0)};if(!depends(n,v))return {a:num(0),b:n};if(n.type==='neg'){let z=linear(n.arg,v);return z&&{a:simplify({type:'neg',arg:z.a}),b:simplify({type:'neg',arg:z.b})};}if(n.type==='bin'&&['+','-'].includes(n.op)){let a=linear(n.left,v),b=linear(n.right,v);if(a&&b)return {a:simplify(bin(n.op,a.a,b.a)),b:simplify(bin(n.op,a.b,b.b))};}if(n.type==='bin'&&n.op==='*'){if(!depends(n.left,v)){let z=linear(n.right,v);return z&&{a:simplify(bin('*',n.left,z.a)),b:simplify(bin('*',n.left,z.b))};}if(!depends(n.right,v)){let z=linear(n.left,v);return z&&{a:simplify(bin('*',n.right,z.a)),b:simplify(bin('*',n.right,z.b))};}}return null;}
 function integrate(n,v,steps){
   if(!depends(n,v)){steps.push(['قاعده ثابت','هر عبارتی که به متغیر '+v+' وابسته نباشد، هنگام انتگرال‌گیری ثابت در نظر گرفته می‌شود.',P.format(n)+' · '+v]);return bin('*',clone(n),variable(v));}
   if(isVar(n,v)){steps.push(['قاعده توان','برای متغیر مستقل از رابطه توان استفاده می‌کنیم: توان یک واحد افزایش می‌یابد و بر توان جدید تقسیم می‌شود.','∫ '+v+' d'+v+' = '+v+'²/2']);return bin('/',bin('^',variable(v),num(2)),num(2));}
   if(n.type==='neg'){steps.push(['خارج کردن علامت منفی','علامت منفی را می‌توان از انتگرال خارج کرد.','∫ -f('+v+') d'+v+' = -∫ f('+v+') d'+v]);return {type:'neg',arg:integrate(n.arg,v,steps)};}
   if(n.type==='bin'&&(n.op==='+'||n.op==='-')){steps.push(['خطی بودن انتگرال','انتگرال مجموع یا تفاضل برابر مجموع یا تفاضل انتگرال‌هاست.','∫(f ± g) d'+v+' = ∫f d'+v+' ± ∫g d'+v]);return simplify(bin(n.op,integrate(n.left,v,steps),integrate(n.right,v,steps)));}
   const cp=splitConstantProduct(n,v);if(cp){steps.push(['ثابت‌گیری','ضریب مستقل از متغیر را از زیر انتگرال خارج می‌کنیم.','∫ c·f('+v+') d'+v+' = c ∫ f('+v+') d'+v]);return simplify(bin('*',cp.c,integrate(cp.f,v,steps)));}
   if(n.type==='bin'&&n.op==='/ '){/* reserved */}
   if(n.type==='bin'&&n.op==='^'&&isVar(n.left,v)&&!depends(n.right,v)&&n.right.type==='num'){
     let k=n.right.value;if(k===-1){steps.push(['انتگرال لگاریتمی','برای توان منفی یک از قدرمطلق و لگاریتم طبیعی استفاده می‌شود.','∫ 1/'+v+' d'+v+' = ln|'+v+'|']);return func('ln',func('abs',variable(v)));}
     if(k===-1)throw Error('');steps.push(['قاعده توان','از فرمول ∫xⁿ dx = xⁿ⁺¹/(n+1) استفاده می‌کنیم، به شرط n ≠ -1.','n = '+k]);return simplify(bin('/',bin('^',variable(v),num(k+1)),num(k+1)));
   }
   if(n.type==='bin'&&n.op==='/'&&isNum(n.left,1)&&isVar(n.right,v)){steps.push(['انتگرال ۱ بر x','این حالت، انتگرال لگاریتم طبیعی است.','∫ 1/'+v+' d'+v+' = ln|'+v+'|']);return func('ln',func('abs',variable(v)));}
   if(n.type==='func'){
     const L=linear(n.arg,v);if(L&&!(isNum(L.a,0))){const a=L.a,b=L.b;let primitive;
       if(n.name==='sin')primitive={type:'neg',arg:bin('/',func('cos',clone(n.arg)),clone(a))};
       else if(n.name==='cos')primitive=bin('/',func('sin',clone(n.arg)),clone(a));
       else if(n.name==='exp')primitive=bin('/',func('exp',clone(n.arg)),clone(a));
       else if(n.name==='sec'&&n.arg.type==='var')primitive=func('ln',func('abs',bin('+',func('sec',clone(n.arg)),func('tan',clone(n.arg)))));
       else if(n.name==='tan'&&n.arg.type==='var')primitive={type:'neg',arg:func('ln',func('abs',func('cos',clone(n.arg))))};
       else if(n.name==='sqrt'&&isVar(n.arg,v))primitive=bin('/',bin('^',variable(v),num(1.5)),num(1.5));
       if(primitive){steps.push(['جایگذاری خطی','داخل تابع از فرم a·'+v+' + b است؛ با جایگذاری u = a·'+v+' + b، ضریب 1/a وارد جواب می‌شود.','u = '+P.format(a)+'·'+v+' + '+P.format(b)]);if(['sin','cos','exp'].includes(n.name))return simplify(primitive);return primitive;}
     }
   }
   throw Error('برای این عبارت هنوز قاعده نمادین مطمئنی در موتور تعریف نشده است. می‌توان برای انتگرال معین، تقریب عددی را امتحان کرد.');
 }
 function simpson(ast,v,a,b,segments=4000){if(!Number.isFinite(a)||!Number.isFinite(b))throw Error('حدود باید عدد متناهی باشند.');if(a===b)return 0;let n=segments;if(n%2)n++;let h=(b-a)/n,sum=P.evaluate(ast,{[v]:a})+P.evaluate(ast,{[v]:b});for(let i=1;i<n;i++)sum+=(i%2?4:2)*P.evaluate(ast,{[v]:a+i*h});return sum*h/3;}
 g.IntegralEngine={integrate,simpson,simplify,depends};
})(window);
