/* Yahoo Shopping v3: bounded official search, never confers independent price/affiliate approval. */
const QUERIES=[['food','米'],['food','レトルト食品'],['drink','飲料 まとめ買い'],['daily','ティッシュ'],['daily','洗濯洗剤'],['pet','猫砂']];
const isHttps=(v,hosts)=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&hosts.includes(u.hostname)}catch{return false}};
const merchantHosts=['store.shopping.yahoo.co.jp','shopping.yahoo.co.jp','lohaco.yahoo.co.jp'],affiliateHosts=['ck.jp.ap.valuecommerce.com'];
const ts=x=>Number.isSafeInteger(x)&&x>0?x*1000:null;
function normalize(h,category,query,rank,now,{affiliate=false,images=false}={}){
 if(!h||h.inStock!==true||h.condition!=='new'||!Number.isSafeInteger(h.price)||h.price<=0||h.priceLabel?.taxable!==true||typeof h.name!=='string'||!h.name.trim()||typeof h.code!=='string'||!h.code||!h.seller?.sellerId)return null;
 const start=ts(h.priceLabel?.periodStart),end=ts(h.priceLabel?.periodEnd);if(start!==null&&start>now||end!==null&&end<=now)return null;
 const ad=affiliate&&isHttps(h.url,affiliateHosts);if(!ad&&!isHttps(h.url,merchantHosts))return null;
 const image=images&&isHttps(h.exImage?.url||h.image?.medium,['item-shopping.c.yimg.jp','shopping.c.yimg.jp'])?(h.exImage?.url||h.image?.medium):null;
 const reviews=Number.isSafeInteger(h.review?.count)&&h.review.count>=0?h.review.count:0;
 // Source relevance dominates; cumulative review count is weak corroboration, not current demand.
 const score=Math.round(70/(1+rank/5)+Math.min(15,3*Math.log1p(reviews))+(h.shipping?.code===2?5:0));
 return {id:'yahoo:'+h.seller.sellerId+':'+h.code,title:h.name.slice(0,250),category,query,price:h.price,shippingLabel:h.shipping?.code===2?'販売元は送料無料表示（地域条件要確認）':h.shipping?.code===3?'条件付き送料無料':'送料要確認',url:h.url,ad,image,observedAt:new Date(now).toISOString(),expiresAt:end?new Date(end).toISOString():null,score,reviews};
}
async function collect({appid,affiliateId,affiliateApproved=false,imagesApproved=false,fetcher=fetch,now=Date.now()}){
 if(!appid)throw Error('Yahoo client ID missing');
 const tasks=await Promise.all(QUERIES.map(async([cat,q])=>{
  const u=new URL('https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch');u.searchParams.set('appid',appid);u.searchParams.set('query',q);u.searchParams.set('results','15');u.searchParams.set('sort','-score');u.searchParams.set('condition','new');u.searchParams.set('in_stock','true');u.searchParams.set('is_discounted','true');u.searchParams.set('image_size','300');u.searchParams.set('user_rank','guest');
  if(affiliateApproved&&affiliateId){u.searchParams.set('affiliate_type','vc');u.searchParams.set('affiliate_id',affiliateId)}
  const res=await fetcher(u,{signal:AbortSignal.timeout(6500)});if(!res.ok)throw Error('Yahoo API HTTP '+res.status);const j=await res.json();if(!Array.isArray(j.hits))throw Error('Invalid Yahoo API response');return j.hits.map((h,i)=>normalize(h,cat,q,i,now,{affiliate:affiliateApproved&&!!affiliateId,images:imagesApproved})).filter(Boolean)
 }));
 const seen=new Map();for(const r of tasks.flat()){const old=seen.get(r.id);if(!old||r.score>old.score)seen.set(r.id,r)}
 return {version:1,generatedAt:new Date(now).toISOString(),items:[...seen.values()].sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,60)}
}
function live(feed,now=Date.now()){if(!feed||feed.version!==1||!Array.isArray(feed.items))return [];return feed.items.filter(r=>{const t=Date.parse(r.observedAt);return Number.isFinite(t)&&t<=now&&now-t<86400000&&(!r.expiresAt||Date.parse(r.expiresAt)>now)})}
module.exports={QUERIES,normalize,collect,live};
