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
  if(f.tr_ytd!=null)h+='<dt>Total Return (incl. div)</dt><dd><b class="'+(f.tr_ytd>=0?'pos':'neg')+'">'+pct(f.tr_ytd)+'</b> <span class="dimv">(Finnomena total return'+(f.divs&&f.divs.length?', dividends reinvested':', no 2026 dividend')+')</span></dd>';
  if(f.aum!=null)h+='<dt>Fund size</dt><dd>฿'+f.aum.toFixed(2)+' bn</dd>';
  if(f.divs&&f.divs.length)h+='<dt>2026 dividends</dt><dd>'+f.divs.map(function(d){return fdate(d[0])+': ฿'+d[1]}).join('<br>')+'</dd>';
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
      '<div class="y"><b class="'+(f.ytd>=0?'pos':'neg')+'">'+pct(f.ytd)+'</b><i>YTD 2026</i>'+(f.divs&&f.divs.length&&f.tr_ytd!=null?'<i class="tr">incl. div '+pct(f.tr_ytd)+'</i>':'')+'</div></div>'+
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
  ['list','tax'].forEach(function(k){
    $('#view-'+k).hidden=k!==v;$('#tab-'+k).setAttribute('aria-selected',k===v?'true':'false');
  });
  if(v==='tax')calc();
  if(history.replaceState)history.replaceState(null,'',v==='tax'?'#tax':location.pathname+location.search);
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
render();
if(location.hash==='#tax')showView('tax');else calc();
})();
