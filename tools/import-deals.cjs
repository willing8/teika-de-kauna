#!/usr/bin/env node
/* Input: complete array or {"items":[...]} of reviewed primary-source records. No scraping or publishing. */
const fs=require('node:fs'),path=require('node:path'),Catalog=require('../catalog.js');
const arguments_=process.argv.slice(2);
const input=arguments_[0],output=arguments_.find(a=>a.startsWith('--output='))?.slice(9)||path.join(__dirname,'../deals-data.json');
if(!input||input.startsWith('--')){console.error('Usage: node tools/import-deals.cjs reviewed.json [--output=path] [--dry-run] [--allow-partial] [--allow-empty]');process.exit(2);}
const {review}=require('../lib/approved-feed.cjs');
const now=Date.now();
try{
 const raw=JSON.parse(fs.readFileSync(input,'utf8')),rows=Array.isArray(raw)?raw:raw.items;
 if(!Array.isArray(rows)||rows.length>5000)throw Error('Expected array/items (max 5000)');
 const {approved,rejected}=review(rows,now);
 const result={version:1,generatedAt:new Date(now).toISOString(),items:approved};
 console.log(JSON.stringify({read:rows.length,approved:approved.length,rejected:rejected.length,details:rejected,dryRun:arguments_.includes('--dry-run')},null,2));
 // A complete empty verified feed is meaningful, but do not erase an existing feed from an accidental empty input.
 if(!arguments_.includes('--dry-run')){
   if(approved.length===0&&!arguments_.includes('--allow-empty'))throw Error('No approved items: existing feed preserved; use --allow-empty only for intentional removal');
   if(rejected.length>0&&!arguments_.includes('--allow-partial'))throw Error('Rejected items: existing feed preserved; resolve errors or explicitly use --allow-partial');
   const temp=output+'.tmp';fs.writeFileSync(temp,JSON.stringify(result,null,2)+'\n');fs.renameSync(temp,output);
 }
}catch(e){console.error(e.message);process.exitCode=1;}
