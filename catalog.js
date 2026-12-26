/* Product entries published only when evidence, freshness and purchase conditions are complete. No network/tracking. */
const DealCatalog=(()=>{
const CATEGORIES={food:'食品',daily:'日用品',pet:'ペット',baby:'育児',loss:'訳あり・食品ロス'};
const money=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9;
const str=x=>typeof x==='string'&&x.trim().length>0;
const https=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}};
function stamp(x){if(typeof x!=='string')return false;const m=x.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:Z|[+-]\d{2}:\d{2})$/);if(!m||!Number.isFinite(Date.parse(x)))return false;const [y,mo,d,h,mi,se]=m.slice(1).map(Number);if(y<1000||mo<1||mo>12||d<1||h>23||mi>59||se>59)return false;return d<=new Date(Date.UTC(y,mo,0)).getUTCDate();}
function evaluate(r,now=Date.now()){
const errors=[];if(!Number.isFinite(now))return {ok:false,errors:['現在時刻']};
if(!r||typeof r!=='object')return {ok:false,errors:['商品情報なし']};
if(!str(r.id)||!str(r.title)||!Object.hasOwn(CATEGORIES,r.category))errors.push('基本情報');
if(!str(r.size)||!str(r.shippingRegion)||!str(r.conditions))errors.push('容量・配送先・条件');
if(!money(r.price)||!money(r.shipping)||!money(r.discount)||r.discount>r.price)errors.push('価格・送料・値引');
if(!https(r.source)||!https(r.merchantUrl)||r.evidenceChecked!==true)errors.push('一次情報');
if(!stamp(r.checkedAt)||Date.parse(r.checkedAt)>now||now-Date.parse(r.checkedAt)>24*3600000)errors.push('確認時刻');
if(r.stock!==true||r.eligible!==true)errors.push('在庫・適用');
if(!stamp(r.expiresAt)||Date.parse(r.expiresAt)<=now)errors.push('期限');
if(errors.length)return {ok:false,errors};
const cash=r.price+r.shipping-r.discount;
const affiliate=r.affiliateApproved===true&&https(r.affiliateUrl)&&str(r.affiliateEvidence)?r.affiliateUrl:null;
return {ok:true,cash,affiliate};
}
function select(rows,category='all',query='',now=Date.now()){
const seen=new Set(), q=String(query).normalize('NFKC').toLowerCase().trim();
return (Array.isArray(rows)?rows:[]).flatMap(r=>{const ev=evaluate(r,now);if(!ev.ok||seen.has(r.id))return [];seen.add(r.id);if(category!=='all'&&category!==r.category)return [];if(![r.title,r.size,CATEGORIES[r.category]].join(' ').normalize('NFKC').toLowerCase().includes(q))return [];return [{...r,cash:ev.cash,approvedAffiliate:ev.affiliate}]});
}
return Object.freeze({evaluate,select,CATEGORIES});
})();
if(typeof module!=='undefined')module.exports=DealCatalog;
