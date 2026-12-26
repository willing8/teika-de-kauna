(function(){
const section=document.querySelector('#product-finder'),grid=document.querySelector('#product-grid'),empty=document.querySelector('#product-empty'),input=document.querySelector('#product-search'),filters=[...document.querySelectorAll('[data-deal-category]')];
if(!section||!grid||!empty||!input)return;let category='all';
const yen=x=>new Intl.NumberFormat('ja-JP').format(x)+'円';
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x};
const link=(cls,text,url)=>{const a=el('a',cls,text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
function render(){const rows=DealCatalog.select(DEALS,category,input.value);grid.replaceChildren();for(const r of rows){
if(!r.approvedAffiliate)continue;const card=el('article','find-card');
const final=r.cash;
const hasRef=r.showOff!==false&&Number.isSafeInteger(r.referencePrice)&&r.referencePrice>final;
const pct=hasRef?Math.round((1-final/r.referencePrice)*100):null;
if(r.image){const wrap=el('div','photo-wrap');const img=el('img','find-photo');img.src=r.image;img.alt=r.title;img.loading='lazy';wrap.append(img);
if(pct!==null&&pct>0){const badge=el('span','off-circle');badge.append(el('span','pct',pct+'%'),el('span','off','OFF'));badge.setAttribute('aria-label','通常価格より'+pct+'パーセント安い');wrap.append(badge)}
card.append(wrap)}
card.append(el('span','find-category',DealCatalog.CATEGORIES[r.category]),el('h3','',r.title));
const priceMain=el('p','price-main');
if(hasRef)priceMain.append(el('s','',yen(r.referencePrice)),el('span','arrow','→'));
const finalEl=el('span','final',yen(final));finalEl.append(el('small','',' 税込・送料込み'));
priceMain.append(finalEl);card.append(priceMain);
if(hasRef)card.append(el('p','save-line',yen(r.referencePrice-final)+'安い'));
if(r.unit)card.append(el('p','find-unit',r.unit));
const badges=el('p','deal-badges');for(const b of r.badges||[])badges.append(el('span','cond-badge',b));card.append(badges);
const actions=el('div','find-actions');
const buy=link('btn sm','販売店で価格・在庫を確認',r.approvedAffiliate);buy.rel='nofollow sponsored noopener';actions.append(buy);
for(const v of r.variants||[]){const a=link('find-variant',v.label+' '+yen(v.price)+' →',v.url);actions.append(a,el('p','meta',v.unit))}
card.append(actions);
const detail=el('details','find-evidence');detail.append(el('summary','','内訳・根拠を見る'));
if(r.flow)detail.append(el('p','price-flow',r.flow));
if(r.comparison)detail.append(el('p','meta',r.comparison));
if(r.referenceLabel)detail.append(el('p','meta',r.referenceLabel));
if(r.size)detail.append(el('p','meta',r.size));
if(r.shippingRegion)detail.append(el('p','meta',r.shippingRegion));
if(r.conditions)detail.append(el('p','meta',r.conditions));
detail.append(el('p','meta','確認：'+new Date(r.checkedAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})),link('find-link','販売店の商品ページ',r.approvedAffiliate));
if(r.comparisonUrl)detail.append(link('find-link',r.comparisonLabel||'比較元',r.comparisonUrl));
detail.append(el('p','meta','取得後24時間で自動非表示（販売期限ではありません）。'));
card.append(detail);grid.append(card)}empty.hidden=rows.length!==0;}
for(const b of filters)b.onclick=()=>{category=b.dataset.dealCategory;filters.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()};input.addEventListener('input',render);render();setInterval(render,60000);
})();
