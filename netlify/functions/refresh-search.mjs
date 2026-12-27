import {getStore} from '@netlify/blobs';
import Search from '../../lib/search-feed.cjs';
export const config={schedule:'0 9,23 * * *'}; // 18:00 & 08:00 JST
export default async function(){
 if(Netlify.env.get('ENABLE_DEAL_AUTOMATION')!=='true')return new Response('Disabled');
 try{
   const feed=await Search.collect({appid:Netlify.env.get('YAHOO_SHOPPING_APP_ID'),affiliateId:Netlify.env.get('YAHOO_VC_AFFILIATE_ID'),affiliateApproved:Netlify.env.get('YAHOO_AFFILIATE_APPROVED')==='true',imagesApproved:Netlify.env.get('YAHOO_IMAGE_APPROVED')==='true'});
   if(!feed.items.length)return new Response('No usable results; previous snapshot preserved');
   await getStore('deal-search-v1').setJSON('latest',feed);
   return new Response('Stored '+feed.items.length+' items');
 }catch{console.error('Search refresh failed; last valid snapshot retained');return new Response('Refresh failed',{status:503})}
}
