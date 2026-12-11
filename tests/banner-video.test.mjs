import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import ts from 'typescript';
import vm from 'node:vm';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const require=createRequire(import.meta.url);
async function moduleAt(path,imports={}){const source=await readFile(new URL('../'+path,import.meta.url),'utf8'),exports={};vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:n=>imports[n]||require(n),Response,Request,Headers,File,crypto});return exports;}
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
 const context={uploadCount:{current:0},saving:false,editing:null,draft:{title:'بنر',imageUrl:'/poster.jpg',style:{mediaType:'image'}},setNotice(){},setUploading(){},setProgress(){},prepareBannerVideo:async file=>({file,poster:null,width:960,height:540,duration:1}),compressProductImage:async file=>file,setSaving:x=>context.saving=x,setEditing(){},setDraft:fn=>context.draft=typeof fn==='function'?fn(context.draft):fn,load:async()=>{},blank:()=>({}),FormData,File,Error,fetch:async(url,options)=>{if(url==='/api/banners/video'){await uploaded;return Response.json({url:'/api/images/banners/videos/a.mp4'});}saved.push(JSON.parse(options.body));return Response.json({ok:true});}};
 vm.runInNewContext(ts.transpileModule(functions,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText,context);
 const pending=context.upload(new File(['video'],'clip.mp4',{type:'video/mp4'}));await context.save({preventDefault(){}});assert.equal(saved.length,0);
 release();await pending;await context.save({preventDefault(){}});
 assert.equal(saved.length,1);assert.equal(saved[0].style.mediaType,'video');assert.equal(saved[0].style.videoUrl,'/api/images/banners/videos/a.mp4');assert.equal(saved[0].imageUrl,'/poster.jpg');
});
