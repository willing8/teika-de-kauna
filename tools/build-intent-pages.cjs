const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),BASE='https://teika-de-kauna.netlify.app';
const pages=[
 ['tissue','ティッシュ 最安値','daily','ティッシュ最安値・単価比較','箱数ではなく総組数で比較。送料を含めた1組あたりの金額で、買い置き量を決めてください。'],
 ['laundry','洗濯洗剤 特売','daily','洗濯洗剤の特売・まとめ買い','同じ銘柄・容量・濃縮倍率の詰替え品を比較。使う量が違う場合は、1回分あたりの費用まで確認します。'],
 ['rice','米 比較','food','米の価格比較・5kg・10kg','銘柄・産年・精米方法と総重量を確認し、送料込みの1kg単価を比べます。違う銘柄を割引率で比較しません。'],
 ['catlitter','猫砂 クーポン','pet','猫砂のクーポン・特売情報','素材・容量・同一商品コードを確認。割引適用条件と送料を確認し、使い慣れた猫砂をお得に購入できるか比べます。'],
 ['drinks','飲料','drink','飲料・水・お茶のまとめ買い特売','1本あたりではなく、容量が違う場合は100mlあたりも比較。送料や保管場所を確認して選びます。'],
 ['food-loss','訳あり','loss','訳あり食品・賞味期限間近の特売','賞味期限と消費期限は異なります。お届け見込み、保管条件、期限内に使う量を確認。販売終了品や確認できない価格は目玉にしません。'],
 ['lowest','最安値','all','日用品・食品の最安値候補','配送先ごとに確認済みの商品を送料込み支払総額の安い順に表示します。全店舗の最安値の保証ではありません。容量・購入条件が異なる商品は単純比較しません。'],
 ['coupon','クーポン','all','食品・日用品のクーポン情報','クーポン適用後の税込支払総額、対象者、最低購入金額、有効期限を確認します。ポイント還元とは別に表示。'],
 ['compare','比較','all','食品・日用品の価格比較','同じ商品・同じ購入条件・送料込みで裏付けられた比較だけを表示します。参考価格と通常販売価格は区別します。'],
 ['sale','特売','all','今日の特売品・値下げ情報','確認できた実額の値引きと割引率を見比べられます。価格・在庫は変わるため、商品確認時刻と店頭条件もチェックしてください。']
];
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const home=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const styles=[...home.matchAll(/<style[^>]*>[\s\S]*?<\/style>/gi)].map(m=>m[0]).join('\n');
const start=home.indexOf('<section id="product-finder"'),end=home.indexOf('<section id="wake-ari"');
if(start<0||end<=start)throw new Error('product shelf template missing');
const shelf=home.slice(start,end);
const coupons=home.slice(home.indexOf('<section id="coupons">'),home.indexOf('<section id="cards"'));
if(!coupons.includes('hb.afl.rakuten.co.jp')||!coupons.includes('yahoo.jp/'))throw new Error('Existing PR paths missing');
const hrefFor=(id)=>'/deals/'+id+'.html';
const nav=pages.map(([id,,,,])=>'<a href="'+hrefFor(id)+'">'+esc(pages.find(p=>p[0]===id)[3])+'</a>').join(' ');
const attribution='<!-- Begin Yahoo! JAPAN Web Services Attribution Snippet -->\n<span style="margin:15px 15px 15px 15px"><a href="https://developer.yahoo.co.jp/sitemap/">Webサービス by Yahoo! JAPAN</a></span>\n<!-- End Yahoo! JAPAN Web Services Attribution Snippet -->';
function page(row){
 const [id,q,category,title,description]=row,canonical=BASE+hrefFor(id);
 const html=shelf.replace('特売を探す',esc(title)).replace('id="yahoo-search" href="https://shopping.yahoo.co.jp/"','id="yahoo-search" href="https://shopping.yahoo.co.jp/search?p='+encodeURIComponent(q)+'"').replace('id="rakuten-search" href="https://search.rakuten.co.jp/"','id="rakuten-search" href="https://search.rakuten.co.jp/search/mall/'+encodeURIComponent(q)+'/"');
 return '<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+'｜定価で買うな</title><meta name="description" content="'+esc(description)+'"><meta name="robots" content="noindex,follow"><link rel="canonical" href="'+canonical+'"><meta property="og:title" content="'+esc(title)+'｜定価で買うな"><meta property="og:url" content="'+canonical+'">'+styles+'<style>.intent-hero{padding:10px 0}.intent-hero h1{font-size:clamp(24px,5vw,36px);margin:8px 0}.intent-guide{padding:12px 0}.intent-nav{margin-bottom:12px}.hidden-shelves[hidden]{display:none!important}</style></head><body data-page="home" data-intent-query="'+esc(q)+'" data-intent-category="'+esc(category)+'"><header class="lead-header"><div class="lead-inner"><a class="site" href="/">定価で<span>買うな。</span></a><nav><a href="/#coupons">クーポン</a><a href="/deals/sale.html">今日の特売</a></nav></div></header><p class="pr">※PR：アフィリエイトリンクを含む場合は各リンクに明記します。</p><div class="wrap"><section class="intent-hero"><h1>'+esc(title)+'</h1><p>税込・送料込みの金額を、確認済みの範囲で比較。</p></section><p id="preview-banner" hidden>非公開確認版</p><div class="hidden-shelves" hidden><div id="medama-product"></div><p id="medama-empty"></p><div id="related-products"></div><p id="related-empty"></p></div>'+html+coupons+'<section class="intent-guide"><h2>購入前のチェック</h2><p>'+esc(description)+'</p><p>確認できる商品がない時は、上の公式販売店検索へ。広告報酬の有無で表示順位は変えません。</p></section><nav class="intent-nav" aria-label="他の特売情報">'+nav+'</nav><p><a href="/#coupons">既存のクーポン・ポイントの確認</a> ｜ <a href="/">トップへ戻る</a></p>'+attribution+'<footer>最新条件は各公式販売ページでご確認ください。</footer></div><script src="/catalog.js"></script><script src="/integrated-ui.js"></script></body></html>';
}
function build(out){
 const sub=path.join(out,'deals');fs.mkdirSync(sub,{recursive:true});for(const row of pages)fs.writeFileSync(path.join(sub,row[0]+'.html'),page(row));
}
if(require.main===module)build(process.argv[2]||path.join(ROOT,'public-build'));
module.exports={pages,page,build};
