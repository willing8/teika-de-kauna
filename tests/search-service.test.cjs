const test=require('node:test'),assert=require('node:assert/strict'),S=require('../lib/search-service.cjs');
const now=Date.parse('2026-12-29T00:00:00Z'),ctx={deploy:{context:'production',published:true}},preview={deploy:{context:'deploy-preview',published:false}};
const mem=()=>{let d=null;return {get:async()=>d,setJSON:async(k,v)=>{d=v}}};
const feed=id=>({version:1,generatedAt:new Date(now).toISOString(),items:[{id,observedAt:new Date(now).toISOString()}]});
test('raw feed separate prod/preview, failed refresh retains prior and expiry removes items',async()=>{
 const prod=mem(),prev=mem(),stores={production:()=>prod,preview:()=>prev},enabled=true;let clock=()=>now;
 const run=(ctx,collect)=>S.refresh(ctx,{enabled,stores,collect});
 const read=async ctx=>(await S.read(ctx,{enabled,stores,clock})).json();
 assert.equal((await run(ctx,async()=>feed('prod'))).status,200);
 assert.equal((await run(preview,async()=>feed('preview'))).status,200);
 assert.equal((await read(ctx)).items[0].id,'prod');assert.equal((await read(preview)).items[0].id,'preview');
 assert.equal((await run(ctx,async()=>{throw Error('fixture')})).status,503);
 await run(ctx,async()=>({items:[]}));assert.equal((await read(ctx)).items[0].id,'prod');
 assert.equal((await run({deploy:{context:'production',published:false}},async()=>feed('forbidden'))).status,503);
 assert.equal((await S.read({}, {enabled,stores})).status,503);
 clock=()=>now+86400000;assert.equal((await read(ctx)).items.length,0);
 assert.equal((await S.read(ctx,{enabled,stores,clock})).headers.get('Cache-Control'),'no-store');
});
