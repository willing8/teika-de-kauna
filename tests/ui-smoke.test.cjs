// Browser-independent event/display smoke test using a minimal DOM; no live product data.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const Catalog=require('../catalog.js');
class Element{
 constructor(t){this.tagName=t;this.children=[];this.attrs={};this.events={};this.dataset={};this.value='';this.hidden=false;this.textContent='';this.className='';this.classList={add:()=>{}}}
 append(...v){this.children.push(...v)} replaceChildren(){this.children=[]} addEventListener(k,fn){this.events[k]=fn} setAttribute(k,v){this.attrs[k]=v}
 remove(){} focus(){} scrollIntoView(){}
}
const walk=(x)=>[x,...x.children.flatMap(walk)];
test('URL initial query, category switching, approved ad link and organic fallback',async()=>{
 const ids=['product-finder','product-grid','product-empty','product-search','product-sort','product-status','product-title','clear-product-search'];
 const nodes=Object.fromEntries(ids.map(k=>[k,new Element(k)]));
 const buttons=['all','daily','food'].map(category=>{let e=new Element('button');e.dataset.dealCategory=category;return e});
 const checkedAt=new Date(Date.now()-60000).toISOString().replace(/\.\d{3}Z$/,'Z');
 const common={size:'テスト容量',category:'daily',price:1000,shipping:0,discount:0,taxIncluded:true,shippingRegion:'テスト地域',shippingVerified:true,conditions:'テスト条件',source:'https://example.com/a',merchantUrl:'https://example.com/organic',evidenceChecked:true,verifiedBy:'fixture',checkedAt,stock:true,eligible:true,expiresAt:null,saleEndUnknown:true,image:'https://example.com/img',imageApproved:true};
 const data=[{...common,id:'a',title:'テスト ティッシュ',affiliateApproved:true,affiliateEvidence:'fixture',affiliateUrl:'https://example.com/affiliate'},{...common,id:'b',title:'テスト 洗剤'},{...common,id:'c',category:'food',title:'テスト 食品'}];
 let liveUrl='https://example.com/?q='+encodeURIComponent('ティッシュ'),historyWrites=0;
 const context={DealCatalog:Catalog,document:{querySelector:s=>nodes[s.slice(1)],querySelectorAll:()=>buttons,createElement:t=>new Element(t)},location:{href:liveUrl,search:new URL(liveUrl).search},history:{replaceState:(_,__,u)=>{liveUrl=u.href;historyWrites++}},window:{addEventListener:()=>{}},fetch:async()=>({ok:true,json:async()=>({version:1,items:data})}),setInterval:()=>{},URL,Date,Intl};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../catalog-ui.js'),'utf8'),context);await new Promise(resolve=>setImmediate(resolve));
 const links=()=>walk(nodes['product-grid']).filter(x=>x.tagName==='a');
 assert.equal(nodes['product-grid'].children.length,1); assert.ok(links().some(x=>x.href==='https://example.com/affiliate'&&x.rel.includes('sponsored')&&x.textContent.includes('PR')));
 nodes['product-search'].value='洗剤'; nodes['product-search'].events.input();assert.equal(nodes['product-grid'].children.length,1);assert.ok(links().some(x=>x.href==='https://example.com/organic'&&!x.rel.includes('sponsored')));assert.ok(new URL(liveUrl).searchParams.get('q')==='洗剤');
 buttons[2].events.click();assert.equal(nodes['product-grid'].children.length,0);assert.equal(nodes['product-empty'].hidden,false);
 nodes['clear-product-search'].events.click();assert.equal(nodes['product-grid'].children.length,3);assert.ok(historyWrites>=3);
});
