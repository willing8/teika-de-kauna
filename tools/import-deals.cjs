#!/usr/bin/env node
/* Input: complete array or {"items":[...]} of reviewed primary-source records. No scraping or publishing. */
const fs=require('node:fs'),path=require('node:path'),Catalog=require('../catalog.js');
const arguments_=process.argv.slice(2);
const input=arguments_[0],output=arguments_.find(a=>a.startsWith('--output='))?.slice(9)||path.join(__dirname,'../deals-data.json');
if(!input||input.startsWith('--')){console.error('Usage: node tools/import-deals.cjs reviewed.json [--output=path] [--dry-run] [--allow-partial] [--allow-empty]');process.exit(2);}
const allowed=['id','title','size','category','tags','price','shipping','discount','taxIncluded','shippingRegion','shippingVerified','conditions','discountConditions','source','merchantUrl','evidenceChecked','verifiedBy','checkedAt','stock','eligible','expiresAt','saleEndUnknown','image','imageApproved','perishable','foodExpiry','foodExpiryType','deliveryBy','referenceSameItem','referenceSameConditions','referenceIncludesShipping','referencePrice','comparisonUrl','referenceLabel','referenceCheckedAt','affiliateApproved','affiliateUrl','affiliateEvidence','demandVerified','demandSource','demandCheckedAt','demandScore','usageVerified','usageSource','usageCheckedAt','usageScore','usageLabel','reviewVerified','reviewSource','reviewCheckedAt','rating','reviews'];
const now=Date.now();
try{
 const raw=JSON.parse(fs.readFileSync(input,'utf8')),rows=Array.isArray(raw)?raw:raw.items;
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
   approved.push(clean);
 }
 const result={version:1,generatedAt:new Date(now).toISOString(),items:approved};
 console.log(JSON.stringify({read:rows.length,approved:approved.length,rejected:rejected.length,details:rejected,dryRun:arguments_.includes('--dry-run')},null,2));
 // A complete empty verified feed is meaningful, but do not erase an existing feed from an accidental empty input.
 if(!arguments_.includes('--dry-run')){
   if(approved.length===0&&!arguments_.includes('--allow-empty'))throw Error('No approved items: existing feed preserved; use --allow-empty only for intentional removal');
   if(rejected.length>0&&!arguments_.includes('--allow-partial'))throw Error('Rejected items: existing feed preserved; resolve errors or explicitly use --allow-partial');
   const temp=output+'.tmp';fs.writeFileSync(temp,JSON.stringify(result,null,2)+'\n');fs.renameSync(temp,output);
 }
}catch(e){console.error(e.message);process.exitCode=1;}
