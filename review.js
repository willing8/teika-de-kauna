/* Private evidence review. Never use this feed for customer-facing sale cards. */
const CandidateReview=(()=>{
  const valid=r=>r&&r.id&&Object.hasOwn(DealCatalog.CATEGORIES,r.category)&&Number.isSafeInteger(r.price)&&r.price>0;
  function select(items,category,query,sort){
    const tokens=DealCatalog.queryTokens(query);
    const raw=String(query).normalize('NFKC');
    return items.filter(valid).filter(r=>category==='all'||r.category===category)
      .filter(r=>!raw.includes('送料無料')||r.shippingVerified===true&&r.shipping===0)
      .filter(r=>!raw.includes('半額')||r.referencePrice&&r.price<=r.referencePrice/2)
      .map(r=>({...r,relevance:DealCatalog.scoreQuery(r,tokens)})).filter(r=>r.relevance>=0)
      .sort((a,b)=>b.relevance-a.relevance||(sort==='price'?a.price-b.price:sort==='reviews'?b.reviews-a.reviews:a.id.localeCompare(b.id)));
  }
  return {select};
})();
if(typeof module!=='undefined')module.exports=CandidateReview;
