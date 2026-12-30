/* Single feed and acceptance gate for featured, related, search and loss page. */
const IntegratedDeals=(()=>{
 const C=typeof DealCatalog!=='undefined'?DealCatalog:require('./catalog.js');
 const https=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')}catch{return false}};
 const isLoss=r=>r.category==='loss'||r.perishable===true||r.tags?.some(t=>['訳あり','食品ロス','賞味期限間近'].includes(t));
 const validPreview=(r,now)=>r&&https(r.merchantUrl)&&Number.isSafeInteger(r.price)&&r.price>0&&(!r.expiresAt||Date.parse(r.expiresAt)>now)&&(!r.foodExpiry||Date.parse(r.foodExpiry)>now);
 const previewRatio=r=>Number.isSafeInteger(r.referencePrice)&&r.referencePrice>r.price&&r.referenceLabel?Math.floor((r.referencePrice-r.price)*100/r.referencePrice):null;
 function select(data,cat,q,sort,now,preview){
   if(!preview){let rows=C.select(data,cat==='loss'?'all':cat,q,now,sort);return cat==='loss'?rows.filter(isLoss):rows}
   const raw=String(q).normalize('NFKC'),tokens=C.queryTokens(q);
   return data.filter(r=>validPreview(r,now)&&(cat==='all'||cat==='loss'&&isLoss(r)||r.category===cat)&&(!raw.includes('送料無料')||r.shippingVerified===true&&r.shipping===0)&&(!raw.includes('半額')||previewRatio(r)>=50)&&C.scoreQuery(r,tokens)>=0).map(r=>({...r,relevance:C.scoreQuery(r,tokens),previewRatio:previewRatio(r)})).sort((a,b)=>b.relevance-a.relevance||(sort==='price'?a.price-b.price:sort==='discount'?(b.previewRatio??-1)-(a.previewRatio??-1):sort==='new'?Date.parse(b.observedAt)-Date.parse(a.observedAt):(b.previewRatio??0)-(a.previewRatio??0)||(b.reviews??0)-(a.reviews??0))||a.id.localeCompare(b.id))
 }
 function headlineEligible(r){return r.headlineEligible===true&&typeof r.headlineReason==='string'&&r.headlineReason.trim().length>0;}
 function priceContext(r,preview){return preview?'掲載商品代・送料要確認':'税込・送料込み（配送先：'+r.shippingRegion+'）';}
 function plan(data,now,preview,category='all',query='',sort='recommended'){
   const all=select(data,category,query,sort,now,preview);
   const staples=all.filter(headlineEligible);
   const feature=preview?all.find(r=>r.id==='otameshi-mizkan-4902106856214-12')||all[0]:staples.find(r=>r.verifiedPercent!==null&&r.verifiedPercent>0&&r.demand>0)||staples.find(r=>r.verifiedPercent!==null&&r.verifiedPercent>0)||staples[0];
   const related=all.filter(r=>r.id!==feature?.id).slice(0,2);
   const search=select(data,category,query,sort,now,preview);
   return {feature,related,search,loss:select(data,'loss','','recommended',now,preview)};
 }
 function href(r,preview){let ad=!preview&&https(r.approvedAffiliate);const url=ad?r.approvedAffiliate:r.merchantUrl;return https(url)?{url,ad}:null}
 function linkLabel(r,link){let host='';try{host=new URL(r.merchantUrl).hostname}catch{}
   const name=host==='rakuten.co.jp'||host.endsWith('.rakuten.co.jp')?'楽天市場':host==='shopping.yahoo.co.jp'||host.endsWith('.shopping.yahoo.co.jp')?'Yahoo!ショッピング':null;
   return name?r.title+'｜'+name+'で見る'+(link.ad?'（PR）':''):link.ad?'販売ページへ（PR）':'販売ページで確認';
 }
 return {plan,select,isLoss,href,https,previewRatio,linkLabel,headlineEligible,priceContext};
})();
if(typeof module!=='undefined')module.exports=IntegratedDeals;
if(typeof document!=='undefined')(()=>{
 const $=id=>document.getElementById(id),el=(t,c,v)=>{const x=document.createElement(t);if(c)x.className=c;if(v!==undefined)x.textContent=v;return x};
 const yen=n=>Number(n).toLocaleString('ja-JP')+'円',date=x=>new Date(x).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'});
 const preview=typeof INTEGRATED_PREVIEW!=='undefined'&&INTEGRATED_PREVIEW.preview===true;
 const page=document.body.dataset.page,home=page==='home',filters=[...document.querySelectorAll('[data-deal-category]')];
 const initialQuery=()=>{const p=new URLSearchParams(location.search);if(!p.has('q')&&document.body.dataset.intentQuery)p.set('q',document.body.dataset.intentQuery);if(!p.has('category')&&document.body.dataset.intentCategory)p.set('category',document.body.dataset.intentCategory);return DealCatalog.intent(p.toString())};
 let hasReadySnapshot=false;
 let liveData=[],liveState='waiting',data=preview?INTEGRATED_PREVIEW.items:[],state=preview?'ready':'loading',intent=initialQuery();
 if(home){$('product-search').value=intent.query;$('product-sort').value=intent.sort;if(preview)$('preview-banner').hidden=false}
 function note(x){return el('p','integrated-note',x)}
 function card(r,featured=false,wake=false){
   const article=el('article',featured?'medama-grid deal-tile featured-tile':wake?'card deal-tile':'find-card card deal-tile');if(wake)article.id='deal-'+encodeURIComponent(r.id);
   const photo=el('div',featured?'medama-product-photo integrated-photo':'integrated-photo');
   const img=preview?r.previewImage:r.image;
   if(IntegratedDeals.https(img)){const pic=el('img');pic.src=img;pic.alt=r.title;pic.loading=featured?'eager':'lazy';pic.referrerPolicy='no-referrer';pic.addEventListener('error',()=>{pic.remove();photo.append(note('商品写真は販売ページで確認'))},{once:true});photo.append(pic)}else photo.append(note('商品写真は販売ページで確認'));
   const pct=preview?r.previewRatio:r.verifiedPercent;
   const body=el('div','body');body.append(el(featured?'h3':'h3','',r.title),note(r.size));
   if(pct!==null&&pct!==undefined&&pct>0){const badge=el('span','integrated-badge');badge.append(el('strong','',pct+'%'),el('span','',preview?'表示価格比':'送料込OFF'));body.append(badge)}
   const ref=preview?r.referencePrice:r.verifiedPercent!==null?r.referencePrice:null;
   if(ref&&pct>0){const comp=el('p','compare-price');comp.append(el('span','',preview?'販売店表示参考：':'比較総額：'),el('s','',yen(ref)));body.append(comp)}
   body.append(el('p','integrated-cash',yen(preview?r.price:r.cash)),el('p','price-context',IntegratedDeals.priceContext(r,preview)));
   if(!preview&&r.verifiedSavings>0)body.append(el('p','value-line savings-line',yen(r.verifiedSavings)+'お得'));
   if(preview&&r.unitLabel)body.append(el('p','value-line',r.unitLabel));
   if(preview&&Number.isFinite(r.rating)&&Number.isInteger(r.reviews)&&r.reviews>0)body.append(el('p','rating-line','★ '+r.rating.toFixed(2)+' / 5（'+r.reviews.toLocaleString('ja-JP')+'件・販売店表示）'));
   if(!preview&&r.reviewVerified===true&&Number.isFinite(r.rating)&&r.rating>=0&&r.rating<=5&&Number.isInteger(r.reviews)&&r.reviews>0&&IntegratedDeals.https(r.reviewSource)&&Number.isFinite(Date.parse(r.reviewCheckedAt))&&Date.parse(r.reviewCheckedAt)<=Date.now()&&Date.now()-Date.parse(r.reviewCheckedAt)<86400000)body.append(el('p','rating-line','★ '+r.rating.toFixed(2)+' / 5（'+r.reviews.toLocaleString('ja-JP')+'件・販売店表示）'));
   if(r.foodExpiry)body.append(el('p','value-line',(preview?'賞味期限表示':r.foodExpiryType)+'：'+new Date(r.foodExpiry).toLocaleDateString('ja-JP',{timeZone:'Asia/Tokyo'})));
   if(!preview&&r.usage>0&&typeof r.usageLabel==='string'&&r.usageLabel.trim())body.append(el('p','value-line',r.usageLabel.slice(0,70)));
   if(!preview&&r.discount>0)body.append(el('p','value-line','クーポン等の適用条件あり'));
   if(preview)body.append(el('p','price-context','未受入候補・価格等要確認'));
   const detail=el('details');detail.append(el('summary','','送料・条件・確認情報'));
   if(preview){if(r.referencePrice&&r.referenceLabel)detail.append(note(r.referenceLabel+'：'+yen(r.referencePrice)+'。送料込み比較ではありません。'));if(r.listedShipping)detail.append(note(r.listedShipping));if(r.dispatch)detail.append(note(r.dispatch));if(r.foodExpiry)detail.append(note('賞味期限表示：'+date(r.foodExpiry)));detail.append(note('候補・未受入／観測：'+date(r.observedAt)))}
   else{if(r.verifiedPercent!==null)detail.append(note(r.referenceLabel+'：'+yen(r.referencePrice)+'／'+yen(r.verifiedSavings)+'安い'));else detail.append(note('比較根拠未確認・割引率なし'));detail.append(note('商品 '+yen(r.price)+' ＋ 送料 '+yen(r.shipping)+' − 値引 '+yen(r.discount)),note(r.shippingRegion+'・'+r.conditions),note('確認：'+date(r.checkedAt)));if(r.discount>0)detail.append(note(r.discountConditions));if(r.foodExpiry)detail.append(note(r.foodExpiryType+'：'+date(r.foodExpiry)+'／到着見込み '+date(r.deliveryBy)))}
   if(r.expiresAt)detail.append(note('販売期限：'+date(r.expiresAt)));
   if(!preview){const a=el('a','find-link','確認根拠');a.href=r.source;a.rel='noopener noreferrer';a.target='_blank';detail.append(a)}
   body.append(detail);
   const link=IntegratedDeals.href(r,preview);if(link){const a=el('a','btn sm',IntegratedDeals.linkLabel(r,link));a.href=link.url;a.rel=link.ad?'nofollow sponsored noopener noreferrer':'noopener noreferrer';a.target='_blank';body.append(a)}
   article.append(photo,body);return article;
 }
 function message(){return state==='loading'?'読み込み中…':state==='error'?'更新情報を取得できません。有効な確認情報のみ表示しています。':'現在、条件を確認できた商品はありません。販売店検索やクーポンをご利用ください。'}
 function renderLive(now){
   if(!home||!$('live-grid'))return;
   const tokens=DealCatalog.queryTokens(intent.query);
   const mode=DealCatalog.queryMode(intent.query);
   const rows=liveData.filter(r=>{const t=Date.parse(r.observedAt);return Number.isFinite(t)&&t<=now&&now-t<86400000&&(!r.expiresAt||Date.parse(r.expiresAt)>now)&&(intent.category==='all'||r.category===intent.category)&&DealCatalog.scoreQuery({...r,tags:[r.query]},tokens)>=0&&!intent.query.includes('半額')&&!intent.query.includes('送料無料')&&!['coupon','compare','deal'].includes(mode)}).sort((a,b)=>DealCatalog.scoreQuery({...b,tags:[b.query]},tokens)-DealCatalog.scoreQuery({...a,tags:[a.query]},tokens)||(intent.sort==='price'||intent.sort==='recommended'&&mode==='price'?a.price-b.price:intent.sort==='new'?Date.parse(b.observedAt)-Date.parse(a.observedAt):b.score-a.score)).slice(0,12);
   $('live-grid').replaceChildren(...rows.map(r=>{
     const c=el('article','find-card card'),b=el('div','body');if(IntegratedDeals.https(r.image)){const i=el('img','find-photo');i.src=r.image;i.alt=r.title;i.loading='lazy';c.append(i)}
     b.append(el('h3','',r.title),el('p','integrated-cash',yen(r.price)+'（商品代）'),note(r.shippingLabel),note('検索取得：'+date(r.observedAt)+'／現物・送料・比較は販売元で確認'));
     if(IntegratedDeals.https(r.url)){const a=el('a','btn sm',r.ad?'販売ページへ（PR）':'販売ページで確認');a.href=r.url;a.rel=r.ad?'nofollow sponsored noopener noreferrer':'noopener noreferrer';a.target='_blank';b.append(a)}c.append(b);return c;
   }));
   $('live-status').textContent=rows.length?'検索結果 '+rows.length+'件（割引率未検証）':liveState==='ready'?'一致する新しい検索結果はありません。':preview?'公開前プレビューでは自動取得は行いません。':'検索API未接続・更新待ち。上の販売店検索をご利用ください。';
 }
 async function refreshLive(){if(!home||preview)return;try{const r=await fetch('/api/deal-search',{cache:'no-store'});if(!r.ok)throw Error('HTTP');const j=await r.json();if(j.version!==1||!Array.isArray(j.items))throw Error('format');liveData=j.items;liveState=j.state}catch{liveState='error'}render()}
 function render(){
   const now=Date.now(),model=IntegratedDeals.plan(data,now,preview,intent.category,intent.query,intent.sort);
   if(home){
     const active=!!intent.query.trim()||intent.category!=='all';
     document.body.dataset.searchIntent=String(active);
     const mode=DealCatalog.queryMode(intent.query);
     const modeLabel={price:'配送先別・支払総額が安い順（確認済みの範囲）',coupon:'適用条件を確認したクーポン',compare:'同一商品・同条件の価格比較',deal:'確認済み特売・値引き',all:'確認済み商品'};
     if($('intent-summary'))$('intent-summary').textContent=active?modeLabel[mode]:'';
     if($('product-title'))$('product-title').textContent=active?(intent.query.trim()?intent.query.trim()+' のお得情報':DealCatalog.CATEGORIES[intent.category]+'のお得情報'):'特売を探す';
     $('medama-product').replaceChildren(...(model.feature?[card(model.feature,true)]:[]));$('medama-empty').hidden=!!model.feature;$('medama-empty').textContent=model.search.length&&!model.feature?'日常消費・定番品の目玉は確認中です。その他の商品は下でご覧ください。':message();
     $('related-products').replaceChildren(...model.related.map(r=>card(r)));$('related-empty').hidden=true;$('related-empty').textContent=message();
     $('product-grid').replaceChildren(...model.search.map(r=>card(r)));$('product-empty').hidden=model.search.length>0;$('product-empty').textContent=message();
     $('product-status').textContent=(preview?'未受入候補：':state==='error'?'更新失敗・有効商品：':'確認済み商品：')+model.search.length+'件';
     filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dealCategory===intent.category)));
     let q=DealCatalog.queryTokens(intent.query).join(' ')|| (intent.category==='all'?'':DealCatalog.CATEGORIES[intent.category]);let y=new URL('https://shopping.yahoo.co.jp/search');if(q)y.searchParams.set('p',q);$('yahoo-search').href=y.href;$('rakuten-search').href=q?'https://search.rakuten.co.jp/search/mall/'+encodeURIComponent(q)+'/':'https://search.rakuten.co.jp/';
   }else{
     $('wake-toc').replaceChildren(...model.loss.map(r=>{const li=el('li'),a=el('a','',r.title);a.href='#deal-'+encodeURIComponent(r.id);li.append(a);return li}));
     $('wake-table').replaceChildren(...model.loss.map(r=>{const tr=el('tr');const days=r.foodExpiry?Math.ceil((Date.parse(r.foodExpiry)-now)/86400000):null;for(const v of [r.title,yen(r.cash),r.foodExpiry?date(r.foodExpiry):'—',days===null?'—':'あと'+days+'日'])tr.append(el('td','',v));return tr}));
     $('wake-products').replaceChildren(...model.loss.map(r=>card(r,false,true)));$('wake-status').textContent=model.loss.length?'確認済み '+model.loss.length+'件':message();
   }
   renderLive(now);if(home&&now>=Date.parse('2027-01-04T00:00:00+09:00')){for(const node of document.querySelectorAll('[data-card-offer]'))node.hidden=true;if($('card-freshness'))$('card-freshness').textContent='特典額は再確認中。公式ページで最新条件をご確認ください。'}
   for(const offer of document.querySelectorAll('[data-expires]')){const end=Date.parse(offer.dataset.expires);if(!Number.isFinite(end)||end<=now){offer.replaceChildren(note('掲載期限終了'));offer.hidden=true}else offer.hidden=false}
 }
 function change(){const p=new URLSearchParams();if(intent.query||document.body.dataset.intentQuery)p.set('q',intent.query);if(intent.category!=='all'||document.body.dataset.intentCategory)p.set('category',intent.category);if(intent.sort!=='recommended')p.set('sort',intent.sort);try{history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash)}catch{}render()}
 if(home){$('product-search').addEventListener('input',()=>{intent.query=$('product-search').value.slice(0,120);change()});$('product-sort').addEventListener('change',()=>{intent.sort=$('product-sort').value;change()});for(const b of filters)b.addEventListener('click',()=>{intent.category=b.dataset.dealCategory;change()});$('clear-product-search').addEventListener('click',()=>{intent={query:'',category:'all',sort:'recommended'};$('product-search').value='';$('product-sort').value='recommended';change()});window.addEventListener('popstate',()=>{intent=initialQuery();$('product-search').value=intent.query;$('product-sort').value=intent.sort;render()})}
 async function refresh(){try{
   let r=await fetch('/api/approved-deals',{cache:'no-store'}),j;
   if(r.status!==404){if(!r.ok)throw Error('HTTP');j=await r.json()}
   const fallback=r.status===404||j?.state==='disabled'||j?.state==='waiting';
   if(fallback){
     // Only bootstrap before the first authoritative snapshot; never revive seed after a ready response.
     if(hasReadySnapshot){state='error';render();return;}
     r=await fetch('/deals-data.json',{cache:'no-store'});if(!r.ok)throw Error('HTTP');j=await r.json();
   }
   if(j?.version!==1||!Array.isArray(j.items))throw Error('format');
   if(!fallback){if(j.state!==undefined&&j.state!=='ready')throw Error('state');hasReadySnapshot=true;}
   data=j.items;state='ready';
   if($('last-updated')&&j.generatedAt)$('last-updated').textContent='確認済み商品データの更新：'+date(j.generatedAt);
 }catch{state='error'}render()}
 render();if(!preview){refresh();refreshLive();setInterval(refresh,300000);if(home)setInterval(refreshLive,300000)}setInterval(render,60000);
})();
