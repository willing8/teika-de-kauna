#!/usr/bin/env node
/* Dry run by default. Use ONLY an approved complete reviewed snapshot, never raw scout candidates. */
const fs=require('node:fs'),{review}=require('../lib/approved-feed.cjs');
function prepare(raw,now=Date.now()){
 const rows=Array.isArray(raw)?raw:raw?.items;
 if(!Array.isArray(rows)||rows.length<1||rows.length>300)throw Error('Expected 1–300 reviewed records; no update');
 const r=review(rows,now);
 return {read:r.read,approved:r.approved,rejected:r.rejected};
}
function endpoint(origin,production=false){
 const u=new URL(origin);
 const isProd=u.hostname==='teika-de-kauna.netlify.app';
 const isPreview=/^[a-z0-9-]+--teika-de-kauna\.netlify\.app$/.test(u.hostname);
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||(!isProd&&!isPreview)||isProd!==production)throw Error('Explicit approved Netlify origin and matching production flag required');
 return new URL('/api/approved-deals',u).href;
}
async function send({origin,production=false,token,items,fetcher=fetch}){
 const url=endpoint(origin,production);
 if(typeof token!=='string'||token.length<32)throw Error('Missing secure write token');
 const opts={redirect:'error',signal:AbortSignal.timeout(15000)};
 async function read(){
  const res=await fetcher(url,opts);if(!res.ok)throw Error('Read failed: HTTP '+res.status);
  const d=await res.json();
  if(!['waiting','ready'].includes(d.state)||d.version!==1||!Array.isArray(d.items)||!(d.revision===null||typeof d.revision==='string'))throw Error('Endpoint not enabled or invalid');
  return d;
 }
 const prev=await read();
 const res=await fetcher(url,{...opts,method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+token},body:JSON.stringify({version:1,expectedRevision:prev.revision,items})});
 if(!res.ok)throw Error('Update rejected: HTTP '+res.status+'; inspect before retrying');
 const result=await res.json();
 if(result.state!=='stored'||result.approved!==items.length||typeof result.revision!=='string')throw Error('Unexpected update response; inspect status, do not retry blindly');
 const after=await read();
 if(after.revision!==result.revision||after.items.length!==items.length||items.some(x=>!after.items.some(y=>y.id===x.id)))throw Error('Readback mismatch: update not verified; inspect before retrying');
 return {state:'verified',approved:result.approved,revision:result.revision,generatedAt:result.generatedAt};
}
async function main(){
 const args=process.argv.slice(2),file=args[0];
 if(!file||file.startsWith('--'))throw Error('Usage: node tools/publish-reviewed.cjs reviewed.json [--send --origin=https://PREVIEW--teika-de-kauna.netlify.app] [--production]');
 const r=prepare(JSON.parse(fs.readFileSync(file,'utf8')));
 console.log(JSON.stringify({read:r.read,approved:r.approved.length,rejected:r.rejected,dryRun:!args.includes('--send')},null,2));
 if(r.rejected.length||!r.approved.length)throw Error('Validation failed; no update');
 if(!args.includes('--send'))return;
 const origin=args.find(x=>x.startsWith('--origin='))?.slice(9);
 console.log(JSON.stringify(await send({origin,production:args.includes('--production'),token:process.env.APPROVED_DEALS_WRITE_TOKEN,items:r.approved}),null,2));
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={prepare,endpoint,send};
