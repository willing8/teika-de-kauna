const {test}=require('node:test'),assert=require('node:assert/strict');
global.DealCatalog=require('../catalog.js');
const {select}=require('../review.js'),data=require('../review-data.json').items;
test('three actual observed candidates',()=>assert.equal(select(data,'all','','recommended').length,3));
test('actual query changes shelf',()=>{assert.equal(select(data,'all','チョコ','recommended')[0].price,1999);assert.equal(select(data,'all','ティッシュ','recommended')[0].price,4521);assert.equal(select(data,'all','存在しない','recommended').length,0)});
test('sort and category',()=>{assert.equal(select(data,'food','','reviews')[0].reviews,10487);assert.equal(select(data,'daily','','price').length,1)});
test('no unverified shipping or ad approvals',()=>{assert.equal(select(data,'all','送料無料','recommended').length,0);assert.ok(data.every(r=>!r.affiliateApproved&&!r.imageApproved));assert.ok(data.every(r=>!DealCatalog.evaluate(r,Date.parse('2026-12-27T16:00:00+09:00')).ok))});
test('half price reflects listing price only',()=>assert.equal(select(data,'all','半額','recommended').length,2));
