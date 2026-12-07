/* IntegralX - expression tokenizer and Pratt parser */
(function(global){
  const FUNCTIONS=['sin','cos','tan','sec','csc','cot','asin','acos','atan','sinh','cosh','tanh','ln','log','exp','sqrt','abs'];
  function tokenize(input){
    const s=input.replace(/π/g,'pi').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');let out=[],i=0;
    while(i<s.length){if(/\s/.test(s[i])){i++;continue}const rest=s.slice(i);let m;
      if((m=rest.match(/^\d+(?:\.\d*)?(?:e[+-]?\d+)?/i))){out.push({type:'num',value:Number(m[0])});i+=m[0].length;continue}
      if((m=rest.match(/^[a-zA-Z_][a-zA-Z_0-9]*/))){out.push({type:'id',value:m[0]});i+=m[0].length;continue}
      if('+-*/^(),'.includes(s[i])){out.push({type:s[i],value:s[i]});i++;continue}throw Error('نماد نامعتبر: '+s[i]);
    }
    const expanded=[];
    for(let j=0;j<out.length;j++){
      const a=out[j],b=out[j+1]; expanded.push(a); if(!b) continue;
      const left = a.type==='num' || a.type==='id' || a.type===')';
      const right = b.type==='id' || b.type==='(' || (a.type===')' && b.type==='num');
      const functionCall = a.type==='id' && FUNCTIONS.includes(a.value.toLowerCase()) && b.type==='(';
      if(left && right && !functionCall) expanded.push({type:'*',value:'*'});
    }
    expanded.push({type:'eof'});return expanded;
  }
  function parse(input){const t=tokenize(input);let p=0;const peek=()=>t[p],take=()=>t[p++];
    function expression(min=0){let tok=take(),left;
      if(tok.type==='num')left={type:'num',value:tok.value};
      else if(tok.type==='id'){const name=tok.value.toLowerCase();if(name==='pi'||name==='e')left={type:'const',name};else if(FUNCTIONS.includes(name)&&peek().type==='('){take();const arg=expression();if(take().type!==')')throw Error('پرانتز تابع بسته نشده است.');left={type:'func',name,arg};}else left={type:'var',name};}
      else if(tok.type==='-')left={type:'neg',arg:expression(25)};
      else if(tok.type==='+')left=expression(25);
      else if(tok.type==='('){left=expression();if(take().type!==')')throw Error('پرانتز بسته نشده است.');}
      else throw Error('عبارت ریاضی قابل تشخیص نیست.');
      const bp={'+':10,'-':10,'*':20,'/':20,'^':30};while(bp[peek().type]>=min){const op=take().type,prec=bp[op],right=expression(prec+(op==='^'?0:1));left={type:'bin',op,left,right};}return left;
    }
    const ast=expression();if(peek().type!=='eof')throw Error('بخش اضافه یا عملگر نامعتبر در عبارت وجود دارد.');return ast;
  }
  function fmt(n){if(n.type==='num')return String(n.value);if(n.type==='const')return n.name==='pi'?'π':'e';if(n.type==='var')return n.name;if(n.type==='neg')return '-'+fmt(n.arg);if(n.type==='func')return n.name+'('+fmt(n.arg)+')';return '('+fmt(n.left)+' '+n.op+' '+fmt(n.right)+')';}
  function evaluate(n,vars={}){switch(n.type){case'num':return n.value;case'const':return n.name==='pi'?Math.PI:Math.E;case'var':if(n.name in vars)return vars[n.name];throw Error('مقدار متغیر '+n.name+' مشخص نشده است.');case'neg':return -evaluate(n.arg,vars);case'bin':{let a=evaluate(n.left,vars),b=evaluate(n.right,vars);return ({'+':()=>a+b,'-':()=>a-b,'*':()=>a*b,'/':()=>a/b,'^':()=>a**b})[n.op]();}case'func':{let x=evaluate(n.arg,vars);const f={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,ln:Math.log,log:Math.log10,exp:Math.exp,sqrt:Math.sqrt,abs:Math.abs,sec:v=>1/Math.cos(v),csc:v=>1/Math.sin(v),cot:v=>1/Math.tan(v)}[n.name];if(!f)throw Error('تابع پشتیبانی نمی‌شود: '+n.name);return f(x);}}}
  global.IntegralParser={parse,format:fmt,evaluate};
})(window);
