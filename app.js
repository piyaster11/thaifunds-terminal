(function(){
'use strict';
var D=window.DATA;
var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fdate(s){if(!s)return '';var p=s.split('-');return (+p[2])+' '+MON[+p[1]-1]+' '+p[0]}
var thb=function(n){return '฿'+Math.round(n).toLocaleString('en-US')};

/* ---------- build fund list (dedupe; 'Core' => Normal) ---------- */
var seen={},FUNDS=[];
['ThaiESG','RMF','SSF','core'].forEach(function(k){
  (D[k]||[]).forEach(function(f){
    if(seen[f.code])return; seen[f.code]=1;
    var cat=k==='ThaiESG'||(f.tags||[]).indexOf('ThaiESG')>=0?'ThaiESG':k==='RMF'?'RMF':k==='SSF'?'SSF':'Normal';
    FUNDS.push({f:f,cat:cat});
  });
});
var LABEL={ThaiESG:'Thai ESG',RMF:'RMF',SSF:'SSF',Normal:'Normal'};
var COUNT={All:FUNDS.length,ThaiESG:0,RMF:0,SSF:0,Normal:0};
FUNDS.forEach(function(x){COUNT[x.cat]++});
var asof=FUNDS.reduce(function(m,x){return x.f.last_date>m?x.f.last_date:m},'');
$('#asof').textContent='NAV as of '+fdate(asof);
/* Dynamic YTD labels */
var fundYear=function(f){return (+f.base_date.slice(0,4))+1};
function mostCommon(a){var c={},best=a[0];a.forEach(function(v){c[v]=(c[v]||0)+1;if(c[v]>c[best])best=v;});return best;}
var siteYear=mostCommon(FUNDS.map(function(x){return fundYear(x.f);}));
var siteBase=mostCommon(FUNDS.filter(function(x){return fundYear(x.f)===siteYear;}).map(function(x){return x.f.base_date;}));
document.title=document.title.replace(/YTD \d{4}/,'YTD '+siteYear);
var ytdDesc=document.querySelector('meta[name="description"]');
if(ytdDesc)ytdDesc.content=ytdDesc.content.replace(/\d{4} YTD return/,siteYear+' YTD return');
['.brand > span','#view-list','#view-mix'].forEach(function(sel){
  var root=document.querySelector(sel);if(!root)return;
  var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),n;
  while((n=walker.nextNode())){
    n.nodeValue=n.nodeValue.replace(/YTD \d{4}/g,'YTD '+siteYear)
      .replace(/YTD = \d{4} change from the .+? NAV to the latest NAV/,'YTD = '+siteYear+' change from the '+fdate(siteBase)+' NAV to the latest NAV')
      .replace(/historical \d{4} YTD/,'historical '+siteYear+' YTD');
  }
});

var state={cat:'All',q:'',sort:'ytd-desc',open:null};

/* ---------- pills ---------- */
var pills=$('#pills');
['All','ThaiESG','RMF','SSF','Normal'].forEach(function(c){
  var b=document.createElement('button');b.type='button';b.dataset.cat=c;
  b.setAttribute('aria-pressed',c==='All'?'true':'false');
  b.innerHTML=(c==='All'?'All':LABEL[c])+'<small>'+COUNT[c]+'</small>';
  pills.appendChild(b);
});
pills.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;state.cat=b.dataset.cat;
  [].forEach.call(pills.children,function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});render()});
$('#q').addEventListener('input',function(e){state.q=e.target.value.trim().toLowerCase();render()});
$('#sort').addEventListener('change',function(e){state.sort=e.target.value;render()});

function pct(v){return (v>0?'+':'')+v.toFixed(2)+'%'}
function detailHTML(x){
  var f=x.f,h='<dl>';
  h+='<dt>Name (TH)</dt><dd>'+esc(f.th)+'</dd>';
  h+='<dt>AMC</dt><dd>'+esc(f.amc)+'</dd>';
  h+='<dt>Class</dt><dd>'+esc(f.cls)+' · '+esc(f.asset)+'</dd>';
  h+='<dt>NAV start</dt><dd>'+f.base_nav+' <span class="dimv">('+fdate(f.base_date)+')</span></dd>';
  h+='<dt>NAV latest</dt><dd>'+f.last_nav+' <span class="dimv">('+fdate(f.last_date)+')</span></dd>';
  h+='<dt>YTD</dt><dd><b class="'+(f.ytd>=0?'pos':'neg')+'">'+pct(f.ytd)+'</b> <span class="dimv">(NAV change, same as Finnomena overview)</span></dd>';
  if(f.tr_ytd!=null)h+='<dt>Total Return (incl. div)</dt><dd><b class="'+(f.tr_ytd>=0?'pos':'neg')+'">'+pct(f.tr_ytd)+'</b> <span class="dimv">('+(f.flag?'calculated from Finnomena NAV history':'Finnomena total return')+(f.divs&&f.divs.length?', dividends reinvested':(', no '+fundYear(f)+' dividend'))+')</span></dd>';
  if(f.aum!=null)h+='<dt>Fund size</dt><dd>฿'+f.aum.toFixed(2)+' bn</dd>';
  if(f.divs&&f.divs.length)h+='<dt>'+fundYear(f)+' dividends</dt><dd>'+f.divs.map(function(d){return fdate(d[0])+': ฿'+d[1]}).join('<br>')+'</dd>';
  if(x.cat==='SSF')h+='<dt>Tax note</dt><dd>SSF no longer gives a new tax deduction (ended 31 Dec 2024).</dd>';
  h+='</dl>';
  if(f.flag)h+='<div class="flag">'+esc(f.flag)+'</div>';
  h+='<div class="links"><a href="'+esc(f.url)+'" target="_blank" rel="noopener">Finnomena fund page ↗</a><a href="'+esc(f.api)+'" target="_blank" rel="noopener">NAV data (API) ↗</a></div>';
  return h;
}
function render(){
  var q=state.q;
  var rows=FUNDS.filter(function(x){
    if(state.cat!=='All'&&x.cat!==state.cat)return false;
    if(!q)return true;
    return (x.f.code+' '+x.f.th+' '+x.f.amc+' '+x.f.cls+' '+LABEL[x.cat]).toLowerCase().indexOf(q)>=0;
  });
  rows.sort(function(a,b){
    if(state.sort==='ytd-asc')return a.f.ytd-b.f.ytd;
    if(state.sort==='code')return a.f.code.localeCompare(b.f.code);
    return b.f.ytd-a.f.ytd;
  });
  var ul=$('#funds');ul.innerHTML='';
  rows.forEach(function(x){
    var f=x.f,li=document.createElement('li');
    var open=state.open===f.code;
    li.innerHTML='<div class="row" role="button" tabindex="0" aria-expanded="'+open+'" data-code="'+esc(f.code)+'">'+
      '<div class="l"><div class="l1"><span class="code">'+esc(f.code)+'</span><span class="badge b-'+x.cat+'">'+LABEL[x.cat]+'</span></div>'+
      '<div class="l2">'+esc(f.amc)+' · '+esc(f.cls)+'</div>'+
      '<div class="l3"><a href="'+esc(f.url)+'" target="_blank" rel="noopener">Source: Finnomena ↗</a></div></div>'+
      '<div class="y"><b class="'+(f.ytd>=0?'pos':'neg')+'">'+pct(f.ytd)+'</b><i>YTD '+fundYear(f)+'</i>'+(f.divs&&f.divs.length&&f.tr_ytd!=null?'<i class="tr">incl. div '+pct(f.tr_ytd)+'</i>':'')+'</div></div>'+
      '<div class="detail"'+(open?'':' hidden')+'>'+(open?detailHTML(x):'')+'</div>';
    ul.appendChild(li);
  });
  $('#empty').hidden=rows.length>0;
  var n=rows.length;
  if(n){var ys=rows.map(function(x){return x.f.ytd}).sort(function(a,b){return a-b});
    var med=n%2?ys[(n-1)/2]:(ys[n/2-1]+ys[n/2])/2;
    $('#meta').textContent=n+' funds · median YTD '+pct(med)+' · best '+pct(ys[n-1])+' · worst '+pct(ys[0]);
  } else $('#meta').textContent='0 funds';
}
function toggle(row){
  var code=row.dataset.code;state.open=state.open===code?null:code;
  [].forEach.call(document.querySelectorAll('.row'),function(r){
    var o=r.dataset.code===state.open;r.setAttribute('aria-expanded',o);
    var d=r.nextElementSibling;d.hidden=!o;
    if(o){var x=FUNDS.filter(function(z){return z.f.code===code})[0];d.innerHTML=detailHTML(x)}else d.innerHTML='';
  });
}
$('#funds').addEventListener('click',function(e){if(e.target.closest('a'))return;var r=e.target.closest('.row');if(r)toggle(r)});
$('#funds').addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('row')){e.preventDefault();toggle(e.target)}});

/* ---------- tabs ---------- */
function showView(v){
  ['list','tax','mix','themes'].forEach(function(k){
    $('#view-'+k).hidden=k!==v;$('#tab-'+k).setAttribute('aria-selected',k===v?'true':'false');
  });
  if(v==='tax')calc();
  if(v==='mix')mixRender();
  if(history.replaceState)history.replaceState(null,'',(v==='tax'||v==='mix'||v==='themes')?'#'+v:location.pathname+location.search);
}
document.querySelector('.tabs').addEventListener('click',function(e){var b=e.target.closest('button');if(b)showView(b.dataset.view)});

/* ---------- tax calculator (Thai tax year 2026) ---------- */
var BR=[[150000,0],[300000,.05],[500000,.10],[750000,.15],[1000000,.20],[2000000,.25],[5000000,.30],[Infinity,.35]];
function tax(net){var t=0,lo=0;for(var i=0;i<BR.length;i++){var hi=BR[i][0];if(net>lo)t+=(Math.min(net,hi)-lo)*BR[i][1];lo=hi}return t}
function top(net){if(net<=150000)return 0;for(var i=0;i<BR.length;i++){if(net<=BR[i][0])return BR[i][1]}return .35}
function num(el){return Math.max(0,parseInt(String(el.value).replace(/[^0-9]/g,''),10)||0)}
function fmtIn(el){el.value=num(el).toLocaleString('en-US')}
var ssEdited=false;
var PRESETS=[[600000,'฿600k'],[1000000,'฿1M'],[1500000,'฿1.5M'],[2000000,'฿2M'],[3000000,'฿3M'],[5000000,'฿5M']];
var chips=$('#chips');
PRESETS.forEach(function(p){var b=document.createElement('button');b.type='button';b.dataset.v=p[0];b.textContent=p[1];chips.appendChild(b)});
chips.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;$('#salary').value=(+b.dataset.v).toLocaleString('en-US');$('#slider').value=b.dataset.v;calc()});
$('#salary').addEventListener('input',function(){var v=num($('#salary'));if(v)$('#salary').value=v.toLocaleString('en-US');if(v)$('#salary').value=v.toLocaleString('en-US');$('#slider').value=Math.min(v,6000000);calc()});
$('#salary').addEventListener('blur',function(){fmtIn($('#salary'))});
$('#slider').addEventListener('input',function(){$('#salary').value=(+$('#slider').value).toLocaleString('en-US');calc()});
['d-per','d-ss','d-pvd','d-oth'].forEach(function(id){
  var el=$('#'+id);
  el.addEventListener('input',function(){if(id==='d-ss')ssEdited=true;calc()});
  el.addEventListener('blur',function(){fmtIn(el)});
});

var RULES=[
 'Salary expense deduction: 50% of salary, max ฿100,000',
 'Personal allowance ฿60,000; Social Security max ฿9,000/yr (5% of wage capped at ฿15,000/month)',
 'Thai ESG (incl. ThaiESGX, shared limit): buy by 31 Dec 2026 → deduct up to 30% of assessable income, max ฿300,000; hold ≥5 years. Separate from the ฿500,000 retirement cap',
 'RMF: up to 30% of assessable income, and RMF + PVD/GPF + pension insurance together max ฿500,000/yr; hold until age 55 and ≥5 years, buy every year (one skip allowed)',
 'SSF: tax incentive expired 31 Dec 2024 – purchases from 1 Jan 2025 are NOT deductible, so SSF is excluded from the plan (existing units: keep the 10-year hold)',
 'Normal mutual funds: no tax deduction',
 'Progressive rates 0–35% on net income (table below)'
];
$('#rules').innerHTML=RULES.map(function(r){return '<li>'+esc(r)+'</li>'}).join('');
var lo=0;$('#br').innerHTML=BR.map(function(b){var r='<tr><td>'+(lo?'฿'+(lo+1).toLocaleString('en-US'):'฿0')+(b[0]===Infinity?' and above':' – ฿'+b[0].toLocaleString('en-US'))+'</td><td>'+(b[1]===0?'Exempt':(b[1]*100)+'%')+'</td></tr>';lo=b[0];return r}).join('');
var SRC=[
 ['Revenue Department (official): Personal Income Tax, rates & allowances','https://www.rd.go.th/english/6045.html'],
 ['SEC Thailand (official): Thai ESG tax incentive news','https://sec.or.th/EN/Pages/News_Detail.aspx?SECID=11028&NewsNo=170&NewsYear=2024&Lang=EN'],
 ['Thairath Money / Innovest X (23 Oct 2026): 2026 ThaiESG, ThaiESGX & RMF limits','https://en.thairath.co.th/money/personal_finance/wealth_management/2967890'],
 ['Bangkok Bank: Thai ESG tax benefits (2024–2026, ฿300,000)','https://www.bangkokbank.com/en/fragments/accordions/additional-information-for-thai-esg'],
 ['Deloitte tax@hand: Thai ESG incentives (Ministerial Regulation 390)','https://www.taxathand.com/article/34014/Thailand/2024/Personal-income-tax-incentives-provided-for-investments-in-Thai-ESG-funds'],
 ['MoneyMgmnt (Mar 2026): SSF expired 31 Dec 2024; Thai ESG & RMF limits','https://www.moneymgmnt.com/news/thailand-investment-tax-incentives-2025/'],
 ['Attori Law (Sep 2026): 2026 tax brackets & 50%/฿100k expense deduction','https://attorilaw.com/personal-income-tax-2026/']
];
$('#srcs').innerHTML=SRC.map(function(s){return '<li><a href="'+esc(s[1])+'" target="_blank" rel="noopener">'+esc(s[0])+' ↗</a></li>'}).join('');

function calc(){
  var S=num($('#salary'));
  var exp=Math.min(S*0.5,100000);
  $('#d-exp').value=Math.round(exp).toLocaleString('en-US');
  if(!ssEdited){$('#d-ss').value=Math.round(Math.min(9000,0.05*Math.min(S/12,15000)*12)).toLocaleString('en-US')}
  var per=num($('#d-per')),ss=Math.min(num($('#d-ss')),9000),pvd=num($('#d-pvd')),oth=num($('#d-oth'));
  var net0=Math.max(0,S-exp-per-ss-pvd-oth);
  var tax0=tax(net0);
  var capESG=Math.min(S*0.3,300000);
  var capRMF=Math.max(0,Math.min(S*0.3,500000-pvd));
  var needed=Math.max(0,net0-150000);          /* deduction beyond this saves nothing (already at 0% band) */
  var esg=Math.min(capESG,needed);
  var rmf=Math.min(capRMF,needed-esg);
  var net1=net0-esg-rmf,tax1=tax(net1);
  var saved=tax0-tax1,sESG=tax0-tax(net0-esg),sRMF=saved-sESG;
  var inv=esg+rmf;
  [].forEach.call(chips.children,function(b){b.classList.toggle('on',+b.dataset.v===S)});

  $('#saved').textContent=thb(saved);
  $('#savedsub').textContent=inv>0?('Invest '+thb(inv)+' → tax falls from '+thb(tax0)+' to '+thb(tax1)+' (≈ '+(saved/inv*100).toFixed(0)+'% of the amount comes back as tax saved)'):(tax0<=0?'No income tax payable at this salary – no deduction needed.':'No eligible purchase possible with these inputs.');

  var capNote=function(cap,used,name){return used<cap-1?('Legal cap '+thb(cap)+' – only '+thb(used)+' needed to reach the 0% band'):('Legal cap '+thb(cap)+(cap===S*0.3?' (30% of salary)':''))};
  var p='';
  p+='<div class="plan'+(esg>0?'':' off')+'"><div class="n"><b>Thai ESG <span class="badge b-ThaiESG">Thai ESG</span></b><div>'+capNote(capESG,esg)+' · hold ≥5 yrs · buy by 31 Dec 2026</div></div><div class="a"><b>'+thb(esg)+'</b><div>saves '+thb(sESG)+'</div></div></div>';
  p+='<div class="plan'+(rmf>0?'':' off')+'"><div class="n"><b>RMF <span class="badge b-RMF">RMF</span></b><div>'+capNote(capRMF,rmf)+(pvd?' (after PVD/pension '+thb(pvd)+' within ฿500k)':' · ฿500k combined retirement cap')+' · hold to age 55</div></div><div class="a"><b>'+thb(rmf)+'</b><div>saves '+thb(sRMF)+'</div></div></div>';
  p+='<div class="plan off"><div class="n"><b>SSF <span class="badge b-SSF">SSF</span></b><div>Tax deduction ended 31 Dec 2024 – new purchases give no deduction</div></div><div class="a"><b>฿0</b><div>not eligible</div></div></div>';
  p+='<div class="plan off"><div class="n"><b>Normal funds <span class="badge b-Normal">Normal</span></b><div>No tax deduction (invest only for returns)</div></div><div class="a"><b>฿0</b><div>no deduction</div></div></div>';
  p+='<div class="callout">Total to buy for max saving: <b>'+thb(inv)+'</b> ('+thb(esg)+' Thai ESG + '+thb(rmf)+' RMF). Thai ESG is filled first because its lock-up is shorter (5 years vs. age 55 for RMF).</div>';
  if(needed<=0&&tax0<=0)p+='<div class="callout warn">Your taxable income is already within the 0% band, so buying these funds saves no tax.</div>';
  else if(esg+rmf<needed-1)p+='<div class="callout warn">Both legal caps are used. Tax still payable after deductions: '+thb(tax1)+' (other allowances such as PVD, insurance or children can lower it further).</div>';
  else p+='<div class="callout">Buying more than '+thb(inv)+' would not reduce tax further for this salary.</div>';
  $('#plan').innerHTML=p;

  var row=function(a,b,c,cls){return '<tr'+(cls?' class="'+cls+'"':'')+'><td>'+a+'</td><td>'+b+'</td><td>'+c+'</td></tr>'};
  var pc=function(x){return (x*100).toFixed(0)+'%'};
  $('#cmp').innerHTML='<thead><tr><th></th><th>Before</th><th>After funds</th></tr></thead><tbody>'+
    row('Annual salary',thb(S),thb(S))+
    row('Deductions (expense, allowances, SS, PVD, other)',thb(S-net0),thb(S-net0))+
    row('Thai ESG + RMF',thb(0),thb(inv))+
    row('Taxable (net) income',thb(net0),thb(net1))+
    row('Top tax bracket',pc(top(net0)),pc(top(net1)))+
    row('Total tax payable',thb(tax0),thb(tax1),'t')+
    row('Effective tax rate',(S?tax0/S*100:0).toFixed(2)+'%',(S?tax1/S*100:0).toFixed(2)+'%')+
    row('Tax saved','',thb(saved),'t')+'</tbody>';
}

/* ---------- init ---------- */

/* ---------- Portfolio Mix ---------- */
var MIX_TYPES=['ThaiESG','RMF','Normal'];
var M={age:35,risk:3,mode:'risk',ret:7,types:{ThaiESG:true,RMF:true,Normal:false},amt:300000};
var RISK_NAME=['','Conservative','Moderate-Low','Balanced','Growth','Aggressive'];
var RISK_DESC=[
 '',
 'Protects capital first: mostly bonds and money-market funds, with a small equity slice.',
 'Mostly defensive, with some equity for modest growth; suits investors who dislike big swings.',
 'Balanced mix of bonds and equity; accepts moderate ups and downs for long-term growth.',
 'Equity-heavy with global, tech and growth funds; accepts sizable short-term drops.',
 'Maximum growth focus: mostly equity, tech and global funds; accepts large swings and losses.'
];
/* illustrative long-term annual return assumption by risk level (mapping only) */
var RISK_RET=[0,3.5,5,7,9,11];
/* illustrative long-term annual return assumptions by asset bucket (educational, not forecasts) */
var BUCKET_RET={fixed:2.5,core:7,growth:8.5,gold:5};
var BUCKETS=[
 {k:'growth',label:'Global / Growth / Tech',color:'#7c3aed'},
 {k:'core',label:'Core Thai Equity',color:'#059669'},
 {k:'gold',label:'Gold / Alternatives',color:'#d97706'},
 {k:'fixed',label:'Fixed Income / Defensive',color:'#2563eb'}
];
var GROWTH_CLS=/Global|US Equity|Technology|China|Vietnam|India|Health|Asia Pacific|Infrastructure|Other Global Sector|Foreign Investment Allocation/i;
function bucketOf(f){
  var c=f.cls||'',a=f.asset||'';
  if(a==='Commodities'||/Precious|Gold/i.test(c)||/Property|REIT/i.test(a))return 'gold';
  if(a==='Fixed Income'||/Conservative Allocation|Moderate Allocation/i.test(c))return 'fixed';
  if(GROWTH_CLS.test(c))return 'growth';
  return 'core'; /* Thai equity, SET50, aggressive allocation */
}
function roleOf(f,b){
  var c=f.cls||'',t=f.cat==='ThaiESG'?'Thai ESG ':f.cat==='RMF'?'RMF ':'';
  if(b==='fixed'){
    if(/Money Market/i.test(c))return 'Cash-like anchor (money market)';
    if(/Conservative|Moderate/i.test(c))return 'Defensive balanced anchor';
    if(/Short/i.test(c))return 'Low-volatility short-term bond anchor';
    return 'Defensive bond anchor';
  }
  if(b==='gold')return /Property|REIT/i.test(f.asset||'')?'Property / REIT diversifier':'Gold diversifier';
  if(b==='growth'){
    if(/Technology/i.test(c))return 'Tech / growth engine';
    if(/Health/i.test(c))return 'Healthcare growth exposure';
    if(/US Equity/i.test(c))return 'US equity growth';
    if(/Global/i.test(c))return 'Global equity diversification';
    if(/Foreign/i.test(c))return 'Global multi-asset growth';
    return 'International growth exposure';
  }
  if(/Aggressive/i.test(c))return 'Core '+t+'equity-tilted mix';
  if(/SET 50/i.test(c))return 'Core Thai large-cap index';
  return 'Core '+t+'Thai equity';
}
function targets(){
  var eq=Math.max(15,Math.min(95,110-M.age+(M.risk-3)*10));
  var gshare=[0,.15,.25,.35,.45,.55][M.risk];
  var gold=[0,0,5,5,10,10][M.risk];
  if(M.age>=55&&M.risk<=3)gold=Math.max(gold,5);
  var growth=eq*gshare, core=eq-growth, fixed=100-eq-gold;
  if(fixed<0){gold+=fixed;fixed=0}
  var r=function(x){return Math.round(x/5)*5};
  var t={growth:r(growth),core:r(core),gold:r(gold)};
  t.fixed=100-t.growth-t.core-t.gold;
  if(t.fixed<0){t.core+=t.fixed;t.fixed=0}
  return {t:t,eq:eq};
}
function riskFromRet(x){var best=1,bd=1e9;for(var i=1;i<=5;i++){var d=Math.abs(RISK_RET[i]-x);if(d<bd){bd=d;best=i}}return best}
function fmtTHB(n){return '฿'+Math.round(n).toLocaleString('en-US')}

function buildMix(){
  var T=targets(),t=T.t;
  var pool=FUNDS.filter(function(x){return M.types[x.cat]}).map(function(x){return {x:x,b:bucketOf(x.f)}});
  var avail={};BUCKETS.forEach(function(b){avail[b.k]=pool.filter(function(p){return p.b===b.k}).length});
  /* move weight of empty buckets to the closest available bucket */
  var order={fixed:['fixed','gold','core','growth'],gold:['gold','fixed','core','growth'],core:['core','growth','fixed','gold'],growth:['growth','core','gold','fixed']};
  var w={},notes=[];BUCKETS.forEach(function(b){w[b.k]=t[b.k]});
  BUCKETS.forEach(function(b){
    if(w[b.k]>0&&!avail[b.k]){
      var to=order[b.k].filter(function(k){return avail[k]})[0];
      if(to){w[to]+=w[b.k];notes.push('No '+b.label.toLowerCase()+' fund in the selected types, so that share goes to '+BUCKETS.filter(function(z){return z.k===to})[0].label.toLowerCase()+'.')}
      w[b.k]=0;
    }
  });
  var active=BUCKETS.filter(function(b){return w[b.k]>0&&avail[b.k]});
  var n=active.length, counts={};
  active.forEach(function(b){counts[b.k]=1});
  var total=n, maxF=5;
  /* extra slots to largest buckets */
  var sorted=active.slice().sort(function(a,b){return w[b.k]-w[a.k]});
  var want=Math.max(3,Math.min(5,n+1));
  var i=0;while(total<want&&sorted.length){var b=sorted[i%sorted.length];if(counts[b.k]<Math.min(2,avail[b.k])&&w[b.k]>=15){counts[b.k]++;total++}i++;if(i>20)break}
  i=0;while(total<3&&sorted.length){var b2=sorted[i%sorted.length];if(counts[b2.k]<avail[b2.k]){counts[b2.k]++;total++}i++;if(i>20)break}
  var usedAmc={},usedCls={},picks=[];
  active.forEach(function(b){
    var cand=pool.filter(function(p){return p.b===b.k}).sort(function(a,c){return c.x.f.ytd-a.x.f.ytd||(c.x.f.aum||0)-(a.x.f.aum||0)});
    var got=[];
    for(var pass=0;pass<3&&got.length<counts[b.k];pass++){
      for(var j=0;j<cand.length&&got.length<counts[b.k];j++){
        var f=cand[j].x.f;if(got.indexOf(cand[j])>=0)continue;
        if(pass===0&&(usedAmc[f.amc]||usedCls[f.cls]))continue;
        if(pass===1&&usedCls[f.cls])continue;
        got.push(cand[j]);usedAmc[f.amc]=1;usedCls[f.cls]=1;
      }
    }
    var k=got.length;if(!k)return;
    var each=Math.floor(w[b.k]/k),rem=w[b.k]-each*k;
    got.forEach(function(p,idx){picks.push({x:p.x,b:b.k,pct:each+(idx<rem?1:0)})});
  });
  /* if a bucket got no pick, redistribute (shouldn't happen) */
  var sum=picks.reduce(function(s,p){return s+p.pct},0);
  if(sum!==100&&picks.length){picks[0].pct+=100-sum}
  picks.sort(function(a,b){return b.pct-a.pct});
  return {picks:picks,w:w,t:t,notes:notes,eq:T.eq};
}
function mixRender(){
  $('#m-age-v').textContent=M.age;
  $('#m-risk-v').textContent=M.risk+' · '+RISK_NAME[M.risk];
  $('#m-ret-v').textContent=(Math.round(M.ret*10)/10)+'%/yr';
  $('#m-risk-wrap').hidden=M.mode!=='risk';$('#m-ret-wrap').hidden=M.mode!=='ret';
  [].forEach.call($('#m-mode').children,function(b){b.setAttribute('aria-pressed',b.dataset.mode===M.mode?'true':'false')});
  var R=buildMix();
  var expLo=null,expHi=null,exp=0,ytd=0,ytdTR=0;
  R.picks.forEach(function(p){exp+=BUCKET_RET[p.b]*p.pct/100;ytd+=p.x.f.ytd*p.pct/100;ytdTR+=(p.x.f.tr_ytd!=null?p.x.f.tr_ytd:p.x.f.ytd)*p.pct/100});
  $('#m-rdesc').innerHTML='<b>'+RISK_NAME[M.risk]+'</b> – '+RISK_DESC[M.risk]+' <span class="dimv">Illustrative long-term level ≈ '+RISK_RET[M.risk]+'%/yr'+(M.mode==='ret'?' (closest to your '+M.ret+'% target)':'')+'.</span>';
  /* bar + legend: group by bucket actually used */
  var by={};R.picks.forEach(function(p){by[p.b]=(by[p.b]||0)+p.pct});
  var used=BUCKETS.filter(function(b){return by[b.k]});
  $('#m-bar').innerHTML=used.map(function(b){return '<span style="width:'+by[b.k]+'%;background:'+b.color+'"></span>'}).join('');
  $('#m-legend').innerHTML=used.map(function(b){return '<span><i style="background:'+b.color+'"></i>'+b.label+' <b>'+by[b.k]+'%</b></span>'}).join('');
  $('#m-ytd').textContent=pct(Math.round(ytd*100)/100);$('#m-ytd').className='v '+(ytd>=0?'pos':'neg');
  var RB=[[0,0],[3,4.5],[4.5,6],[6,8],[8,10],[10,12]][M.risk];
  expLo=RB[0];expHi=RB[1];
  $('#m-exp').textContent='≈ '+(Math.round(expLo*10)/10)+'–'+(Math.round(expHi*10)/10)+'%';
  var eqShare=(by.growth||0)+(by.core||0);
  $('#m-why').textContent='Age '+M.age+' + '+RISK_NAME[M.risk].toLowerCase()+' risk → about '+eqShare+'% in equity-type funds. Younger age and higher risk shift more into equity, global and tech; older age and lower risk shift more into bonds and defensive funds.'+(R.notes.length?' '+R.notes.join(' '):'');
  /* amounts: round to 100 baht, fix remainder on largest */
  var amts=R.picks.map(function(p){return Math.round(M.amt*p.pct/100/100)*100});
  var diff=M.amt-amts.reduce(function(s,a){return s+a},0);if(amts.length)amts[0]+=diff;
  $('#m-funds').innerHTML=R.picks.length?R.picks.map(function(p,i){
    var f=p.x.f,b=BUCKETS.filter(function(z){return z.k===p.b})[0];
    return '<div class="mcard"><div class="mc-top"><div class="mc-alloc"><b>'+p.pct+'%</b><span>'+fmtTHB(amts[i])+'</span></div>'+
      '<div class="mc-main"><div class="l1"><span class="code">'+esc(f.code)+'</span><span class="badge b-'+p.x.cat+'">'+LABEL[p.x.cat]+'</span></div>'+
      '<div class="l2">'+esc(f.amc)+' · '+esc(f.cls)+'</div>'+
      '<div class="role"><i style="background:'+b.color+'"></i>'+esc(roleOf(f,p.b))+'</div></div>'+
      '<div class="y"><b class="'+(f.ytd>=0?'pos':'neg')+'">'+pct(f.ytd)+'</b><i>YTD '+fundYear(f)+'</i>'+(f.divs&&f.divs.length&&f.tr_ytd!=null?'<i class="tr">incl. div '+pct(f.tr_ytd)+'</i>':'')+'</div></div>'+
      '<div class="mc-bot"><a href="'+esc(f.url)+'" target="_blank" rel="noopener">Source: Finnomena ↗</a></div></div>';
  }).join(''):'<p class="empty">No funds available for the selected types.</p>';
  [].forEach.call($('#m-chips').children,function(b){b.classList.toggle('on',+b.dataset.v===M.amt)});
}
(function(){
  var tp=$('#m-types');
  MIX_TYPES.forEach(function(c){var b=document.createElement('button');b.type='button';b.dataset.t=c;b.innerHTML='<span class="tick">✓</span>'+LABEL[c];tp.appendChild(b)});
  var all=document.createElement('button');all.type='button';all.dataset.t='All';all.textContent='All';tp.appendChild(all);
  function paintTypes(){[].forEach.call(tp.children,function(b){var on=b.dataset.t==='All'?MIX_TYPES.every(function(c){return M.types[c]}):M.types[b.dataset.t];b.setAttribute('aria-pressed',on?'true':'false')})}
  tp.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    if(b.dataset.t==='All'){var every=MIX_TYPES.every(function(c){return M.types[c]});MIX_TYPES.forEach(function(c){M.types[c]=!every});if(!MIX_TYPES.some(function(c){return M.types[c]}))M.types.ThaiESG=true}
    else{M.types[b.dataset.t]=!M.types[b.dataset.t];if(!MIX_TYPES.some(function(c){return M.types[c]}))M.types[b.dataset.t]=true}
    paintTypes();mixRender()});
  paintTypes();
  $('#m-age').addEventListener('input',function(e){M.age=+e.target.value;mixRender()});
  $('#m-risk').addEventListener('input',function(e){M.risk=+e.target.value;M.ret=RISK_RET[M.risk];$('#m-ret').value=M.ret;mixRender()});
  $('#m-ret').addEventListener('input',function(e){M.ret=+e.target.value;M.risk=riskFromRet(M.ret);$('#m-risk').value=M.risk;mixRender()});
  $('#m-mode').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;M.mode=b.dataset.mode;mixRender()});
  var chips=$('#m-chips');
  [[50000,'฿50k'],[100000,'฿100k'],[300000,'฿300k'],[500000,'฿500k']].forEach(function(p){var b=document.createElement('button');b.type='button';b.dataset.v=p[0];b.textContent=p[1];chips.appendChild(b)});
  chips.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;M.amt=+b.dataset.v;$('#m-amt').value=M.amt.toLocaleString('en-US');mixRender()});
  $('#m-amt').addEventListener('input',function(e){var v=Math.max(0,parseInt(String(e.target.value).replace(/[^0-9]/g,''),10)||0);M.amt=v;if(v)e.target.value=v.toLocaleString('en-US');mixRender()});
  $('#m-amt').addEventListener('blur',function(e){if(!M.amt){M.amt=300000}e.target.value=M.amt.toLocaleString('en-US');mixRender()});
  mixRender();
})();
/* ---------- init ---------- */
render();
if(location.hash==='#tax')showView('tax');else if(location.hash==='#mix')showView('mix');else if(location.hash==='#themes')showView('themes');else calc();
})();
