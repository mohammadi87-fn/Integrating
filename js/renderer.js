/* IntegralX - safe mathematical HTML renderer */
(function(g){
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function render(n,prec=0){if(n.type==='num')return esc(Number.isInteger(n.value)?n.value:Number(n.value.toPrecision(7)));if(n.type==='const')return n.name==='pi'?'π':'e';if(n.type==='var')return esc(n.name);if(n.type==='neg')return '−'+render(n.arg,25);if(n.type==='func'){if(n.name==='sqrt')return '√<span class="radicand">'+render(n.arg)+'</span>';if(n.name==='abs')return '|'+render(n.arg)+'|';if(n.name==='ln'&&n.arg.type==='func'&&n.arg.name==='abs')return 'ln|'+render(n.arg.arg)+'|';const names={asin:'sin⁻¹',acos:'cos⁻¹',atan:'tan⁻¹'};return '<span class="func-name">'+(names[n.name]||esc(n.name))+'</span>('+render(n.arg)+')';}
   if(n.type==='bin'){const p={'+':10,'-':10,'*':20,'/':20,'^':30}[n.op];if(n.op==='/')return '<span class="math-frac"><span class="num">'+render(n.left)+'</span><span class="den">'+render(n.right)+'</span></span>';if(n.op==='^')return render(n.left,30)+'<sup>'+render(n.right)+'</sup>';let op=n.op==='*'?' · ':n.op==='-'?' − ':' + ';let s=render(n.left,p)+op+render(n.right,p+1);return p<prec?'('+s+')':s;}return '?';}
 g.MathRenderer={render,escape:esc};
})(window);
