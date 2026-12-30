const test=require('node:test'),assert=require('node:assert/strict'),C=require('../catalog.js'),I=require('../integrated-ui.js'),P=require('../tools/build-intent-pages.cjs');
const now=Date.parse('2026-12-29T00:00:00Z'),t='2026-12-28T23:00:00Z';
const base={id:'a',title:'TEST ONLY ティッシュ 200組',size:'200組',category:'daily',headlineEligible:true,headlineReason:'fixture staple',price:1000,shipping:0,discount:0,taxIncluded:true,shippingRegion:'fixture',shippingVerified:true,conditions:'fixture',source:'https://example.com/proof',merchantUrl:'https://example.com/sku',evidenceChecked:true,verifiedBy:'test',checkedAt:t,stock:true,eligible:true,saleEndUnknown:true,image:'https://example.com/test.png',imageApproved:true,referencePrice:2000,referenceSameItem:true,referenceSameConditions:true,referenceIncludesShipping:true,comparisonUrl:'https://example.com/ref',referenceLabel:'fixture',referenceCheckedAt:t};
const rows=[base,{...base,id:'b',price:800,title:'TEST ONLY ティッシュ 200組 B',referencePrice:undefined},{...base,id:'c',category:'pet',title:'TEST ONLY 猫砂',price:700,discount:100,discountConditions:'fixture',expiresAt:'2026-12-29T12:00:00Z'}];
test('検索語最安値は商品名で絞り税込総額順',()=>assert.deepEqual(C.select(rows,'all','ティッシュ 最安値',now).map(x=>x.id),['b','a']));
test('クーポンは検証済み値引きだけ',()=>assert.deepEqual(C.select(rows,'all','クーポン',now).map(x=>x.id),['c']));
test('比較と特売は比較証拠又は値引き条件あり',()=>{assert.deepEqual(C.select(rows,'all','ティッシュ 比較',now).map(x=>x.id),['a']);assert.deepEqual(C.select(rows,'daily','特売',now).map(x=>x.id),['a'])});
test('目玉・関連も検索意図外商品を出さない',()=>{const p=I.plan(rows,now,false,'daily','ティッシュ');assert.equal(p.feature.category,'daily');assert.ok(p.related.every(x=>x.category==='daily'));assert.equal(I.plan(rows,now,false,'daily','猫砂').feature,undefined)});
test('10入口に固有のタイトル・初期検索・canonical、未承認のnoindex',()=>{assert.equal(P.pages.length,10);for(const row of P.pages){let s=P.page(row);assert.ok(s.includes('data-intent-query="'+row[1]+'"'));assert.ok(s.includes('https://teika-de-kauna.netlify.app/deals/'+row[0]+'.html'));assert.ok(s.includes('noindex,follow'));assert.equal((s.match(/id="product-grid"/g)||[]).length,1);assert.ok(s.includes('developer.yahoo.co.jp/sitemap/'));assert.ok(s.includes('https://yahoo.jp/NwvFyQ'));assert.ok(s.includes('hb.afl.rakuten.co.jp'));assert.ok(s.includes('id="yahoo-promo" hidden data-expires='));assert.ok(s.includes('rel="nofollow sponsored noopener noreferrer"'))}});
test('同じ猫砂の別表記でも最安値は送料・値引き込み総額順、通常検索は関連順',()=>{
 const same={...base,category:'pet',size:'5L×4',shipping:0,price:3190,referencePrice:undefined};
 const a={...same,id:'literal',title:'猫砂 5L×4'};
 const b={...same,id:'alias',title:'キャットリター 5L×4',price:2690,shipping:300};
 const stale={...same,id:'stale',title:'猫砂 5L×4',price:1200,checkedAt:'2026-12-27T00:00:00Z'};
 assert.deepEqual(C.select([a,b,stale],'pet','猫砂 最安値',now).map(x=>[x.id,x.cash]),[['alias',2990],['literal',3190]]);
 assert.deepEqual(C.select([a,b,stale],'pet','猫砂',now).map(x=>x.id),['literal','alias']);
 assert.deepEqual(C.select([a,b,stale],'pet','猫砂 クーポン',now),[]);
});
