/* IntegralX - derivative, polynomial equation and inequality UI */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function error(id, message) { $(id).textContent = message; $(id).classList.remove('hidden'); }
  function clearError(id) { $(id).classList.add('hidden'); }
  function step(container, title, description, math='') {
    const el=document.createElement('article');el.className='step-item';
    const num=document.createElement('span');num.className='step-number';num.textContent=String($(container).children.length+1).padStart(2,'0');
    const body=document.createElement('div'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=title;p.textContent=description;body.append(h,p);
    if(math){const m=document.createElement('div');m.className='step-math';m.textContent=math;body.append(m);}el.append(num,body);$(container).append(el);
  }
  function validVariable(id){const v=$(id).value.trim();if(!/^[a-zA-Z]$/.test(v))throw Error('نام متغیر باید فقط یک حرف انگلیسی باشد؛ مانند x.');return v;}
  function showResult(prefix){$(prefix+'Empty').classList.add('hidden');$(prefix+'Output').classList.remove('hidden');}
  function collectDerivativeRules(ast, rules) {
    if(ast.type==='bin'){
      collectDerivativeRules(ast.left,rules);collectDerivativeRules(ast.right,rules);
      const map={'+':'قاعده جمع','-':'قاعده تفاضل','*':'قاعده ضرب','/':'قاعده خارج‌قسمت','^':'قاعده توان'};
      if(!rules.some(r=>r===map[ast.op]))rules.push(map[ast.op]);
    } else if(ast.type==='func'){
      collectDerivativeRules(ast.arg,rules);const chain='قاعده زنجیره‌ای برای تابع '+ast.name;
      if(!rules.includes(chain))rules.push(chain);
    } else if(ast.type==='neg')collectDerivativeRules(ast.arg,rules);
  }
  function solveDerivative(){clearError('derivativeError');try{
    const v=validVariable('derivativeVariable'),ast=IntegralParser.parse($('derivativeExpression').value),result=DerivativeEngine.differentiate(ast,v);
    showResult('derivative');$('derivativeMath').innerHTML='d/d'+esc(v)+' = '+MathRenderer.render(result);
    $('derivativeSteps').innerHTML='';const rules=[];collectDerivativeRules(ast,rules);
    step('derivativeSteps','شناسایی تابع','عبارت ورودی به درخت عبارت ریاضی تبدیل شد.', 'f('+v+') = '+IntegralParser.format(ast));
    if(!rules.length)step('derivativeSteps','مشتق ثابت یا متغیر','مشتق با قاعده پایه محاسبه شد.');
    rules.forEach(r=>step('derivativeSteps',r,'قاعده مشتق‌گیری متناسب با ساختار عبارت اعمال شد.'));
    step('derivativeSteps','ساده‌سازی','عبارت مشتق با حذف صفرها و یک‌ها و محاسبه ثابت‌های ساده مرتب شد.',"f′("+v+") = "+IntegralParser.format(result));
  }catch(e){error('derivativeError',e.message);}}
  function solveEquation(){clearError('equationError');try{
    const v=validVariable('equationVariable'),source=$('equationExpression').value,ast=IntegralParser.parse(source),coef=PolynomialEngine.coefficients(ast,v),res=PolynomialEngine.solveEquation(coef),poly=PolynomialEngine.polynomialText(coef,v);
    showResult('equation');$('equationCaption').textContent='درجه '+res.degree+' · چندجمله‌ای: '+poly;
    $('equationMath').textContent=res.exact;
    $('equationSteps').innerHTML='';step('equationSteps','استانداردسازی','معادله به فرم P('+v+') = 0 نوشته شد.',poly+' = 0');
    step('equationSteps','تشخیص درجه','بزرگ‌ترین توان غیرصفر متغیر، درجه معادله را تعیین می‌کند.','درجه = '+res.degree);
    if(res.degree===2){step('equationSteps','محاسبه ممیّز','برای معادله درجه دوم مقدار ممیّز بررسی می‌شود.','Δ = b² − 4ac = '+PolynomialEngine.formatNumber(res.discriminant));}
    if(res.degree>=3)step('equationSteps','یافتن ریشه‌های حقیقی','ریشه‌ها با روش عددیِ تقسیم بازه‌ها در نقاط بحرانی و دونیم‌سازی محاسبه شده‌اند؛ این خروجی تقریبی است.');
    if(res.roots.length){step('equationSteps','ریشه‌های حقیقی',res.degree<=2?'ریشه‌ها از رابطه تحلیلی به دست آمدند.':'ریشه‌های حقیقی به ترتیب صعودی مرتب شدند.',res.roots.map((x,i)=>v+(i+1)+' ≈ '+PolynomialEngine.formatNumber(x)).join(' ، '));}
    else if(res.degree>0)step('equationSteps','بررسی جواب','در اعداد حقیقی ریشه‌ای برای این چندجمله‌ای پیدا نشد.','مجموعه جواب حقیقی = ∅');
    if(res.degree===0)step('equationSteps','حالت ثابت','عبارت ورودی شامل متغیر نیست.');
  }catch(e){error('equationError',e.message);}}
  function solveInequality(){clearError('inequalityError');try{
    const v=validVariable('inequalityVariable'),ast=IntegralParser.parse($('inequalityExpression').value),coef=PolynomialEngine.coefficients(ast,v),op=$('inequalityOperator').value,res=PolynomialEngine.solveInequality(coef,op),poly=PolynomialEngine.polynomialText(coef,v),symbol=op.replace('>=','≥').replace('<=','≤');
    showResult('inequality');$('inequalityMath').textContent=res.empty?'∅':res.intervals.join(' ∪ ');
    $('inequalitySteps').innerHTML='';step('inequalitySteps','انتقال به فرم استاندارد','نامعادله به شکل P('+v+') '+symbol+' 0 بررسی می‌شود.',poly+' '+symbol+' 0');
    step('inequalitySteps','یافتن نقاط بحرانی','ریشه‌های حقیقی چندجمله‌ای، محور اعداد را به بازه‌های جدا تقسیم می‌کنند.',res.roots.length?res.roots.map(x=>PolynomialEngine.formatNumber(x)).join(' ، '):'ریشه حقیقی وجود ندارد.');
    step('inequalitySteps','تعیین علامت بازه‌ها','در هر بازه یک نقطه آزمایشی انتخاب و علامت چندجمله‌ای بررسی می‌شود.');
    step('inequalitySteps','مجموعه جواب',res.empty?'هیچ بازه‌ای شرط نامعادله را برقرار نمی‌کند.':'بازه‌های برقرارکننده شرط با اجتماع بازه‌ها نمایش داده شده‌اند.',res.empty?'∅':res.intervals.join(' ∪ '));
  }catch(e){error('inequalityError',e.message);}}
  document.querySelectorAll('.tool-tab').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('.tool-tab').forEach(b=>b.classList.toggle('active',b===btn));
    ['integralTool','derivativeTool','equationTool','inequalityTool'].forEach(id=>$(id).classList.toggle('hidden',id!==btn.dataset.tool));
  }));
  $('deriveBtn').addEventListener('click',solveDerivative);$('equationBtn').addEventListener('click',solveEquation);$('inequalityBtn').addEventListener('click',solveInequality);
  document.querySelectorAll('[data-fill]').forEach(btn=>btn.addEventListener('click',()=>{$(btn.dataset.fill).value=btn.dataset.value;}));
  [['derivativeExpression','deriveBtn'],['equationExpression','equationBtn'],['inequalityExpression','inequalityBtn']].forEach(([input,button])=>$(input).addEventListener('keydown',e=>{if(e.key==='Enter')$(button).click();}));
})();
