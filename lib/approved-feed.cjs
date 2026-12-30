const Catalog=require('../catalog.js');
const allowed=['id','title','size','category','tags','price','shipping','discount','taxIncluded','shippingRegion','shippingVerified','conditions','discountConditions','source','merchantUrl','evidenceChecked','verifiedBy','checkedAt','stock','eligible','expiresAt','saleEndUnknown','image','imageApproved','perishable','foodExpiry','foodExpiryType','deliveryBy','referenceSameItem','referenceSameConditions','referenceIncludesShipping','referencePrice','comparisonUrl','referenceLabel','referenceCheckedAt','affiliateApproved','affiliateUrl','affiliateEvidence','demandVerified','demandSource','demandCheckedAt','demandScore','usageVerified','usageSource','usageCheckedAt','usageScore','usageLabel','reviewVerified','reviewSource','reviewCheckedAt','rating','reviews','headlineEligible','headlineReason'];
function review(rows,now=Date.now()){
 if(!Array.isArray(rows)||rows.length>5000)throw Error('Expected array/items (max 5000)');
 const ids=new Map(),rejected=[];
 for(const r of rows){
   if(!r||typeof r!=='object'||typeof r.id!=='string'||!r.id.trim()){rejected.push({id:null,reasons:['ID不明']});continue;}
   if(ids.has(r.id)){ids.set(r.id,null);continue;}ids.set(r.id,r);
 }
 const approved=[];
 for(const [id,r] of ids){
   if(r===null){rejected.push({id,reasons:['重複ID：再照合が必要']});continue;}
   const ev=Catalog.evaluate(r,now);if(!ev.ok){rejected.push({id,reasons:ev.errors});continue;}
   const clean=Object.fromEntries(allowed.filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]]));
   if(ev.affiliate===null){delete clean.affiliateUrl;delete clean.affiliateEvidence;clean.affiliateApproved=false;}
   if(ev.savings===null){for(const k of ['referencePrice','referenceLabel','comparisonUrl','referenceCheckedAt','referenceSameItem','referenceSameConditions','referenceIncludesShipping'])delete clean[k];}
   const value=Catalog.customerValue(clean,ev,now);
   if(value.usage===0){for(const k of ['usageSource','usageCheckedAt','usageScore','usageLabel'])delete clean[k];clean.usageVerified=false;}
   if(value.satisfaction===0){for(const k of ['reviewSource','reviewCheckedAt','rating','reviews'])delete clean[k];clean.reviewVerified=false;}
   if(clean.headlineEligible!==true||typeof clean.headlineReason!=='string'||!clean.headlineReason.trim()){clean.headlineEligible=false;delete clean.headlineReason;}
   approved.push(clean);
 }
 return {approved,rejected,read:rows.length};
}
module.exports={review};
