const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const tool=path.resolve(__dirname,'../tools/import-deals.cjs');
test('import rejects unverified and duplicate rows, strips unsafe advertising, atomic output',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'shelf-fixture-')),input=path.join(dir,'in.json'),output=path.join(dir,'out.json');
 try{
 const checkedAt=new Date(Date.now()-60000).toISOString().replace(/\.\d{3}Z$/,'Z');
 const row={title:'fixture',size:'fixture',category:'daily',price:100,shipping:0,discount:0,taxIncluded:true,shippingRegion:'fixture',shippingVerified:true,conditions:'fixture',source:'https://example.com/product',merchantUrl:'https://example.com/product',evidenceChecked:true,verifiedBy:'fixture',checkedAt,stock:true,eligible:true,expiresAt:null,saleEndUnknown:true,image:'https://example.com/photo',imageApproved:true,affiliateApproved:true,affiliateUrl:'https://example.com/unverified'};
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
