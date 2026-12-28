const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'public-build');
fs.mkdirSync(out,{recursive:true});
for(const name of ['index.html','wake-ari.html','price-route.html','catalog.js','integrated-ui.js','deals-data.json','hero.jpg','kitten.jpg','hero-moca.jpg','favicon.ico','favicon.png','robots.txt','sitemap.xml','_redirects','_headers']){
 const src=path.join(root,name);if(fs.existsSync(src))fs.copyFileSync(src,path.join(out,name));
}
require('./build-intent-pages.cjs').build(out);
