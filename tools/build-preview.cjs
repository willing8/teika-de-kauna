const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),r=f=>fs.readFileSync(path.join(root,f),'utf8'),b=f=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(root,f)).toString('base64');
const safe=o=>JSON.stringify(o).replace(/</g,'\\u003c');
let html=r('index.html').replace('<script src="catalog.js"></script>',()=>'<script>'+r('catalog.js')+'</script>').replace('<script src="integrated-ui.js"></script>',()=>'<script>const INTEGRATED_PREVIEW='+safe({preview:true,items:JSON.parse(r('integrated-review-data.json')).items})+';</script><script>'+r('integrated-ui.js')+'</script>');
html=html.replace('src="hero.jpg"','src="'+b('hero-preview.jpg')+'"').replace('src="kitten.jpg"','src="'+b('kitten-preview.jpg')+'"');
fs.writeFileSync(path.join(root,'integrated-preview.html'),html);
