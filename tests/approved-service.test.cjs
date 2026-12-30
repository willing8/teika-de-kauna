const test=require('node:test'),assert=require('node:assert/strict'),A=require('../lib/approved-service.cjs'),I=require('../integrated-ui.js');
const now=Date.parse('2026-12-29T00:00:00Z'),t='2026-12-28T23:00:00Z';
const base={id:'test-a',title:'TEST ONLY A',size:'1個',category:'daily',headlineEligible:true,headlineReason:'fixture staple',price:1000,shipping:0,discount:0,taxIncluded:true,shippingRegion:'fixture',shippingVerified:true,conditions:'fixture',source:'https://example.com/proof',merchantUrl:'https://example.com/sku',evidenceChecked:true,verifiedBy:'test',checkedAt:t,stock:true,eligible:true,saleEndUnknown:true,image:'https://example.com/test.png',imageApproved:true};
const key='fixture-validation-only-32-character-token';
function mem(){let data=null,etag=null,n=0;return {get:async()=>data,getWithMetadata:async()=>data?{data,etag}:null,setJSON:async(k,d,o)=>{if(o.onlyIfNew&&data||o.onlyIfMatch&&o.onlyIfMatch!==etag)return {modified:false};data=d;etag=String(++n);return{modified:true}}}}
const ctx={deploy:{context:'production',published:true}},preview={deploy:{context:'deploy-preview',published:false}};
const req=(items,expectedRevision=null,token=key)=>new Request('https://example.com/api/approved-deals',{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+token},body:JSON.stringify({version:1,expectedRevision,items})});
const get=()=>new Request('https://example.com/api/approved-deals');
test('success → bad update preserves prior → second approved replaces featured; preview isolated; expire',async()=>{let time=now,prod=mem(),prev=mem();const opts={stores:{production:()=>prod,preview:()=>prev},enabled:true,secret:key,clock:()=>time};
 let r=await A.handle(req([base]),ctx,opts);assert.equal(r.status,200);const v=(await r.json()).revision;
 assert.equal((await A.handle(req([] ,v),ctx,opts)).status,422);
 assert.equal((await A.handle(req([{...base,stock:false}],v),ctx,opts)).status,422);
 assert.equal((await A.handle(req([base],v,'wrong'),ctx,opts)).status,401);
 assert.equal((await A.handle(req([base],null),ctx,opts)).status,409);
 let first=await (await A.handle(get(),ctx,opts)).json();assert.equal(I.plan(first.items,time,false).feature.id,'test-a');
 assert.equal((await A.handle(req([{...base,id:'preview-only'}]),preview,opts)).status,200);
 assert.equal((await (await A.handle(get(),ctx,opts)).json()).items[0].id,'test-a');
 r=await A.handle(req([{...base,id:'test-b'}],v),ctx,opts);assert.equal(r.status,200);
 let second=await (await A.handle(get(),ctx,opts)).json();assert.equal(I.plan(second.items,time,false).feature.id,'test-b');
 time+=86400000;assert.equal((await (await A.handle(get(),ctx,opts)).json()).items.length,0);
 assert.equal((await A.handle(req([base]),{deploy:{context:'production',published:false}},opts)).status,503)
});
