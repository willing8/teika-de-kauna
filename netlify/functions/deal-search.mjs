import {getStore} from '@netlify/blobs';
import Search from '../../lib/search-feed.cjs';
export const config={path:'/api/deal-search',method:'GET'};
export default async function(){
 const headers={'Cache-Control':'public, max-age=300','Netlify-CDN-Cache-Control':'public, s-maxage=300'};
 if(Netlify.env.get('ENABLE_DEAL_AUTOMATION')!=='true')return Response.json({version:1,items:[],state:'disabled'},{headers});
 try{const data=await getStore('deal-search-v1').get('latest',{type:'json'});return Response.json({version:1,items:Search.live(data),generatedAt:data?.generatedAt??null,state:data?'ready':'waiting'},{headers})}
 catch{return Response.json({version:1,items:[],state:'error'},{status:503,headers})}
}
