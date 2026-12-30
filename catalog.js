/* Dynamic shelf: approved evidence only; no requests or tracking. */
const DealCatalog=(()=>{
  const CATEGORIES={food:'食品',drink:'飲料',daily:'日用品',pet:'ペット',baby:'育児',loss:'訳あり・食品ロス'};
  const aliases={ティッシュ:['ティッシュ','ティシュ','tissue'],洗剤:['洗剤','洗濯洗剤','アタック','アリエール','ナノックス','柔軟剤'],米:['米','こめ','ごはん','無洗米','精米'],飲料:['飲料','ドリンク','ジュース','お茶','コーヒー','水','炭酸'],訳あり:['訳あり','わけあり','賞味期限間近','食品ロス','在庫処分','廃番','旧包装','ギフト解体'],猫砂:['猫砂','ねこ砂','猫トイレ','キャットリター'],ラーメン:['ラーメン','カップ麺','カップラーメン','インスタント麺'],トイレットペーパー:['トイレットペーパー','トイレットロール','トイレット紙']};
  const str=x=>typeof x==='string'&&x.trim().length>0;
  const money=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9;
  const norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).trim();
  const https=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')}catch{return false}};
  function stamp(x){if(typeof x!=='string')return false;const m=x.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:Z|[+-]\d{2}:\d{2})$/);if(!m||!Number.isFinite(Date.parse(x)))return false;const [y,mo,d,h,mi,se]=m.slice(1).map(Number);return y>=1000&&mo>=1&&mo<=12&&d>=1&&d<=new Date(Date.UTC(y,mo,0)).getUTCDate()&&h<=23&&mi<=59&&se<=59;}
  function evaluate(r,now=Date.now()){
    const errors=[];if(!Number.isFinite(now)||!r||typeof r!=='object')return {ok:false,errors:['入力不正']};
    if(!str(r.id)||!str(r.title)||!Object.hasOwn(CATEGORIES,r.category)||!str(r.size))errors.push('商品ID・商品名・容量');
    if(!str(r.shippingRegion)||!str(r.conditions)||r.shippingVerified!==true)errors.push('配送先・送料・購入条件');
    if(!money(r.price)||r.price===0||!money(r.shipping)||!money(r.discount)||r.discount>r.price||r.taxIncluded!==true)errors.push('税込価格・送料・値引');
    if(!https(r.source)||!https(r.merchantUrl)||r.evidenceChecked!==true||!str(r.verifiedBy))errors.push('販売店一次情報・受入');
    if(!stamp(r.checkedAt)||Date.parse(r.checkedAt)>now||now-Date.parse(r.checkedAt)>=86400000)errors.push('確認時刻・24時間超過');
    if(r.stock!==true||r.eligible!==true)errors.push('在庫・適用条件');
    if(r.expiresAt!=null&&(!stamp(r.expiresAt)||Date.parse(r.expiresAt)<=now))errors.push('販売期限');
    if(r.expiresAt==null&&r.saleEndUnknown!==true)errors.push('販売期限未確認');
    if(r.discount>0&&(!str(r.discountConditions)||!stamp(r.expiresAt)))errors.push('値引・クーポン期限/条件');
    if(!https(r.image)||r.imageApproved!==true)errors.push('実商品画像・使用許諾');
    if(r.category==='loss'||r.perishable===true||r.foodExpiry!=null){
      if(!stamp(r.foodExpiry)||!stamp(r.deliveryBy)||!str(r.foodExpiryType)||!['賞味期限','消費期限'].includes(r.foodExpiryType)||!(Date.parse(r.foodExpiry)>Math.max(now,Date.parse(r.deliveryBy)))||Date.parse(r.deliveryBy)<now)errors.push('食品期限・到着見込み');
    }
    if(errors.length)return {ok:false,errors};
    const cash=r.price+r.shipping-r.discount;
    if(cash<=0)return {ok:false,errors:['支払総額不正']};
    const refOk=r.referenceSameItem===true&&r.referenceSameConditions===true&&r.referenceIncludesShipping===true&&money(r.referencePrice)&&r.referencePrice>cash&&https(r.comparisonUrl)&&str(r.referenceLabel)&&stamp(r.referenceCheckedAt)&&Date.parse(r.referenceCheckedAt)<=now&&now-Date.parse(r.referenceCheckedAt)<86400000;
    const affiliate=r.affiliateApproved===true&&https(r.affiliateUrl)&&str(r.affiliateEvidence)?r.affiliateUrl:null;
    const savings=refOk?r.referencePrice-cash:null;
    // 需要は確認済みの根拠がある時のみ加点。広告報酬・提携有無は順位に使わない。
    const demand=r.demandVerified===true&&https(r.demandSource)&&stamp(r.demandCheckedAt)&&Date.parse(r.demandCheckedAt)<=now&&now-Date.parse(r.demandCheckedAt)<86400000&&Number.isFinite(r.demandScore)&&r.demandScore>=0&&r.demandScore<=100?r.demandScore:0;
    return {ok:true,cash,affiliate,savings,percent:refOk?Math.floor(100*savings/r.referencePrice):null,demand};
  }
  const noise=/激安|安い|最安値|最安|価格比較|比較|クーポン|くーぽん|割引率|割引|セール|せーる|特売|お得|おすすめ|今日|送料無料|半額/g;
  function queryMode(query){const q=norm(query);return q.includes('くーぽん')?'coupon':q.includes('比較')?'compare':q.includes('最安')?'price':/特売|せーる|割引|半額/.test(q)?'deal':'all';}
  function queryTokens(query){return norm(query).replace(noise,' ').split(/[\s、,・／/]+/).filter(Boolean).slice(0,12)}
  function scoreQuery(r,tokens){
    if(!tokens.length)return 0;
    const title=norm(r.title),all=norm([r.title,r.size,CATEGORIES[r.category],...(Array.isArray(r.tags)?r.tags:[])].join(' '));let score=0;
    for(const token of tokens){
      let words=[token];for(const [key,values] of Object.entries(aliases)){const group=[key,...values].map(norm);if(group.includes(token))words=group;}
      const hits=words.filter(w=>all.includes(w));if(!hits.length)return -1;
      score+=title.includes(token)?8:hits.some(w=>title.includes(w))?5:2;
    }return score;
  }
  // Customer-value ranking: verified discount, observed demand, use frequency and review evidence.
  // Usage and satisfaction are never fabricated from category or advertising payout.
  function customerValue(r,ev,now){
    const fresh=(url,time)=>https(url)&&stamp(time)&&Date.parse(time)<=now&&now-Date.parse(time)<86400000;
    const usage=r.usageVerified===true&&fresh(r.usageSource,r.usageCheckedAt)&&Number.isFinite(r.usageScore)&&r.usageScore>=0&&r.usageScore<=100?r.usageScore:0;
    const satisfaction=r.reviewVerified===true&&fresh(r.reviewSource,r.reviewCheckedAt)&&Number.isFinite(r.rating)&&r.rating>=0&&r.rating<=5&&Number.isSafeInteger(r.reviews)&&r.reviews>0?(r.rating/5)*100*r.reviews/(r.reviews+50):0;
    return {usage,satisfaction,rank:Math.min(50,ev.percent??0)*.70+ev.demand*.30+usage*.20+satisfaction*.15};
  }
  function select(rows,category='all',query='',now=Date.now(),sort='recommended'){
    const tokens=queryTokens(query);const raw=norm(query);const mode=queryMode(query);if(sort==='recommended'&&mode==='price')sort='price';if(sort==='recommended'&&mode==='deal')sort='discount';const seen=new Map();
    for(const r of Array.isArray(rows)?rows:[]){
      const ev=evaluate(r,now);if(!ev.ok)continue;
      if(category!=='all'&&category!==r.category)continue;
      if(raw.includes('送料無料')&&r.shipping!==0)continue;
      if(raw.includes('半額')&&!(ev.percent>=50))continue;
      if(mode==='coupon'&&!(r.discount>0))continue;
      if(mode==='compare'&&ev.percent===null)continue;
      if(mode==='deal'&&!(ev.percent>0||r.discount>0))continue;
      const relevance=scoreQuery(r,tokens);if(relevance<0)continue;
      const item={...r,cash:ev.cash,approvedAffiliate:ev.affiliate,verifiedSavings:ev.savings,verifiedPercent:ev.percent,relevance,demand:ev.demand,...customerValue(r,ev,now)};
      const old=seen.get(r.id);if(!old||Date.parse(r.checkedAt)>Date.parse(old.checkedAt))seen.set(r.id,item);
    }
    return [...seen.values()].sort((a,b)=>{
      const relevance=b.relevance-a.relevance;
      // Relevance is an eligibility filter; for price intent total cash is the first sort key.
      if(sort==='price')return a.shippingRegion.localeCompare(b.shippingRegion,'ja')||a.cash-b.cash||relevance||a.id.localeCompare(b.id);
      if(relevance)return relevance;
      if(sort==='discount')return (b.verifiedPercent??-1)-(a.verifiedPercent??-1)||b.rank-a.rank||a.id.localeCompare(b.id);
      if(sort==='new')return Date.parse(b.checkedAt)-Date.parse(a.checkedAt)||a.id.localeCompare(b.id);
      return b.rank-a.rank||Date.parse(b.checkedAt)-Date.parse(a.checkedAt)||a.id.localeCompare(b.id);
    });
  }
  function intent(search){const p=new URLSearchParams(search);const category=p.get('category');return {query:(p.get('q')||'').slice(0,120),category:Object.hasOwn(CATEGORIES,category)?category:'all',sort:['price','discount','new'].includes(p.get('sort'))?p.get('sort'):'recommended'};}
  return Object.freeze({evaluate,select,intent,CATEGORIES,queryTokens,queryMode,scoreQuery,customerValue});
})();
if(typeof module!=='undefined')module.exports=DealCatalog;
