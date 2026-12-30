const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const tool=path.resolve(__dirname,'../tools/import-deals.cjs');
test('import rejects unverified and duplicate rows, strips unsafe advertising, atomic output',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'shelf-fixture-')),input=path.join(dir,'in.json'),output=path.join(dir,'out.json');
 try{
 const checkedAt=new Date(Date.now()-60000).toISOString().replace(/\.\d{3}Z$/,'Z');
 const row={title:'fixture',size:'fixture',category:'daily',headlineEligible:true,headlineReason:'fixture staple',price:100,shipping:0,discount:0,taxIncluded:true,shippingRegion:'fixture',shippingVerified:true,conditions:'fixture',source:'https://example.com/product',merchantUrl:'https://example.com/product',evidenceChecked:true,verifiedBy:'fixture',checkedAt,stock:true,eligible:true,expiresAt:null,saleEndUnknown:true,image:'https://example.com/photo',imageApproved:true,affiliateApproved:true,affiliateUrl:'https://example.com/unverified'};
 fs.writeFileSync(input,JSON.stringify([{...row,id:'good'}, {...row,id:'bad',shippingVerified:false},{...row,id:'dup'},{...row,id:'dup'}]));
 const r=spawnSync(process.execPath,[tool,input,'--output='+output,'--allow-partial'],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);const report=JSON.parse(r.stdout);assert.equal(report.approved,1);assert.equal(report.rejected,2);const data=JSON.parse(fs.readFileSync(output));assert.equal(data.items.length,1);assert.equal(data.items[0].affiliateApproved,false);assert.equal(data.items[0].affiliateUrl,undefined);
 const before=fs.readFileSync(output,'utf8');
 fs.writeFileSync(input,JSON.stringify([{...row,id:'reject',shippingVerified:false}]));
 assert.notEqual(spawnSync(process.execPath,[tool,input,'--output='+output]).status,0);
 assert.equal(fs.readFileSync(output,'utf8'),before);
 assert.notEqual(spawnSync(process.execPath,[tool,input,'--output='+output,'--allow-partial']).status,0);
 assert.equal(fs.readFileSync(output,'utf8'),before);
 fs.writeFileSync(input,JSON.stringify([{...row,id:'new'},{...row,id:'reject',shippingVerified:false}]));
 assert.notEqual(spawnSync(process.execPath,[tool,input,'--output='+output]).status,0);
 assert.equal(fs.readFileSync(output,'utf8'),before);
 fs.writeFileSync(input,'[]');assert.notEqual(spawnSync(process.execPath,[tool,input,'--output='+output]).status,0);assert.equal(JSON.parse(fs.readFileSync(output)).items.length,1);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('reviewed usage and satisfaction survive import, stale data excluded and rank updates',()=>{
 const Catalog=require('../catalog.js'), I=require('../integrated-ui.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'shelf-rank-')),input=path.join(dir,'in.json'),output=path.join(dir,'out.json');
 try{
 const now=Date.now(),checkedAt=new Date(now-60000).toISOString().replace(/\.\d{3}Z$/,'Z'),old=new Date(now-90000000).toISOString().replace(/\.\d{3}Z$/,'Z');
 const row={id:'a',title:'fixture',size:'fixture',category:'daily',headlineEligible:true,headlineReason:'fixture staple',price:100,shipping:0,discount:0,taxIncluded:true,shippingRegion:'fixture',shippingVerified:true,conditions:'fixture',source:'https://example.com/product',merchantUrl:'https://example.com/product',evidenceChecked:true,verifiedBy:'fixture',checkedAt,stock:true,eligible:true,expiresAt:null,saleEndUnknown:true,image:'https://example.com/photo',imageApproved:true};
 const good={...row,id:'b',usageVerified:true,usageSource:'https://example.com/use',usageCheckedAt:checkedAt,usageScore:90,usageLabel:'fixture',reviewVerified:true,reviewSource:'https://example.com/review',reviewCheckedAt:checkedAt,rating:4.8,reviews:600};
 const stale={...good,id:'c',usageCheckedAt:old,reviewCheckedAt:old};
 fs.writeFileSync(input,JSON.stringify([row,good,stale]));
 const r=spawnSync(process.execPath,[tool,input,'--output='+output],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);
 let items=JSON.parse(fs.readFileSync(output)).items;
 assert.equal(Catalog.select(items,'all','',now)[0].id,'b');assert.equal(I.plan(items,now,false).feature.id,'b');
 assert.equal(items.find(x=>x.id==='b').reviews,600);assert.equal(items.find(x=>x.id==='b').usageScore,90);
 assert.equal(items.find(x=>x.id==='c').rating,undefined);assert.equal(items.find(x=>x.id==='c').usageScore,undefined);
 assert.equal(I.plan(items,now+86400000,false).search.length,0);
 fs.writeFileSync(input,JSON.stringify([row])); assert.equal(spawnSync(process.execPath,[tool,input,'--output='+output]).status,0);
 items=JSON.parse(fs.readFileSync(output)).items;assert.equal(I.plan(items,now,false).feature.id,'a');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
