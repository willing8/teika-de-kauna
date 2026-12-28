/* Shared approved shelf, independent of raw merchant search. No credentials in source. */
const {timingSafeEqual,randomUUID}=require('node:crypto');
const Catalog=require('../catalog.js'),{review}=require('./approved-feed.cjs');
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Netlify-CDN-Cache-Control':'no-store'}});
const LIVE='latest';
function allowedStore(context,stores){
 const d=context?.deploy;
 if(d?.context==='production'&&d.published===true)return stores.production();
 if(d?.context==='deploy-preview'||d?.context==='branch-deploy'||d?.context==='dev')return stores.preview();
 return null; // fail closed for ambiguous or unpublished production
}
const authorized=(header,secret)=>typeof secret==='string'&&secret.length>=32&&typeof header==='string'&&Buffer.byteLength(header)===Buffer.byteLength('Bearer '+secret)&&timingSafeEqual(Buffer.from(header),Buffer.from('Bearer '+secret));
async function handle(req,context,{stores,enabled=false,secret,clock=Date.now}){
 if(!enabled)return json({version:1,items:[],state:'disabled'});
 const store=allowedStore(context,stores);if(!store)return json({state:'unavailable'},503);
 try{
  if(req.method==='GET'){
   const d=await store.get(LIVE,{type:'json',consistency:'strong'});
   if(!d)return json({version:1,items:[],state:'waiting',revision:null});
   if(d.version!==1||!Array.isArray(d.items)||typeof d.revision!=='string')return json({state:'error'},503);
   const now=clock();return json({version:1,items:d.items.filter(x=>Catalog.evaluate(x,now).ok),state:'ready',revision:d.revision,generatedAt:d.generatedAt});
  }
  if(req.method!=='POST')return json({state:'method-not-allowed'},405);
  if(!authorized(req.headers.get('authorization'),secret))return json({state:'unauthorized'},401);
  if(!(req.headers.get('content-type')||'').startsWith('application/json'))return json({state:'invalid-content-type'},415);
  if(Number(req.headers.get('content-length'))>1000000)return json({state:'too-large'},413);
  const text=await req.text();if(Buffer.byteLength(text)>1000000)return json({state:'too-large'},413);
  let input;try{input=JSON.parse(text)}catch{return json({state:'invalid-json'},400)}
  if(input?.version!==1||!Array.isArray(input.items)||!input.items.length||input.items.length>300||!(input.expectedRevision===null||typeof input.expectedRevision==='string'))return json({state:'invalid-snapshot'},422);
  const now=clock(),r=review(input.items,now);
  if(r.rejected.length||!r.approved.length)return json({state:'rejected',read:r.read,approved:r.approved.length,rejected:r.rejected},422);
  const prev=await store.getWithMetadata(LIVE,{type:'json',consistency:'strong'});
  if((prev?.data?.revision??null)!==input.expectedRevision)return json({state:'conflict'},409);
  const result={version:1,revision:randomUUID(),generatedAt:new Date(now).toISOString(),items:r.approved};
  const write=await store.setJSON(LIVE,result,prev?{onlyIfMatch:prev.etag}:{onlyIfNew:true});
  if(!write.modified)return json({state:'conflict'},409);
  return json({state:'stored',revision:result.revision,generatedAt:result.generatedAt,approved:r.approved.length});
 }catch{return json({state:'error'},503)}
}
module.exports={handle,allowedStore,authorized};
