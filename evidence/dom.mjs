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
import { Window } from "./work/packages/frontend/node_modules/happy-dom/lib/index.js";
const window=new Window({url:'https://slop.cash/projects/charter',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true,disableComputedStyleRendering:true,disableJavaScriptEvaluation:true,disableErrorCapturing:true}});
const document=window.document;
const html=fs.readFileSync(path.join(directory,'index.html'),'utf8');
document.body.innerHTML='<div id="root"></div>';
for(const k of ['window','document','location','history','screen','localStorage','sessionStorage','navigator','HTMLElement','Element','Node','Event','CustomEvent','MutationObserver','ResizeObserver','DOMParser','XMLSerializer','HTMLAnchorElement','HTMLInputElement','HTMLTextAreaElement','HTMLFormElement','HTMLSelectElement','HTMLButtonElement','Image','HTMLImageElement','getComputedStyle','IntersectionObserver','CSS','EventTarget','HTMLDivElement','HTMLDialogElement','SVGElement','self','requestAnimationFrame','cancelAnimationFrame','matchMedia','addEventListener','removeEventListener','dispatchEvent','scrollTo','scrollBy','HTMLScriptElement'])if(window[k])Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:typeof window[k]==='function'&&k[0]===k[0].toLowerCase()?window[k].bind(window):window[k]});
globalThis.fetch=window.fetch=async (request,opts)=>{
 const url=new URL(request.url??request,window.location.href); const p=url.pathname;
 const found=data.has(p);
 console.log('fetch',found?200:404,p);
 return new Response(found?data.get(p):'{"error":"not found"}',{status:found?200:404,headers:{'Content-Type':'application/json'}})
};
document.createElement('link').relList.constructor.prototype.supports=()=>true;
const entry=html.match(/script type="module" crossorigin src="(.*?)"/)[1];
const file=path.join(directory,entry);
await import(file);
await new Promise(resolve=>setTimeout(resolve,2600));
console.log(document.body.innerText.slice(0,1350));
const region=document.querySelector('section[aria-label="Contributors this month"]');
const rows=Array.from(region?.querySelectorAll('tr')??[],r=>Array.from(r.querySelectorAll('td,th'),c=>c.textContent));
console.log('ROWS',JSON.stringify(rows));
process.exit(rows[0]?.includes("Merged PRs")&&(label==='before'?rows.length===1:rows.length===3)?0:1)
