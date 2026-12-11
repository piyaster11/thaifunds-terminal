(function(){
const D=window.DATA;
const $=(s,e=document)=>e.querySelector(s);
const fmt=(v,d=2)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d)+'%';
const cls=v=>v>0?'up':v<0?'dn':'';
const med=a=>{a=[...a].sort((x,y)=>x-y);const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dshort=d=>{const [y,m,dd]=d.split('-');return dd+' '+['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][+m-1]+' '+y.slice(2)};

/* market strip */
const tiles=[
 ['SET INDEX','+15.54%','1,259.67 → 1,455.44','up'],
 ['SET50 INDEX','+18.63%','835.67 → 991.36','up'],
 ['USD/THB','≈ 34.0','31.45 → 34.0 · THB −7.5% vs USD','dn'],
 ['FUNDS TRACKED',String(new Set([...D.core,...D.ThaiESG,...D.RMF,...D.SSF].map(r=>r.code)).size),`${D.core.length} core · ${D.ThaiESG.length} ThaiESG · ${D.RMF.length} RMF · ${D.SSF.length} SSF`,'amb']
];
$('#strip').innerHTML=tiles.map(t=>`<div class="tile"><div class="l">${t[0]}</div><div class="v ${t[3]}">${t[1]}</div><div class="s">${t[2]}</div></div>`).join('');

/* category chart */
(function(){
 const mx=Math.max(...D.cats.map(c=>Math.abs(c.median)),30), lo=Math.min(...D.cats.map(c=>c.median),0);
 const span=Math.max(mx,28)+Math.abs(Math.min(lo,0))*0, left=Math.max(Math.abs(lo),0), tot=Math.max(...D.cats.map(c=>c.median))+left;
 const zero=(left/tot*100).toFixed(2)+'%';
 $('#catchart').innerHTML=D.cats.map(c=>{
  const w=(Math.abs(c.median)/tot*100).toFixed(2)+'%';
  return `<div class="crow"><div class="n" title="${esc(c.key)}">${esc(c.label)}</div><div class="bar" style="--zero:${zero}"><b class="${c.median>=0?'p':'n'}" style="width:${w}"></b></div><div class="v ${cls(c.median)}">${fmt(c.median)}</div><div class="c">n=${c.n}</div></div>`}).join('');
})();

/* takeaways */
(function(){
 const top=(a)=>[...a].sort((x,y)=>y.ytd-x.ytd)[0];
 const t=[];
 t.push(`<li>Thai equity is carrying 2026: small–mid cap median <b class="up">${fmt(D.cats[0].median)}</b>, SET50 funds <b class="up">${fmt(D.cats[1].median)}</b>; Thai bonds are roughly flat.</li>`);
 t.push(`<li>Foreign feeders lag: US <b>${fmt(D.cats.find(c=>c.key=='US Equity').median)}</b>, gold <b class="dn">${fmt(D.cats.find(c=>c.key.startsWith('Commodities')).median)}</b>, Greater China <b class="dn">${fmt(D.cats.find(c=>c.key=='Greater China Equity').median)}</b>.</li>`);
 for(const [k,l] of [['ThaiESG','ThaiESG'],['RMF','RMF'],['SSF','SSF']]){const b=top(D[k]);t.push(`<li>Top ${l} here: <a href="${b.url}" target="_blank" rel="noopener"><b>${esc(b.code)}</b></a> <b class="${cls(b.ytd)}">${fmt(b.ytd)}</b> · median of list <b class="${cls(med(D[k].map(r=>r.ytd)))}">${fmt(med(D[k].map(r=>r.ytd)))}</b>.</li>`)}
 t.push(`<li>Tax: <b>ThaiESG & RMF still deductible for 2026</b> (buy by 31 Dec); <b class="dn">SSF no longer gives a new deduction</b>.</li>`);
 $('#take').innerHTML=t.join('');
})();

/* rules */
const RULES={
ThaiESG:{title:'TAX RULE · THAI ESG (incl. ThaiESGX new money)',cls:'',st:'DEDUCTIBLE FOR 2026',
 li:['<b>Deduction:</b> up to 30% of assessable income, max <b>฿300,000</b> per year — <b>separate</b> from the ฿500,000 retirement cap (so it stacks with RMF/PVD).','<b>Holding period:</b> at least <b>5 years</b> from each purchase date (day-for-day). No need to buy every year.','<b>Window:</b> units bought 1 Jan 2024 – 31 Dec 2026. <b>Deadline for tax year 2026: buy and pay by 31 Dec 2026.</b>','<b>ThaiESGX</b> (tag <span class="x">X</span>): special 2025 version; new 2026 money shares the same ฿300,000 cap. LTF→ThaiESGX switches from 2025 are claimed ฿50,000/yr over 2026–2029.','<b>From 2027</b> (current rules): back to ฿100,000 cap and 8-year hold unless extended.'],
 src:[['Thairath (EN)','https://en.thairath.co.th/money/personal_finance/wealth_management/2967890'],['MFC guide','https://mfcfund.com/funds/service-fund-tax'],['Thai ESG 2026 guide','https://www.louconsulting.io/guides/thai-esg-fund-2026.html'],['Revenue Dept','https://www.rd.go.th/']]},
RMF:{title:'TAX RULE · RMF (RETIREMENT MUTUAL FUND)',cls:'',st:'DEDUCTIBLE FOR 2026',
 li:['<b>Deduction:</b> up to 30% of assessable income, and together with PVD, GPF, pension insurance, NSF etc. <b>max ฿500,000</b> per year.','<b>Holding period:</b> at least <b>5 years</b> from the first purchase <b>and</b> until age <b>55</b>.','<b>Buy every year</b> (a gap of up to 1 consecutive year is allowed); no minimum amount.','Selling early means repaying the tax benefit plus penalties and tax on gains.','<b>Deadline for tax year 2026: buy and pay by 31 Dec 2026.</b>'],
 src:[['Thairath (EN)','https://en.thairath.co.th/money/personal_finance/wealth_management/2967890'],['MFC guide','https://mfcfund.com/funds/service-fund-tax'],['RMF vs Thai ESG 2026','https://jibijubu.com/en/blog/rmf-vs-ssf-which-is-better'],['Revenue Dept','https://www.rd.go.th/']]},
SSF:{title:'TAX RULE · SSF (SUPER SAVINGS FUND) — STATUS: NO NEW DEDUCTION',cls:'bad',st:'NOT DEDUCTIBLE FOR NEW 2025+ PURCHASES',
 li:['<b>Status 2026:</b> the SSF deduction applied to purchases made <b>2020–2024</b> only. SSF bought from <b>2025</b> onward does <b>not</b> reduce tax — use <a href="#thaiesg">ThaiESG</a> / <a href="#rmf">RMF</a> instead.','<b>Existing holders:</b> units bought during 2020–2024 must still be held <b>10 years</b> (day-for-day) under the original rule. Selling early triggers repayment of the tax benefit.','This list is for <b>performance tracking of SSF funds</b> (largest by AUM) — it is not a recommendation to buy for tax purposes.','Funds tagged <span class="x">X</span> are SSFX (the special SSF Extra variant introduced in 2020, also held 10 years).'],
 src:[['Maneedee (Oct 2026)','https://www.maneedee.com/living/thaiesg-ssf-rmf/'],['RMF vs Thai ESG 2026','https://jibijubu.com/en/blog/rmf-vs-ssf-which-is-better'],['MFC guide','https://mfcfund.com/funds/service-fund-tax'],['Revenue Dept','https://www.rd.go.th/']]}
};

/* table builder */
function section(el,key){
 const rows=D[key]; const isCore=key==='core';
 const R=RULES[key];
 const title=isCore?'CORE MARKET FUNDS':({ThaiESG:'THAI ESG FUNDS',RMF:'RMF FUNDS',SSF:'SSF FUNDS'})[key];
 const tag=isCore?'CORE':({ThaiESG:'ESG',RMF:'RMF',SSF:'SSF'})[key];
 const sub=isCore?`${rows.length} verified major funds`:`${rows.length} largest by AUM`;
 let h=`<div class="sechead"><span class="tag big">${tag}</span><h2>${title} <span class="dim">· ${sub}</span></h2></div>`;
 if(R) h+=`<div class="rule ${R.cls}"><h4>${R.title} <span style="float:right">[${R.st}]</span></h4><ul>${R.li.map(x=>`<li>${x}</li>`).join('')}</ul><div class="src">Sources: ${R.src.map(s=>`<a href="${s[1]}" target="_blank" rel="noopener">${s[0]} ↗</a>`).join(' · ')}</div></div>`;
 const ys=rows.map(r=>r.ytd), best=[...rows].sort((a,b)=>b.ytd-a.ytd)[0], worst=[...rows].sort((a,b)=>a.ytd-b.ytd)[0];
 h+=`<div class="stats"><div><div class="l">FUNDS</div><div class="v">${rows.length}</div></div><div><div class="l">MEDIAN YTD</div><div class="v ${cls(med(ys))}" id="${key}-med">${fmt(med(ys))}</div></div><div><div class="l">TOP PERFORMER</div><div class="v up" style="font-size:13px"><a href="${best.url}" target="_blank" rel="noopener">${esc(best.code)}</a> ${fmt(best.ytd)}</div></div><div><div class="l">WEAKEST</div><div class="v dn" style="font-size:13px"><a href="${worst.url}" target="_blank" rel="noopener">${esc(worst.code)}</a> ${fmt(worst.ytd)}</div></div><div><div class="l">TOTAL AUM</div><div class="v">฿${rows.reduce((s,r)=>s+r.aum,0).toFixed(1)}B</div></div></div>`;
 h+=`<div class="tools"><input type="search" placeholder="Search code / AMC / class…" id="q-${key}" aria-label="search ${key}">`;
 if(isCore){h+=[['ALL','ALL'],['THAIEQ','THAI EQ / SET50'],['THAIESG','THAI ESG'],['THAIFI','THAI FIXED INC'],['FOREIGN','FOREIGN / GLOBAL / GOLD / CHINA / VN'],['GLOBAL','US·GLOBAL·TECH'],['GOLD','GOLD'],['CHINA','CHINA'],['VIETNAM','VIETNAM']].map((c,i)=>`<button class="chip ${i?'':'on'}" data-f="${c[0]}">${c[1]}</button>`).join('')}
 else{h+=`<button class="chip on" data-f="ALL">ALL</button><button class="chip" data-f="EQ">EQUITY</button><button class="chip" data-f="ALLOC">MIXED</button><button class="chip" data-f="FI">FIXED INCOME</button><button class="chip" data-f="OTH">GOLD / OTHER</button>`}
 h+=`<select id="s-${key}" aria-label="sort"><option value="ytd">Sort: YTD ↓</option><option value="aum">Sort: AUM ↓</option><option value="code">Sort: Code A–Z</option><option value="ytdasc">Sort: YTD ↑</option></select></div>`;
 h+=`<div class="tw"><table id="t-${key}"><thead><tr><th>#</th><th data-k="code">FUND CODE</th><th data-k="amc">AMC</th><th data-k="cls">ASSET CLASS</th><th class="num" data-k="aum">AUM ฿B</th><th class="num" data-k="ytd">2026 YTD ▾</th><th class="num">BASE NAV 30-DEC-25</th><th class="num">LATEST NAV</th><th>AS OF</th><th>SOURCE</th></tr></thead><tbody></tbody></table></div><div class="tfoot" id="tf-${key}"></div>`;
 el.innerHTML=h;
 let sortK='ytd',dir=-1,filt='ALL',q='';
 const fam=r=>({Equity:'EQ',Allocation:'ALLOC','Fixed Income':'FI'}[r.asset]||'OTH');
 function ok(r){
  if(q&&!(r.code+' '+r.amc+' '+r.cls+' '+r.th).toLowerCase().includes(q))return false;
  if(filt==='ALL')return true;
  if(isCore){ if(filt==='FOREIGN')return ['GLOBAL','GOLD','CHINA','VIETNAM'].includes(r.g); return r.g===filt}
  return fam(r)===filt;
 }
 function draw(){
  let a=rows.filter(ok);
  a.sort((x,y)=>{let v=typeof x[sortK]==='string'?x[sortK].localeCompare(y[sortK]):x[sortK]-y[sortK];return v*dir});
  $('#t-'+key+' tbody').innerHTML=a.map((r,i)=>`<tr><td class="rk">${i+1}</td><td class="code">${esc(r.code)}${r.x?'<span class="x">X</span>':''}${isCore&&r.tags.length?r.tags.map(t=>`<span class="badge">${t}</span>`).join(''):''}<small title="${esc(r.th)}">${esc(r.th)}</small></td><td>${esc(r.amc)}</td><td>${esc(r.cls)}</td><td class="num">${r.aum.toFixed(2)}</td><td class="num ytd ${cls(r.ytd)}">${fmt(r.ytd)}${r.flag?`<span class="flag" title="${esc(r.flag)}">⚑</span>`:''}</td><td class="num">${r.base_nav.toFixed(4)}</td><td class="num">${r.last_nav.toFixed(4)}</td><td>${dshort(r.last_date)}</td><td class="lk"><a href="${r.url}" target="_blank" rel="noopener">Finnomena ↗</a><a href="${r.api}" target="_blank" rel="noopener">NAV JSON ↗</a></td></tr>`).join('')||'<tr><td colspan="10" class="dim">No funds match.</td></tr>';
  $('#tf-'+key).innerHTML=`Showing ${a.length} of ${rows.length}. YTD = latest NAV ÷ 30-Dec-2025 NAV − 1, dividends reinvested.${rows.some(r=>r.flag)&&a.some(r=>r.flag)?' ⚑ = recalculated vs Finnomena (hover).':''}`;
 }
 el.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{el.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));b.classList.add('on');filt=b.dataset.f;draw()});
 $('#q-'+key).oninput=e=>{q=e.target.value.trim().toLowerCase();draw()};
 $('#s-'+key).onchange=e=>{const v=e.target.value;sortK=v.startsWith('ytd')?'ytd':v;dir=v==='code'?1:v==='ytdasc'?1:-1;draw()};
 el.querySelectorAll('th[data-k]').forEach(th=>th.onclick=()=>{const k=th.dataset.k;if(sortK===k)dir=-dir;else{sortK=k;dir=(k==='code'||k==='amc'||k==='cls')?1:-1}draw()});
 draw();
}
document.querySelectorAll('.fundsec').forEach(el=>section(el,el.dataset.key));

/* nav highlight */
const links=[...document.querySelectorAll('#nav a')];
const secs=links.map(a=>document.querySelector(a.getAttribute('href')));
function onScroll(){let cur=0;secs.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<140)cur=i});links.forEach((a,i)=>a.classList.toggle('on',i===cur))}
addEventListener('scroll',onScroll,{passive:true});onScroll();
})();
