import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import {chromium} from "./work/packages/frontend/node_modules/playwright/index.mjs";
import {keyText,revisionText,revisionBodyText} from "./work/apps/points/src/kernels/records/canonical.ts";
import {manifestOf} from './manifest.ts';
const label=process.argv[2], directory=path.resolve(label), hash=s=>crypto.createHash("sha256").update(s).digest("hex");
const project=manifestOf({id:"charter",tier:"community",repositoryId:1401,description:"Charter",reward:{}});
const data=new Map();
const put=(p,v)=>data.set(p,typeof v==='string'?v:JSON.stringify(v));
put('/api/v1/projects',{schemaVersion:'1',projects:[project]});
const generatedAt="2026-12-22T10:00:00.000Z";
const shards=Array.from({length:16},()=>[]);
for (const [sequence,n] of [2,3,5].entries()){
 const file=fs.readFileSync("work/evaluations/charter/award-tangled-"+n+".json","utf8"),m=JSON.parse(file);
 const sourceId=m.source.id,category=m.kind,projectId=m.projectId;
 if('external-'+hash(m.source.url)!==sourceId)throw Error('unexpected source');
 const key=hash(keyText({actorId:m.actor.id,category,projectId,sourceId}));
 const award={key,actor:{id:m.actor.id,login:m.actor.login},projectId,category,amount:m.points*30,occurredAt:m.occurredAt,sourceId,sourceUrl:m.source.url,provisional:false,workUnitId:sourceId};
 const body={previous:null,recordedAt:generatedAt,sourceRule:'slop-score-v2',sourceDigest:hash(file),award};
 const revision=JSON.parse(revisionText({...body,id:hash(revisionBodyText(body))}));
 shards[parseInt(key[0],16)].push({sequence,revision});
}
const index={schemaVersion:"1",ruleVersion:"slop-points-v1",generatedAt,coverage:[],revisionCount:3,shards:shards.map((rows,i)=>{const path='/data/points/'+i.toString(16)+'.json',text=JSON.stringify(rows)+'\n';put(path,text);return {path,sha256:hash(text),count:rows.length}})};
put('/data/points.json',index);
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
try {
const context=await browser.newContext({viewport:{width:1240,height:840},recordVideo:process.env.RECORD?{dir:'./captures/'+label,size:{width:1240,height:840}}:undefined});
const page=await context.newPage();
page.on('console',m=>{if(m.type()==='error')console.log('browser',m.text().slice(0,150))});
page.on('pageerror',e=>console.log(e.message));
await page.clock.setFixedTime(new Date('2026-12-22T11:00:00Z'));
await page.route('**/*',async route=>{
 const url=new URL(route.request().url()),p=url.pathname;
 if(url.origin!=='https://slop.cash')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><circle fill="#a7afb5" cx="14" cy="14" r="14"/></svg>'});
 if(data.has(p))return route.fulfill({contentType:'application/json',body:data.get(p)});
 const f=path.join(directory,p==='/projects/charter'?'/index.html':p);
 if(f.startsWith(directory+'/')&&fs.existsSync(f)&&fs.statSync(f).isFile())return route.fulfill({path:f});
 console.log('no fixture',p);return route.fulfill({status:404,json:{error:'not found'}});
});
await page.goto('https://slop.cash/projects/charter',{waitUntil:'load'});
const region=page.getByRole('region',{name:'Contributors this month'});
await region.waitFor({timeout:10000}).catch(()=>{});
await page.waitForTimeout(1500);
console.log((await page.locator('body').innerText()).slice(0,1600));
if(await region.count()){await region.evaluate(el=>el.scrollIntoView({block:'center'}));await page.waitForTimeout(900);}
await page.screenshot({path:label+'.png'});
const rows=await region.getByRole('row').allInnerTexts();
console.log('ROWS',rows);
await page.waitForTimeout(1200);
await context.close();
if(!rows[0]?.includes('Merged PRs')||(label==='after'? !(rows.length===3&&/Rebornevo\s+2/.test(rows[1])&&/safwaankira\s+1/.test(rows[2])):rows.length!==1))throw Error('wrong rows');
}finally{await browser.close()}
