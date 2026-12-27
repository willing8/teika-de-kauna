const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const data=JSON.parse(read('review-data.json'));
const safeJSON=JSON.stringify(data).replace(/</g,'\\u003c');
const page=read('review-template.html').replace('/*CATALOG*/',()=>read('catalog.js')).replace('/*REVIEW*/',()=>read('review.js')).replace('/*DATA*/',()=>safeJSON);
fs.writeFileSync(path.join(root,'review.html'),page);
