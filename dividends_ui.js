(function(){
'use strict';
var V=window.DIVIDENDS;
var $=function(s){return document.querySelector(s)};
if(!V||!V.funds){var s=$('#view-div');if(s)s.innerHTML='<p class="empty">Dividend data is not available right now.</p>';return}
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fdate(s){if(!s)return '';var p=s.split('-');return (+p[2])+' '+MON[+p[1]-1]+' '+p[0]}
function pct(v){return v==null?'–':(v>0?'+':'')+v.toFixed(2)+'%'}
function pc(v){return v==null?'–':v.toFixed(2)+'%'}
var C=V.criteria||{};
var TYPE={Fixed_Income:'Bond','Fixed Income':'Bond',Equity:'Equity',Allocation:'Mixed asset'};
function typeLabel(f){return (TYPE[f.broad]||f.broad)+' · '+f.type}

$('#dv-intro').textContent=V.funds.length+' Thai mutual funds that pay cash dividends, picked from '+V.universe.dividend_policy_pay+' dividend-paying funds on Finnomena ('+V.universe.universe.toLocaleString('en-US')+' funds screened). They pay a meaningfully high dividend on a regular schedule, have positive total returns (including dividends) over 1, 3 and 5 years, and have had smaller price swings and drawdowns.';
var crit=[
 'Pays dividends, and paid at least once in every year from 2023 to 2026. Funds that pay several times a year must have paid at least twice in 2026.',
 'Trailing 12-month dividend yield of at least '+C.min_yield+'%: cash dividends with an ex-dividend date in the 12 months up to the fund\'s latest NAV date, divided by that latest NAV.',
 'No one-off jump: this year\'s payout rate is no more than '+C.spike_mult+'× the fund\'s median payout rate for 2022–2025.',
 'Total return including dividends is positive over 1 year and 3 years, and at least '+C.min_r5+'% a year over 5 years (3Y and 5Y annualized, as published by Finnomena).',
 'Lower fluctuation: 3-year volatility (SD) at most '+C.max_sd3+'%, 3-year max drawdown no worse than '+C.max_dd3+'%, and 5-year max drawdown no worse than '+C.max_dd5+'%.',
 'Fund size at least ฿'+Math.round(C.min_aum_b*1000)+' million, at least 5 years of history, and a share class ordinary retail investors can buy (no tax-saving, provident-fund, unit-linked or institutional classes).'
];
$('#dv-crit').innerHTML=crit.map(function(t){return '<li>'+esc(t)+'</li>'}).join('');

var state={sort:'yld',open:null};
function detail(f){
  var h='<dl>';
  h+='<dt>Name</dt><dd>'+esc(f.en)+'<br><span class="dimv">'+esc(f.th)+'</span></dd>';
  h+='<dt>Fund type</dt><dd>'+esc(typeLabel(f))+'</dd>';
  h+='<dt>Risk level</dt><dd>'+esc(f.risk)+' of 8 <span class="dimv">('+esc(f.risk_text)+')</span></dd>';
  h+='<dt>Dividend yield</dt><dd><b>'+pc(f.yld)+'</b> <span class="dimv">trailing 12 months: dividends ÷ latest NAV '+f.nav+' ('+fdate(f.nav_date)+')</span></dd>';
  h+='<dt>Payouts, last 12 months</dt><dd>'+f.ttm.map(function(d){return fdate(d[0])+': ฿'+d[1]}).join('<br>')+'</dd>';
  h+='<dt>Payout frequency</dt><dd>'+esc(f.freq)+' <span class="dimv">(payments per year: '+['2023','2024','2025','2026'].map(function(y){return y+' '+f.cnt[y]}).join(', ')+')</span></dd>';
  h+='<dt>Payout rate by year</dt><dd>'+['2022','2023','2024','2025','2026'].map(function(y){return y+': '+pc(f.yr_yield[y])}).join(' · ')+' <span class="dimv">(each dividend ÷ NAV before its ex-dividend date)</span></dd>';
  h+='<dt>Total return incl. dividends</dt><dd>1Y <b class="'+(f.tr1y>=0?'pos':'neg')+'">'+pct(f.tr1y)+'</b> · 3Y <b class="'+(f.tr3y>=0?'pos':'neg')+'">'+pct(f.tr3y)+'</b>/yr · 5Y <b class="'+(f.tr5y>=0?'pos':'neg')+'">'+pct(f.tr5y)+'</b>/yr</dd>';
  h+='<dt>Volatility (SD)</dt><dd>3Y '+pc(f.sd3y)+' · 5Y '+pc(f.sd5y)+' <span class="dimv">annualized</span></dd>';
  h+='<dt>Max drawdown</dt><dd>3Y '+pc(f.dd3y)+' · 5Y '+pc(f.dd5y)+'</dd>';
  h+='<dt>NAV change, 5Y</dt><dd>'+pct(f.nav5y)+' <span class="dimv">(price only, excludes dividends)</span></dd>';
  h+='<dt>Fund size</dt><dd>฿'+f.aum_b.toFixed(2)+' bn</dd>';
  h+='<dt>Started</dt><dd>'+fdate(f.inception)+'</dd>';
  h+='</dl>';
  h+='<div class="links"><a href="'+esc(f.url)+'" target="_blank" rel="noopener">Finnomena fund page ↗</a><a href="'+esc(f.perf_url)+'" target="_blank" rel="noopener">Performance &amp; dividend history ↗</a></div>';
  return h;
}
function render(){
  var rows=V.funds.slice();
  rows.sort(function(a,b){
    if(state.sort==='dd5')return b.dd5y-a.dd5y;
    if(state.sort==='tr3')return b.tr3y-a.tr3y;
    return b.yld-a.yld;
  });
  var ul=$('#dv-funds');ul.innerHTML='';
  rows.forEach(function(f){
    var li=document.createElement('li'),open=state.open===f.code;
    li.innerHTML='<div class="row dvrow" role="button" tabindex="0" aria-expanded="'+open+'" data-code="'+esc(f.code)+'">'+
      '<div class="l"><div class="l1"><span class="code">'+esc(f.code)+'</span><span class="badge b-Normal">Risk '+esc(f.risk)+'</span></div>'+
      '<div class="l2">'+esc(f.amc)+' · '+esc(typeLabel(f))+'</div>'+
      '<div class="l3 dvstats">'+esc(f.freq)+' · 3Y '+pct(f.tr3y)+'/yr · 5Y '+pct(f.tr5y)+'/yr</div>'+
      '<div class="l3 dvstats">Volatility 3Y '+pc(f.sd3y)+' · Max DD 5Y '+pc(f.dd5y)+'</div>'+
      '<div class="l3"><a href="'+esc(f.perf_url)+'" target="_blank" rel="noopener">Source: Finnomena ↗</a></div></div>'+
      '<div class="y"><b>'+pc(f.yld)+'</b><i>Div. yield</i><i class="tr">1Y total '+pct(f.tr1y)+'</i></div></div>'+
      '<div class="detail"'+(open?'':' hidden')+'>'+(open?detail(f):'')+'</div>';
    ul.appendChild(li);
  });
  $('#dv-meta').textContent=rows.length+' funds · NAV data to '+fdate(V.asof)+' · tap a fund for details';
}
$('#dv-sort').addEventListener('change',function(e){state.sort=e.target.value;render()});
function toggle(row){
  var code=row.dataset.code;state.open=state.open===code?null:code;
  [].forEach.call(document.querySelectorAll('#dv-funds .dvrow'),function(r){
    var o=r.dataset.code===state.open;r.setAttribute('aria-expanded',o);
    var dd=r.nextElementSibling;dd.hidden=!o;
    if(o){dd.innerHTML=detail(V.funds.filter(function(z){return z.code===code})[0])}else dd.innerHTML='';
  });
}
$('#dv-funds').addEventListener('click',function(e){if(e.target.closest('a'))return;var r=e.target.closest('.dvrow');if(r)toggle(r)});
$('#dv-funds').addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('dvrow')){e.preventDefault();toggle(e.target)}});
$('#dv-note').innerHTML='Dividend yield is calculated from Finnomena\'s dividend history and latest NAV; returns, volatility and drawdowns are Finnomena\'s published figures (total return including dividends; 3Y and 5Y annualized). Data date: NAV as of '+fdate(V.asof)+'. Dividends are not guaranteed and can change or stop; a high yield can come with a falling NAV. Past performance does not guarantee future results. Not investment or tax advice.';
render();
})();
