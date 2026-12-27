/* Home: approved production feed and explicitly isolated observation preview. */
const HomeLogic=(()=>{
  const C=typeof DealCatalog!=='undefined'?DealCatalog:require('./catalog.js');
  const https=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')}catch{return false}};
  const percent=r=>Number.isSafeInteger(r.referencePrice)&&r.referencePrice>r.price&&r.referenceLabel?Math.floor(100*(r.referencePrice-r.price)/r.referencePrice):null;
  const sorts=['recommended','discount','price','reviews'];
  function intent(search){const p=new URLSearchParams(search);return {...C.intent(search),sort:sorts.includes(p.get('sort'))?p.get('sort'):'recommended'}}
  function preview(rows,category,q,sort,now){
    const tokens=C.queryTokens(q),normalized=String(q).normalize('NFKC');
    return rows.filter(r=>https(r.merchantUrl)&&Number.isSafeInteger(r.price)&&r.price>0&&(!r.expiresAt||Date.parse(r.expiresAt)>now)&&(category==='all'||r.category===category||(category==='loss'&&r.tags?.includes('訳あり')))&&(!normalized.includes('送料無料')||(r.shippingVerified===true&&r.shipping===0))&&(!normalized.includes('半額')||percent(r)>=50)&&C.scoreQuery(r,tokens)>=0).map(r=>({...r,previewPercent:percent(r),relevance:C.scoreQuery(r,tokens)})).sort((a,b)=>b.relevance-a.relevance||(sort==='price'?a.price-b.price:sort==='discount'?(b.previewPercent??-1)-(a.previewPercent??-1):sort==='reviews'?(b.reviews??0)-(a.reviews??0):(b.previewPercent??0)-(a.previewPercent??0)||(b.reviews??0)-(a.reviews??0))||a.id.localeCompare(b.id));
  }
  function select(rows,cat,q,sort,now,isPreview){
    if(isPreview)return preview(rows,cat,q,sort,now);
    return C.select(rows,cat,q,now,sort==='reviews'?'recommended':sort);
  }
  function total(p,s,d){const values=[p,s,d];if(values.some(v=>!/^\d+$/.test(String(v))||!Number.isSafeInteger(Number(v))||Number(v)>1e9))return null;const [a,b,c]=values.map(Number);return c>a?null:a+b-c;}
  function searchLinks(q){const yahoo=new URL('https://shopping.yahoo.co.jp/search');if(q)yahoo.searchParams.set('p',q);return {yahoo:yahoo.href,rakuten:q?'https://search.rakuten.co.jp/search/mall/'+encodeURIComponent(q)+'/':'https://search.rakuten.co.jp/'}}
  return {https,percent,intent,preview,select,total,searchLinks};
})();
if(typeof module!=='undefined')module.exports=HomeLogic;
if(typeof document!=='undefined')(()=>{
  'use strict';
  const $=id=>document.getElementById(id), el=(tag,cls,txt)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(txt!=null)node.textContent=txt;return node};
  const yen=n=>Number(n).toLocaleString('ja-JP')+'円';
  const isPreview=HOME_CONFIG.preview===true;
  let data=isPreview?HOME_CONFIG.items:[], state=HomeLogic.intent(location.search), failed=false, loaded=isPreview;
  const categoryLabels={all:'すべて',...DealCatalog.CATEGORIES};
  $('query').value=state.query;$('sort').value=state.sort;
  if(!isPreview){$('sort').querySelector('option[value="reviews"]').remove();if(state.sort==='reviews'){state.sort='recommended';$('sort').value=state.sort}}
  if(isPreview){$('preview-notice').style.display='block';$('product-title').textContent='目玉商品候補';$('shelf-note').textContent=HOME_CONFIG.observedDate+' 観測時点の販売ページ掲載価格。現在の価格を保証しません。'}
  for(const [key,label] of Object.entries(categoryLabels)){const b=el('button','',label);b.type='button';b.dataset.category=key;b.addEventListener('click',()=>{state.category=key;render(true)});$('categories').append(b)}
  function card(r){
    const a=el('article','product'),photo=el('div','photo'),body=el('div','body');
    const placeholder=()=>photo.prepend(el('span','placeholder','商品写真は販売ページへ'));
    const image=isPreview?r.previewImage:r.image;
    if(HomeLogic.https(image)){const img=el('img');img.src=image;img.alt=r.title;img.loading='lazy';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>{img.remove();placeholder()},{once:true});photo.append(img)}else placeholder();
    const rate=isPreview?r.previewPercent:r.verifiedPercent;
    if(rate!=null){const badge=el('div','discount');badge.append(el('strong','',rate+'%'),el('span','',isPreview?'表示価格比':'実質OFF'));photo.append(badge)}
    body.append(el('span','tag',categoryLabels[r.category]+(isPreview?' · 掲載候補':'')),el('h3','',r.title),el('p','meta',r.size));
    const price=el('p','price',yen(isPreview?r.price:r.cash));price.append(el('small','',isPreview?' 掲載価格':' 送料込支払額'));body.append(price);
    if(rate!=null)body.append(el('p','ref',(r.referenceLabel||'比較基準')+' '+yen(r.referencePrice)));
    if(isPreview&&r.unitLabel)body.append(el('p','meta',r.unitLabel));
    if(isPreview){body.append(el('p','meta',r.listedShipping||'送料未確認'));if(r.reviews>0)body.append(el('p','meta','レビュー '+r.reviews.toLocaleString('ja-JP')+'件'));if(r.dispatch)body.append(el('p','meta',r.dispatch))}
    else {body.append(el('p','meta','商品 '+yen(r.price)+' / 送料 '+yen(r.shipping)+' / 値引 '+yen(r.discount)),el('p','meta',r.shippingRegion+'・'+r.conditions))}
    if(r.expiresAt)body.append(el('p','meta','販売期限：'+new Date(r.expiresAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})));
    const dst=isPreview?r.merchantUrl:r.approvedAffiliate||r.merchantUrl;
    if(HomeLogic.https(dst)){const ad=!isPreview&&Boolean(r.approvedAffiliate);const link=el('a','cta',ad?'販売ページへ（PR）':'販売ページで確認');link.href=dst;link.target='_blank';link.rel=ad?'nofollow sponsored noopener noreferrer':'noopener noreferrer';body.append(link)}
    if(isPreview){const details=el('details','pdetails');details.append(el('summary','','公開前の確認項目'),el('p','',(r.pending||[]).join('・')));body.append(details)}
    a.append(photo,body);return a;
  }
  function render(sync=false){
    const rows=HomeLogic.select(data,state.category,state.query,state.sort,Date.now(),isPreview);
    $('products').replaceChildren(...rows.map(card));$('empty').hidden=rows.length!==0;
    $('status').textContent=(isPreview?'候補 ':failed?'更新失敗・有効な保存データ ':!loaded?'読み込み中… ':'確認済み ')+rows.length+'件';
    for(const b of $('categories').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.category===state.category));
    const query=state.query.trim()||(state.category==='all'?'':categoryLabels[state.category]),links=HomeLogic.searchLinks(query);
    $('yahoo-search').href=links.yahoo;$('rakuten-search').href=links.rakuten;
    if(sync){const p=new URLSearchParams();if(state.query)p.set('q',state.query);if(state.category!=='all')p.set('category',state.category);if(state.sort!=='recommended')p.set('sort',state.sort);try{history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash)}catch{}}
    for(const a of document.querySelectorAll('[data-expire]'))if(Date.parse(a.dataset.expire)<=Date.now()){a.removeAttribute('href');a.textContent='掲載期限終了';a.setAttribute('aria-disabled','true')}
  }
  $('query').addEventListener('input',()=>{state.query=$('query').value;render(true)});
  $('sort').addEventListener('change',()=>{state.sort=$('sort').value;render(true)});
  $('reset').addEventListener('click',()=>{state={query:'',category:'all',sort:'recommended'};$('query').value='';$('sort').value='recommended';render(true)});
  for(const b of document.querySelectorAll('[data-pick]'))b.addEventListener('click',()=>{state.query=b.dataset.pick;state.category='all';$('query').value=state.query;render(true);$('product-finder').scrollIntoView({behavior:'smooth'})});
  async function refresh(){try{const response=await fetch('deals-data.json',{cache:'no-store'});if(!response.ok)throw Error('HTTP');const json=await response.json();if(!Array.isArray(json.items))throw Error('invalid feed');data=json.items;failed=false;loaded=true}catch{failed=true}render()}
  function compare(){const a=HomeLogic.total($('pa').value,$('sa').value,$('da').value),b=HomeLogic.total($('pb').value,$('sb').value,$('db').value);$('ta').textContent=a===null?'—':yen(a);$('tb').textContent=b===null?'—':yen(b);$('comparison').textContent=a===null||b===null?'両店の有効な金額を入力してください。':a===b?'両店は同額です。':(a<b?'A店':'B店')+'が '+yen(Math.abs(a-b))+' 安いです。'}
  $('calcgrid').addEventListener('input',compare);
  render();if(!isPreview){refresh();setInterval(refresh,300000)}setInterval(render,60000);
})();
