import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import ts from 'typescript';
import vm from 'node:vm';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const require=createRequire(import.meta.url);
async function moduleAt(path,imports={},globals={}){const source=await readFile(new URL('../'+path,import.meta.url),'utf8'),exports={};vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:n=>imports[n]||require(n),Response,Request,Headers,File,crypto,URL,...globals});return exports;}
const {mediaRange}=await moduleAt('lib/media-range.ts');
test('video byte ranges support Safari probes, open ends, suffixes, and reject invalid ranges',()=>{
 assert.deepEqual({...mediaRange('bytes=0-1',100)},{offset:0,length:2});
 assert.deepEqual({...mediaRange('bytes=90-',100)},{offset:90,length:10});
 assert.deepEqual({...mediaRange('bytes=-8',100)},{offset:92,length:8});
 assert.deepEqual({...mediaRange('bytes=90-999',100)},{offset:90,length:10});
 for(const r of ['bytes=100-','bytes=10-1','bytes=-0','bytes=-','bytes=0-1,5-9'])assert.equal(mediaRange(r,100),null);
});
test('media route streams partial bytes and keeps ordinary image requests as a single R2 read',async()=>{
 const bytes=new Uint8Array([1,2,3,4,5]);let heads=0,gets=0;
 const meta={size:5,httpEtag:'"v1"',httpMetadata:{contentType:'video/mp4'}};
 const env={BUCKET:{head:async()=>{heads++;return meta;},get:async(key,options)=>{gets++;const p=options?.range;return {...meta,body:p?bytes.slice(p.offset,p.offset+p.length):bytes};}}};
 const api=await moduleAt('app/api/images/[...key]/route.ts',{'cloudflare:workers':{env},'@/lib/media-range':{mediaRange}}),params={params:Promise.resolve({key:['banners','video.mp4']})};
 const r=await api.GET(new Request('https://test/api/images/banners/video.mp4',{headers:{Range:'bytes=0-1'}}),params);
 assert.equal(r.status,206);assert.equal(r.headers.get('content-range'),'bytes 0-1/5');assert.equal(r.headers.get('content-length'),'2');assert.deepEqual([...new Uint8Array(await r.arrayBuffer())],[1,2]);
 const invalid=await api.GET(new Request('https://test/x',{headers:{Range:'bytes=8-'}}),params);assert.equal(invalid.status,416);
 const before=heads;const full=await api.GET(new Request('https://test/x'),params);assert.equal(full.status,200);assert.equal(heads,before);assert.equal((await full.arrayBuffer()).byteLength,5);
 const head=await api.HEAD(new Request('https://test/x',{method:'HEAD'}),params);assert.equal(head.headers.get('content-length'),'5');assert.equal(await head.text(),'');
});
test('only authenticated supported videos reach storage',async()=>{
 let authenticated=false,uploads=[];
 const api=await moduleAt('app/api/banners/video/route.ts',{'cloudflare:workers':{env:{BUCKET:{put:async(...args)=>uploads.push(args)}}},'@/lib/auth':{requireAdmin:async()=>authenticated}});
 const request=file=>({formData:async()=>new Map([['file',file]])});
 const file=new File(['small-video'],'clip.mp4',{type:'video/mp4'});
 assert.equal((await api.POST(request(file))).status,401);authenticated=true;
 assert.equal((await api.POST(request(new File(['x'],'bad.html',{type:'text/html'})))).status,400);
 const r=await api.POST(request(file));assert.equal(r.status,200);const body=await r.json();assert.match(body.url,/^\/api\/images\/banners\/videos\/.+\.mp4$/);assert.equal(uploads.length,1);assert.equal(uploads[0][2].httpMetadata.contentType,'video/mp4');
});
test('banner video renders autoplay muted inline loop without playback controls, while image banners stay images',async()=>{
 const {BannerMedia}=await moduleAt('components/banner-media.tsx');
 const html=renderToStaticMarkup(React.createElement(BannerMedia,{mediaType:'video',videoUrl:'/clip.mp4',imageUrl:'/poster.jpg',alt:'بنر'}));
 assert.match(html,/<video/);for(const attribute of ['autoPlay','muted','loop','playsInline'])assert.match(html.toLowerCase(),new RegExp(attribute.toLowerCase()));
 assert.doesNotMatch(html,/\scontrols(?:=|\s|>)/i);assert.match(html,/disablePictureInPicture/i);assert.match(html,/poster="\/poster.jpg"/);
 const image=renderToStaticMarkup(React.createElement(BannerMedia,{mediaType:'image',imageUrl:'/old.jpg',videoUrl:'/clip.mp4',alt:'قديم'}));assert.match(image,/<img/);assert.doesNotMatch(image,/<video/);
});
test('saving waits for a pending video upload and preserves its URL and poster',async()=>{
 const source=await readFile(new URL('../app/admin/banners/page.tsx',import.meta.url),'utf8');
 const start=source.indexOf(' async function upload('),end=source.indexOf(' function edit(',start),functions=source.slice(start,end);
 let release;const uploaded=new Promise(r=>release=r),saved=[];
 const context={uploadedMedia:{current:null},uploadCount:{current:0},saving:false,editing:null,draft:{title:'بنر',imageUrl:'/poster.jpg',style:{mediaType:'image'}},setNotice(){},setUploading(){},setProgress(){},uploadBannerVideo:async()=>{await uploaded;return {url:'/api/images/banners/videos/a.mp4'};},prepareBannerVideo:async file=>({file,poster:null,width:960,height:540,duration:1}),compressProductImage:async file=>file,setSaving:x=>context.saving=x,setEditing(){},setDraft:fn=>context.draft=typeof fn==='function'?fn(context.draft):fn,load:async()=>{},blank:()=>({}),FormData,File,Error,fetch:async(url,options)=>{if(url==='/api/banners/video'){await uploaded;return Response.json({url:'/api/images/banners/videos/a.mp4'});}saved.push(JSON.parse(options.body));return Response.json({ok:true});}};
 vm.runInNewContext(ts.transpileModule(functions,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText,context);
 const pending=context.upload(new File(['video'],'clip.mp4',{type:'video/mp4'}));await context.save({preventDefault(){}});assert.equal(saved.length,0);
 release();await pending;await context.save({preventDefault(){}});
 assert.equal(saved.length,1);assert.equal(saved[0].style.mediaType,'video');assert.equal(saved[0].style.videoUrl,'/api/images/banners/videos/a.mp4');assert.equal(saved[0].imageUrl,'/poster.jpg');
});

test('iPhone photo-library MP4 and MOV upload without canvas recording or worker conversion',async()=>{
 const api=await moduleAt('lib/prepare-banner-video.ts',{}, {navigator:{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X)',maxTouchPoints:5}});
 for(const file of [new File(['iphone-movie'],'IMG_1.MOV',{type:'video/quicktime'}),new File(['iphone-movie'],'IMG_2.mp4',{type:''})]){
  const progress=[];const prepared=await api.prepareBannerVideo(file,'original',n=>progress.push(n));
  assert.equal(prepared.originalUpload,true);assert.equal(await prepared.file.text(),'iphone-movie');assert.equal(prepared.file.size,file.size);assert.equal(progress.at(-1),100);assert.ok(['video/mp4','video/quicktime'].includes(prepared.file.type));
 }
 assert.equal(api.directBannerVideo(new File(['bad'],'file.html',{type:'text/html'})),null);
 assert.equal(api.directBannerVideo(new File([],'empty.mp4',{type:'video/mp4'})),null);
});
test('non-JSON upload failures show an Arabic status instead of Safari JSON pattern errors',async()=>{
 const {uploadBannerVideo}=await moduleAt('lib/upload-banner-video.ts',{}, {fetch:async()=>new Response('Too large',{status:413})});
 await assert.rejects(uploadBannerVideo(new File(['video'],'clip.mp4',{type:'video/mp4'}),()=>{}),/413/);
});
test('standby banner videos preload without autoplay, while the active video starts automatically',async()=>{
 const {BannerMedia}=await moduleAt('components/banner-media.tsx');
 const standby=renderToStaticMarkup(React.createElement(BannerMedia,{mediaType:'video',videoUrl:'/next.mp4',active:false,preload:'auto',alt:'التالي'}));
 assert.match(standby,/preload="auto"/);assert.doesNotMatch(standby,/\sautoPlay(?:=|\s|>)/i);assert.doesNotMatch(standby,/\scontrols(?:=|\s|>)/i);
 const active=renderToStaticMarkup(React.createElement(BannerMedia,{mediaType:'video',videoUrl:'/current.mp4',active:true,alt:'الحالي'}));
 assert.match(active,/autoPlay/i);assert.match(active,/preload="auto"/);
});

test('small Android and laptop videos preserve the original file bytes without re-encoding',async()=>{
 const api=await moduleAt('lib/prepare-banner-video.ts',{}, {navigator:{userAgent:'Android',maxTouchPoints:1}});
 const file=new File([new Uint8Array(2*1024*1024)],'clear.mp4',{type:'video/mp4'}),result=await api.prepareBannerVideo(file,'original',()=>{});
 assert.equal(result.originalUpload,true);assert.equal(result.file,file);assert.equal(result.file.size,file.size);
});
test('raw iPhone upload accepts missing MIME and returns the stored URL',async()=>{
 const writes=[];const api=await moduleAt('app/api/banners/video/route.ts',{'cloudflare:workers':{env:{BUCKET:{put:async(...args)=>writes.push(args)}}},'@/lib/auth':{requireAdmin:async()=>true}});
 const response=await api.POST(new Request('https://test/api/banners/video',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Video-Name':encodeURIComponent('فيديو.MOV')},body:new Uint8Array([1,2,3,4])}));
 assert.equal(response.status,200);assert.match((await response.json()).url,/\.mov$/);assert.deepEqual([...new Uint8Array(writes[0][1])],[1,2,3,4]);assert.equal(writes[0][2].httpMetadata.contentType,'video/quicktime');
});
test('large videos upload in ordered parts and retry a failed part without corrupting bytes',async()=>{
 const chunks=new Map(),completed=[];let attempts=0;
 const bucket={createMultipartUpload:async()=>({uploadId:'session'}),resumeMultipartUpload:()=>({uploadPart:async(n,bytes)=>{chunks.set(n,new Uint8Array(bytes));return {etag:'part-'+n};},complete:async parts=>completed.push(parts),abort:async()=>{throw Error('should not abort');}})};
 const api=await moduleAt('app/api/banners/video/route.ts',{'cloudflare:workers':{env:{BUCKET:bucket}},'@/lib/auth':{requireAdmin:async()=>true}});
 const fetch=async(url,options)=>{if(url.includes('action=part')&&++attempts===1)return Response.json({error:'retry'},{status:503});return api.POST(new Request('https://test'+url,options));};
 const {uploadBannerVideo}=await moduleAt('lib/upload-banner-video.ts',{}, {fetch});
 const bytes=new Uint8Array(17*1024*1024);bytes[0]=42;bytes[8*1024*1024]=53;bytes[bytes.length-1]=99;const progress=[];
 const result=await uploadBannerVideo(new File([bytes],'large.mp4',{type:'video/mp4'}),n=>progress.push(n));
 assert.match(result.url,/^\/api\/images\/banners\/videos\/.+\.mp4$/);assert.equal(chunks.size,3);assert.equal(chunks.get(1)[0],42);assert.equal(chunks.get(2)[0],53);assert.equal(chunks.get(3).at(-1),99);assert.deepEqual(completed[0].map(p=>p.partNumber),[1,2,3]);assert.equal(progress.at(-1),100);assert.equal(attempts,4);
});
test('banner create and edit reject an empty file and echo the saved video URL',async()=>{
 const {bannerMediaPayload}=await moduleAt('lib/banner-media-payload.ts');let row;
 const getDb=()=>({insert:()=>({values:value=>({returning:async()=>{row={...value,id:77};return[row];}})}),update:()=>({set:value=>({where:()=>({returning:async()=>{row={...value,id:77};return[row];}})})})});
 const imports={'@/lib/banner-media-payload':{bannerMediaPayload},'@/db':{getDb},'@/db/schema':{banners:{id:'id'}},'drizzle-orm':{asc:x=>x,eq:()=>true},'@/lib/auth':{requireAdmin:async()=>true}};
 const create=await moduleAt('app/api/banners/route.ts',imports),edit=await moduleAt('app/api/banners/[id]/route.ts',imports),request=x=>({json:async()=>x});
 assert.equal((await create.POST(request({title:'empty',style:{mediaType:'image'}}))).status,400);
 const value={title:'video',imageUrl:null,style:{mediaType:'image',videoUrl:'/api/images/banners/videos/good.mp4'}};
 const saved=await create.POST(request(value));assert.equal(saved.status,201);assert.equal((await saved.json()).banner.style.mediaType,'video');
 const patched=await edit.PATCH(request(value),{params:Promise.resolve({id:'77'})});assert.equal((await patched.json()).banner.style.videoUrl,value.style.videoUrl);
});
test('uploaded video survives draft fields that have not rendered yet',async()=>{
 const source=await readFile(new URL('../app/admin/banners/page.tsx',import.meta.url),'utf8'),start=source.indexOf(' async function upload('),end=source.indexOf(' function edit(',start);const saved=[];
 const context={uploadedMedia:{current:null},uploadCount:{current:0},saving:false,editing:null,draft:{title:'',imageUrl:'',style:{mediaType:'image',videoUrl:''}},setNotice(){},setUploading(){},setProgress(){},setDraft(){},setSaving(){},setEditing(){},load:async()=>{},blank:()=>({}),prepareBannerVideo:async file=>({file,poster:null,originalUpload:true}),uploadBannerVideo:async()=>({url:'/api/images/banners/videos/retained.mp4'}),FormData,File,Error,fetch:async(url,options)=>{const payload=JSON.parse(options.body);saved.push(payload);return Response.json({banner:payload});}};
 vm.runInNewContext(ts.transpileModule(source.slice(start,end),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText,context);
 await context.upload(new File(['clip'],'iPhone.mp4',{type:'video/mp4'}),true);await context.save({preventDefault(){}});
 assert.equal(saved.length,1);assert.equal(saved[0].style.mediaType,'video');assert.equal(saved[0].style.videoUrl,'/api/images/banners/videos/retained.mp4');assert.ok(saved[0].title);
});
