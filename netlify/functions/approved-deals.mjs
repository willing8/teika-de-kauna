import {getStore,getDeployStore} from '@netlify/blobs';
import Approved from '../../lib/approved-service.cjs';
export const config={path:'/api/approved-deals',method:['GET','POST']};
export default (req,context)=>Approved.handle(req,context,{
 enabled:Netlify.env.get('ENABLE_APPROVED_DEALS')==='true',
 secret:Netlify.env.get('APPROVED_DEALS_WRITE_TOKEN'),
 stores:{production:()=>getStore('approved-deals-v1'),preview:()=>getDeployStore('approved-deals-v1')}
});
