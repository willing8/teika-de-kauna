# DESIGN-001 / AFF-DYNAMIC-001 | 2026-12-28
Base: Muse work/netlify-source index blob 89e55fcb449af8846639fce80815a5c9b2964ee8, wake-ari blob 69babc35573a77fda9399958255277d50ee5acd6. Preserve layout, replace fixed product prices/links with common catalog and integrated-ui. No approved products yet; separate private observed snapshot integrated-review-data.json. Preview imagery is only for review; existing hero.jpg fallback while hero-moca.jpg is missing. Preserve old code/history and production branch.

## Auto search
Netlify scheduled function at 08:00 and 18:00 JST uses official Yahoo Shopping v3, six fixed daily-demand queries with <=15 hits each, checks stock/new/tax status and sale times, deduplicates ID, ranks source search position (dominant), review count (weak), stated free shipping (weak). No affiliate payout ranking. Cached in a single blob snapshot; failure/empty preserves previous snapshot, display expires at 24h or sale end. The client filters cached search results with the same query/category, distinct from verified featured products. No arbitrary public API query to prevent cost abuse. No point amounts in cash price. Search-results pricing is item price only, not verified total price. Search API uses official API-returned links; approved tracking IDs only, otherwise ordinary URLs. No new campaign links fabricated. API images only with verified rights.

Required Netlify env (Functions scope, secrets in dashboard): ENABLE_DEAL_AUTOMATION=true only after budget and API usage approval/verification, YAHOO_SHOPPING_APP_ID. Optional YAHOO_VC_AFFILIATE_ID and YAHOO_AFFILIATE_APPROVED=true after approved medium and return link format verified, YAHOO_IMAGE_APPROVED=true after usage rights confirmed. Missing credentials or disabled flag = no new data, safe fallback. Rakuten external search retained; Rakuten API not connected. No actual credentials or API results were obtained in this turn; no new charges or production deployment. Scheduled function runs only on production deploy. Netlify compute and bandwidth consume credits. No periodic redeploy required.
Official Yahoo API: https://developer.yahoo.co.jp/webapi/shopping/v3/itemsearch.html
Netlify credits: https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/

## Card comparison
Three annual-fee-free cards, 12/28 official confirmation; no unverified point-site amounts or artificial totals. Official ordinary links for newly added cards (affiliate link not issued).
- Rakuten: https://www.rakuten-card.co.jp/
- SMBC NL: https://www.smbc-card.com/camp/00101/pop/smarttouch.jsp
- PayPay: https://www.paypay-card.co.jp/event/ and https://www.paypay-card.co.jp/service/card/fee/
Card numeric claims hidden after 2027-01-04 until rechecked. Existing Rakuten coupon, Yahoo coupon and Hapitas/Moppy referral links retained; expired coupon removed. Existing unverified Matsuya link retained in private integration review data, not active until accepted.

## Build / QA
`npm run build` whitelists public content; inspection data, private candidates, tests, code under netlify/functions excluded from static assets. `node --test tests/*.test.cjs`; `node tools/build-preview.cjs` needs preview-sized cat assets or resize originals locally. Preview only. Production release requires accepted actual feed, live API/affiliate/asset permissions, mobile browser verification, cost allowance, noindex removal, and a single deployment. The user granted conditional release authorization in chat on 12/28, not approval to publish an unready feed.
