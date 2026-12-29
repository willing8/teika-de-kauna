import {getStore,getDeployStore} from '@netlify/blobs';
import Service from '../../lib/search-service.cjs';
export const config={path:'/api/deal-search',method:'GET'};
export default (req,context)=>Service.read(context,{
 enabled:Netlify.env.get('ENABLE_DEAL_AUTOMATION')==='true',
 stores:{production:()=>getStore('deal-search-v1'),preview:()=>getDeployStore('deal-search-v1')}
});
