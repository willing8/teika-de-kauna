(function(){
const section=document.querySelector('#product-finder'),grid=document.querySelector('#product-grid'),empty=document.querySelector('#product-empty'),input=document.querySelector('#product-search'),filters=[...document.querySelectorAll('[data-deal-category]')],sort=document.querySelector('#product-sort'),status=document.querySelector('#product-status'),heading=document.querySelector('#product-title');
if(!section||!grid||!empty||!input||!status||!sort||!heading)return;
let {query,category,sort:sortMode}=DealCatalog.intent(location.search);input.value=query;sort.value=sortMode;
let data=[],state='loading',lastSync=null;
const yen=x=>new Intl.NumberFormat('ja-JP').format(x)+'円';
const localDate=x=>new Date(x).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'});
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x};
const link=(cls,text,url,ad=false)=>{const a=el('a',cls,text);a.href=url;a.target='_blank';a.rel=ad?'nofollow sponsored noopener noreferrer':'noopener noreferrer';return a};
function syncUrl(){
  const url=new URL(location.href);const q=input.value.trim().slice(0,120);
  for(const [k,v] of [['q',q],['category',category==='all'?'':category],['sort',sort.value==='recommended'?'':sort.value]]){if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);}
  history.replaceState(null,'',url);
}
function render(){
  filters.forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.dealCategory===category)));
  const q=input.value.trim();heading.textContent=q?'「'+q+'」のお得商品':category==='all'?'今日の目玉商品':DealCatalog.CATEGORIES[category]+'のお得商品';
  const rows=DealCatalog.select(data,category,q,Date.now(),sort.value);
  status.textContent=state==='loading'?'商品情報を読み込み中…':(state==='error'?'更新ファイルを取得できません。期限内の確認済み情報のみ表示。　':'')+rows.length+'件'+(lastSync?' ｜ データ取得 '+localDate(lastSync):'');
  grid.replaceChildren();
  for(const r of rows){
    const card=el('article','find-card');
    const wrap=el('div','photo-wrap');const img=el('img','find-photo');img.src=r.image;img.alt=r.title;img.loading='lazy';img.addEventListener('error',()=>{img.remove();wrap.classList.add('missing-photo');wrap.append(el('span','meta','画像を取得できません'))},{once:true});wrap.append(img);
    if(r.verifiedPercent!==null&&r.verifiedPercent>0){const badge=el('span','off-circle');badge.append(el('span','pct',r.verifiedPercent+'%'),el('span','off','OFF'));badge.setAttribute('aria-label',r.referenceLabel+'との送料込み比較 '+r.verifiedPercent+'パーセント安い');wrap.append(badge)}
    card.append(wrap,el('span','find-category',DealCatalog.CATEGORIES[r.category]),el('h3','',r.title),el('p','meta',r.size));
    const priceMain=el('p','price-main');
    if(r.verifiedSavings!==null)priceMain.append(el('s','',yen(r.referencePrice)),el('span','arrow','→'));
    const finalEl=el('span','final',yen(r.cash));finalEl.append(el('small','',' 税込・送料込み'));priceMain.append(finalEl);card.append(priceMain);
    if(r.verifiedSavings!==null)card.append(el('p','save-line',yen(r.verifiedSavings)+'安い（'+r.referenceLabel+'比）'));
    else card.append(el('p','meta','比較価格未確認・割引率なし'));
    card.append(el('p','meta',r.shippingRegion),el('p','meta',r.conditions));
    if(r.discount>0)card.append(el('p','meta',r.discountConditions));
    if(r.foodExpiry)card.append(el('p','meta',r.foodExpiryType+'：'+localDate(r.foodExpiry)+'／到着見込み '+localDate(r.deliveryBy)));
    const actions=el('div','find-actions');actions.append(link('btn sm',r.approvedAffiliate?'販売店で確認（PR）':'販売店で確認',r.approvedAffiliate||r.merchantUrl,!!r.approvedAffiliate));card.append(actions);
    const detail=el('details','find-evidence');detail.append(el('summary','','価格内訳・確認日時'));
    detail.append(el('p','price-flow','商品代 '+yen(r.price)+' ＋ 送料 '+yen(r.shipping)+' − 値引 '+yen(r.discount)+' ＝ '+yen(r.cash)),el('p','meta','確認：'+localDate(r.checkedAt)),el('p','meta',r.expiresAt?'販売期限：'+localDate(r.expiresAt):'販売終了日未確認（24時間以内の確認情報のみ表示）'),link('find-link','販売元の確認ページ',r.source));
    if(r.verifiedSavings!==null)detail.append(link('find-link','比較根拠：'+r.referenceLabel,r.comparisonUrl));
    if(r.demand>0)detail.append(link('find-link','需要の根拠',r.demandSource));
    card.append(detail);grid.append(card);
  }
  empty.hidden=state==='loading'||rows.length!==0;
  empty.textContent=state==='error'?'更新情報に接続できません。時間をおいて再度お試しください。':(q||category!=='all'?'条件に合う確認済み商品はありません。キーワードや分類を変えてください。':'現在、販売条件まで確認できた特売はありません。次の更新をお待ちください。');
}
async function refresh(){
  try{const res=await fetch('deals-data.json',{cache:'no-store'});if(!res.ok)throw new Error('HTTP '+res.status);const feed=await res.json();if(feed.version!==1||!Array.isArray(feed.items))throw new Error('invalid feed');data=feed.items;state='ready';lastSync=Date.now();}
  catch{state='error';}render();
}
function changed(){syncUrl();render();}
for(const b of filters)b.addEventListener('click',()=>{category=b.dataset.dealCategory;changed()});
input.addEventListener('input',changed);sort.addEventListener('change',changed);
document.querySelector('#clear-product-search')?.addEventListener('click',()=>{input.value='';category='all';sort.value='recommended';changed();input.focus();});
window.addEventListener('popstate',()=>{const i=DealCatalog.intent(location.search);input.value=i.query;category=i.category;sort.value=i.sort;render()});
render();refresh();setInterval(render,60000);setInterval(refresh,300000);
if(query||category!=='all')section.scrollIntoView({block:'start'});
})();
