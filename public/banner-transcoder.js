/* Loaded on demand by the admin only. No codec assets enter the customer bundle. */
self.onmessage=async({data:{file,aspect}})=>{
 try{
  self.postMessage({progress:1});
  const base='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd';
  importScripts(base+'/ffmpeg-core.js');
  const core=await self.createFFmpegCore({mainScriptUrlOrBlob:base+'/ffmpeg-core.js#'+btoa(JSON.stringify({wasmURL:base+'/ffmpeg-core.wasm'}))});
  core.setLogger(()=>{});
  core.setProgress(({progress})=>self.postMessage({progress:Math.max(3,Math.min(98,Math.round(progress*100)))}));
  const extension=(file.name.split('.').pop()||'video').replace(/[^a-z0-9]/gi,'');
  const input='input.'+extension;
  core.FS.writeFile(input,new Uint8Array(await file.arrayBuffer()));
  let [width,height]=aspect==='portrait'?[576,720]:aspect==='square'?[720,720]:[960,540];
  const filter=aspect==='original'?'scale=960:960:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1,fps=24':`scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1,fps=24`;
  core.exec('-i',input,'-t','30','-an','-vf',filter,'-c:v','libx264','-preset','ultrafast','-crf','27','-maxrate','1400k','-bufsize','2800k','-pix_fmt','yuv420p','-movflags','+faststart','output.mp4');
  if(core.ret!==0)throw Error('decode');
  core.ffprobe('-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','json','-o','dimensions.json','output.mp4');
  if(core.ret===0){const metadata=JSON.parse(new TextDecoder().decode(core.FS.readFile('dimensions.json')));width=metadata.streams[0].width;height=metadata.streams[0].height;}
  core.exec('-i','output.mp4','-frames:v','1','-q:v','4','poster.jpg');
  if(core.ret!==0)throw Error('poster');
  const video=core.FS.readFile('output.mp4'),poster=core.FS.readFile('poster.jpg');
  if(video.byteLength>30*1024*1024)throw Error('size');
  self.postMessage({video,poster,width,height},[video.buffer,poster.buffer]);
 }catch{self.postMessage({error:'تعذر تحويل الفيديو. تأكد أنه ملف فيديو سليم وأن الاتصال متوفر لتحميل محول الصيغ. جرّب إعادة اختياره.'});}
};
