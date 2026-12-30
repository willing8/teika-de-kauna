const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),P=require('../tools/patch-legacy-yahoo-expiry.cjs');
test('both legacy coupon cards hidden before JS and removed at cutoff; fail closed on different source',()=>{
 const html='<html><head></head><body>'+P.first+'<a href="https://yahoo.jp/NwvFyQ">A</a></div>'+P.second+'<a href="https://yahoo.jp/NwvFyQ">B</a></div><script>'+P.oldScript+'</script></body></html>';
 const fixed=P.patch(html);assert.equal((fixed.match(/data-legacy-yahoo-expiry="2027-01-01T00:00:00\+09:00" hidden/g)||[]).length,2);
 assert.ok(fixed.includes('[data-legacy-yahoo-expiry][hidden]{display:none!important}'));assert.throws(()=>P.patch(fixed));assert.throws(()=>P.patch(html.replace(P.first,'OTHER')));
 const end=Date.parse('2027-01-01T00:00:00+09:00');let now=end-1,timeout=null,interval=null;
 class Clock extends Date{static now(){return now}}
 const nodes=[0,1].map(()=>{const a={href:'x',removeAttribute(k){delete this[k]}};return {hidden:true,dataset:{legacyYahooExpiry:'2027-01-01T00:00:00+09:00'},a,querySelectorAll(){return this.a.href?[this.a]:[]}}});
 vm.runInNewContext(P.newScript,{Date:Clock,Number,Math,document:{querySelectorAll:()=>nodes},window:{setTimeout(f,ms){timeout=f;assert.equal(ms,1)},setInterval(f){interval=f}}});
 assert.ok(nodes.every(p=>!p.hidden&&p.a.href));now=end;timeout();assert.ok(nodes.every(p=>p.hidden&&!p.a.href));interval();assert.ok(nodes.every(p=>p.hidden));
});
