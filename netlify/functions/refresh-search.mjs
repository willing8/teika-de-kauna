import {getStore,getDeployStore} from '@netlify/blobs';
import Search from '../../lib/search-feed.cjs';
import Service from '../../lib/search-service.cjs';
export const config={schedule:'0 9,23 * * *'}; // 18:00 & 08:00 JST
export default async (req,context)=>Service.refresh(context,{
 enabled:Netlify.env.get('ENABLE_DEAL_AUTOMATION')==='true',
 stores:{production:()=>getStore('deal-search-v1'),preview:()=>getDeployStore('deal-search-v1')},
 collect:()=>Search.collect({appid:Netlify.env.get('YAHOO_SHOPPING_APP_ID'),affiliateId:Netlify.env.get('YAHOO_VC_AFFILIATE_ID'),affiliateApproved:Netlify.env.get('YAHOO_AFFILIATE_APPROVED')==='true',imagesApproved:Netlify.env.get('YAHOO_IMAGE_APPROVED')==='true'})
});
