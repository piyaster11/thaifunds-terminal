/* Key Themes tab: renders window.THEMES (themes.js). Independent of app.js data. */
(function(){
'use strict';
var T=window.THEMES; if(!T||!document.getElementById('view-themes'))return;
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fd(s){if(!s)return '';var p=s.split('-');return (+p[2])+' '+MON[+p[1]-1]+' '+p[0]}
function pc(v){if(v==null)return '<span class="dimv">n/a</span>';return '<span class="'+(v>0?'pos':v<0?'neg':'')+'">'+(v>0?'+':'')+v.toFixed(2)+'%</span>'}
function link(u,t){return '<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(t)+' ↗</a>'}

var chips=document.getElementById('kt-chips');
chips.innerHTML=T.themes.map(function(t){return '<button type="button" data-t="'+esc(t.id)+'"><span aria-hidden="true">'+t.icon+'</span> '+esc(t.name)+'<small>'+(t.funds.length?t.funds.length+' funds':'stocks')+'</small></button>'}).join('');
chips.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var el=document.getElementById('kt-'+b.dataset.t);if(el){var top=el.getBoundingClientRect().top+window.scrollY-document.querySelector('.top').offsetHeight-8;window.scrollTo({top:top,behavior:'smooth'})}});

function fundHTML(f){
  var ytdLabel=f.since_launch?'YTD · since launch '+fd(f.since_launch):'YTD 2026';
  return '<li class="ktf">'+
   '<div class="ktf-top"><div class="ktf-id"><a class="code" href="'+esc(f.url)+'" target="_blank" rel="noopener">'+esc(f.code)+'</a><span class="ktf-amc">'+esc(f.amc)+'</span></div>'+
   '<div class="ktf-ytd"><b>'+pc(f.ytd)+'</b><i>'+esc(ytdLabel)+'</i></div></div>'+
   '<div class="ktf-name">'+esc(f.name)+'</div>'+
   '<div class="ktf-master"><span>Master fund:</span> '+esc(f.master)+'</div>'+
   '<div class="ktf-m">'+
    '<div><span>1Y</span><b>'+pc(f.r1y)+'</b></div>'+
    '<div><span>Risk</span><b>'+(f.risk==null?'n/a':f.risk+'/8')+'</b></div>'+
    '<div><span>Fee (TER)</span><b>'+(f.fee==null?'n/a':String(f.fee)+'%')+'</b></div>'+
    '<div><span>NAV date</span><b>'+esc(fd(f.nav_date))+'</b></div>'+
   '</div>'+
   '<div class="ktf-src">'+link(f.url,'Source: Finnomena')+'</div></li>';
}
function stockHTML(s,isEtf){
  return '<li class="kts"><div class="kts-top"><b class="code">'+esc(s.ticker)+'</b><span class="kt-tag'+(isEtf?' etf':'')+'">'+esc(isEtf?'Thematic ETF · '+s.market:s.market)+'</span></div>'+
   '<div class="kts-name">'+esc(s.name)+'</div><div class="kts-rel">'+esc(s.rel)+'</div><div class="kts-dime">'+esc(s.dime)+'</div></li>';
}

var html=T.themes.map(function(t){
  var h='<section class="card kt" id="kt-'+esc(t.id)+'">';
  h+='<h2><span aria-hidden="true">'+t.icon+'</span> '+esc(t.name)+' <small>'+(t.funds.length?'· '+t.funds.length+' Thai funds':'· no dedicated Thai fund')+'</small></h2>';
  if(t.status)h+='<div class="kt-status"><b>Current status:</b> '+esc(t.status)+(t.status_source?' '+link(t.status_source.url,t.status_source.label):'')+'</div>';
  h+='<p class="kt-why"><b>Why it matters now:</b> '+esc(t.why)+' <span class="kt-src">Source: '+link(t.source.url,t.source.label)+'</span></p>';
  h+='<p class="kt-risk"><b>Key risk:</b> '+esc(t.risk)+'</p>';
  if(t.funds.length){
    h+='<ul class="ktf-list">'+t.funds.map(fundHTML).join('')+'</ul>';
  } else {
    h+='<div class="kt-nofund">'+esc(t.no_fund_note)+'</div>';
    h+='<h3>Stocks</h3><ul class="kts-list">'+t.stocks.map(function(s){return stockHTML(s,false)}).join('')+'</ul>';
    if(t.etfs&&t.etfs.length)h+='<h3>Thematic ETFs <small>(extra, not El Niño funds)</small></h3><ul class="kts-list">'+t.etfs.map(function(s){return stockHTML(s,true)}).join('')+'</ul>';
    h+='<p class="kt-dime"><b>Dime:</b> '+esc(T.dime_note)+' '+T.dime_sources.map(function(s){return link(s.url,s.label)}).join(' · ')+'</p>';
  }
  return h+'</section>';
}).join('');
document.getElementById('kt-list').innerHTML=html;
document.getElementById('kt-note').innerHTML=esc(T.source_note)+' '+esc(T.refresh_note)+' Funds are listed only when their policy or master fund targets the theme; one main share class per fund. Past performance does not guarantee future results. <b>Not investment advice.</b> Check each fund\'s factsheet and your own suitability before investing.';
})();
