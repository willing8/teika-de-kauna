const Search=require('./search-feed.cjs'),{allowedStore}=require('./approved-service.cjs');
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Netlify-CDN-Cache-Control':'no-store'}});
async function read(context,{enabled,stores,clock=Date.now}){
 if(!enabled)return json({version:1,items:[],state:'disabled'});
 try{
  const store=allowedStore(context,stores);if(!store)return json({version:1,items:[],state:'unavailable'},503);
  const data=await store.get('latest',{type:'json',consistency:'strong'});
  return json({version:1,items:Search.live(data,clock()),generatedAt:data?.generatedAt??null,state:data?'ready':'waiting'});
 }catch{return json({version:1,items:[],state:'error'},503)}
}
async function refresh(context,{enabled,stores,collect}){
 if(!enabled)return new Response('Disabled');
 try{
  const store=allowedStore(context,stores);if(!store)return new Response('Unavailable context',{status:503});
  const feed=await collect();
  if(!feed.items.length)return new Response('No usable results; previous snapshot preserved');
  await store.setJSON('latest',feed);
  return new Response('Stored '+feed.items.length+' items');
 }catch{return new Response('Refresh failed; previous snapshot preserved',{status:503})}
}
module.exports={read,refresh};
