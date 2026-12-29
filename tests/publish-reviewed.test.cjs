const test=require('node:test'),assert=require('node:assert/strict'),P=require('../tools/publish-reviewed.cjs');
const preview='https://abc--teika-de-kauna.netlify.app',prod='https://teika-de-kauna.netlify.app',token='a'.repeat(35);
test('producer defaults to dry run and never targets unapproved or unintended production hosts',()=>{
 assert.throws(()=>P.prepare([]));assert.equal(P.prepare([{id:'bad'}]).rejected.length,1);
 assert.throws(()=>P.endpoint(prod));assert.throws(()=>P.endpoint(preview,true));assert.throws(()=>P.endpoint('https://evil.netlify.app'));assert.throws(()=>P.endpoint('https://teika-de-kauna.netlify.app.evil.test',true));assert.equal(P.endpoint(prod,true),prod+'/api/approved-deals');
});
test('producer revision handshake and readback; no retry or token on GET',async()=>{
 const items=[{id:'x'}];let n=0;
 const fetcher=async(u,o)=>{assert.equal(u,preview+'/api/approved-deals');assert.equal(o.redirect,'error');n++;
  if(n===1){assert.equal(o.headers,undefined);return Response.json({version:1,state:'waiting',items:[],revision:null})}
  if(n===2){assert.equal(o.headers.authorization,'Bearer '+token);assert.deepEqual(JSON.parse(o.body),{version:1,expectedRevision:null,items});return Response.json({state:'stored',approved:1,revision:'abc'})}
  return Response.json({version:1,state:'ready',items,revision:'abc'});
 };
 assert.equal((await P.send({origin:preview,token,items,fetcher})).state,'verified');assert.equal(n,3);
 n=0;await assert.rejects(P.send({origin:preview,token,items,fetcher:async()=>{n++;return n===1?Response.json({version:1,state:'waiting',items:[],revision:null}):new Response(null,{status:409})}}),/409/);assert.equal(n,2);
});
