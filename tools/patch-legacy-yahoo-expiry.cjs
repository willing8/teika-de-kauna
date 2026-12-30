#!/usr/bin/env node
/* Work-copy maintenance only. Not a deploy command. Exact replacement, fail closed on unknown source. */
const fs=require('node:fs');
const first='<div class="card"><div class="body"><span class="off-badge">50%OFF</span><h3>Yahoo!ショッピング 最大半額クーポン</h3>';
const second='<div class="card" id="yahoo-promo" data-expires="2027-01-01T00:00:00+09:00">';
const oldScript="(function(){var promo=document.getElementById('yahoo-promo'),state=document.getElementById('yahoo-coupon-state'),link=document.getElementById('yahoo-coupon-link');if(!promo||!link)return;function check(){var end=Date.parse(promo.dataset.expires);if(!(Number.isFinite(end)&&Date.now()<end)){if(state)state.textContent='掲載クーポンは終了しました。再開を確認できるまでご利用案内を停止します。';link.hidden=true;const visual=promo.querySelector('.visual');if(visual)visual.hidden=true;}}check();window.setInterval(check,60000);})();";
const newScript="(function(){var promos=document.querySelectorAll('[data-legacy-yahoo-expiry]');function check(){promos.forEach(function(p){var end=Date.parse(p.dataset.legacyYahooExpiry);var remaining=end-Date.now();p.hidden=!(Number.isFinite(end)&&remaining>0);if(p.hidden)p.querySelectorAll('a[href]').forEach(function(a){a.removeAttribute('href')});});}check();var end=Date.parse('2027-01-01T00:00:00+09:00');if(Number.isFinite(end)&&end>Date.now())window.setTimeout(check,Math.min(end-Date.now(),2147483647));window.setInterval(check,1000);})();";
const expiry=' data-legacy-yahoo-expiry="2027-01-01T00:00:00+09:00" hidden';
function replaceOnce(s,a,b){if(s.split(a).length!==2)throw Error('Unexpected legacy markup, no changes');return s.replace(a,b)}
function patch(html){
 if(typeof html!=='string'||(html.match(/https:\/\/yahoo\.jp\/NwvFyQ/g)||[]).length!==2)throw Error('Expected exactly two known legacy links; no changes');
 let s=replaceOnce(html,first,first.replace('<div class="card">','<div class="card"'+expiry+'>'));
 s=replaceOnce(s,second,second.slice(0,-1)+expiry+'>');
 s=replaceOnce(s,oldScript,newScript);
 s=replaceOnce(s,'</head>','<style>[data-legacy-yahoo-expiry][hidden]{display:none!important}</style></head>');
 return s;
}
function main(){const [src,dst]=process.argv.slice(2);if(!src||!dst||src===dst)throw Error('Usage: node tools/patch-legacy-yahoo-expiry.cjs ORIGINAL_INDEX.html PATCHED_INDEX.html');fs.writeFileSync(dst,patch(fs.readFileSync(src,'utf8')),{flag:'wx'});console.log('Two legacy coupon cards guarded; work copy only');}
if(require.main===module)try{main()}catch(e){console.error(e.message);process.exitCode=1}
module.exports={patch,first,second,oldScript,newScript};
