export type BannerAspect="portrait"|"square"|"wide"|"original";
export const BANNER_VIDEO_SECONDS=30;
export function bannerVideoDimensions(aspect:BannerAspect){return aspect==='portrait'?{width:576,height:720}:aspect==='square'?{width:720,height:720}:{width:960,height:540};}
export function bannerVideoCrop(width:number,height:number,targetWidth:number,targetHeight:number){const ratio=targetWidth/targetHeight;const sourceRatio=width/height;return sourceRatio>ratio?{sx:(width-height*ratio)/2,sy:0,sw:height*ratio,sh:height}:{sx:0,sy:(height-width/ratio)/2,sw:width,sh:width/ratio};}

/** Decode directly from the local file; only the silent, prepared clip is uploaded. */
async function prepareNativeVideo(original:File,aspect:BannerAspect,onProgress:(percent:number)=>void){
  if(typeof MediaRecorder==='undefined'||!HTMLCanvasElement.prototype.captureStream)throw Error('هذا المتصفح لا يدعم تجهيز الفيديو. افتح صفحة البنرات بمتصفح Safari أو Chrome محدث.');
  const mimeType=['video/mp4','video/webm','video/webm;codecs=vp8'].find(type=>{try{return !MediaRecorder.isTypeSupported?type==='video/mp4':MediaRecorder.isTypeSupported(type);}catch{return false;}});
  if(!mimeType)throw Error('صيغة تجهيز الفيديو غير مدعومة بهذا المتصفح');
  const source=URL.createObjectURL(original),video=document.createElement('video'),canvas=document.createElement('canvas');
  video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='auto';
  Object.assign(video.style,{position:'fixed',width:'120px',height:'90px',opacity:'1',pointerEvents:'none',bottom:'16px',left:'16px',zIndex:'200',objectFit:'contain',borderRadius:'12px',background:'#fff'});video.setAttribute('aria-hidden','true');document.body.appendChild(video);
  let stream:MediaStream|undefined,recorder:MediaRecorder|undefined,frame=0;
  const cleanup=()=>{cancelAnimationFrame(frame);video.pause();video.removeAttribute('src');video.load();video.remove();stream?.getTracks().forEach(track=>track.stop());URL.revokeObjectURL(source);};
  try{
    onProgress(0);
    await new Promise<void>((resolve,reject)=>{
      const finish=(error?:Error)=>{clearTimeout(timer);video.onloadedmetadata=null;video.onloadeddata=null;video.onerror=null;error?reject(error):resolve();};
      const ready=()=>{if(video.readyState>=2&&video.videoWidth&&video.videoHeight)finish();};
      const timer=setTimeout(()=>finish(Error('تعذر فتح الفيديو بالتجهيز المباشر')),12000);
      // Register before src/load; iOS needs an explicit muted play to decode local video.
      video.onloadeddata=ready;video.onloadedmetadata=()=>{void video.play().catch(()=>{});ready();};
      video.onerror=()=>finish(Error('الفيديو يحتاج تحويل صيغة'));
      video.src=source;video.load();void video.play().then(ready).catch(()=>{});ready();
    });
    video.pause();
    if(video.currentTime>0){await new Promise<void>(resolve=>{const timer=setTimeout(resolve,1500);video.onseeked=()=>{clearTimeout(timer);resolve();};video.currentTime=0;});video.onseeked=null;}
    if(!video.videoWidth||!video.videoHeight||video.duration<=0)throw Error('تعذر قراءة مدة أو أبعاد الفيديو');
    const target=aspect==='original'?{width:video.videoWidth,height:video.videoHeight}:bannerVideoDimensions(aspect),duration=Number.isFinite(video.duration)?Math.min(video.duration,BANNER_VIDEO_SECONDS):BANNER_VIDEO_SECONDS;
    // Avoid enlarging a low resolution source; use even dimensions for H.264.
    const scale=aspect==='original'?Math.min(1,960/video.videoWidth,960/video.videoHeight):Math.min(1,video.videoWidth/target.width,video.videoHeight/target.height);
    canvas.width=Math.max(2,Math.floor(target.width*scale/2)*2);canvas.height=Math.max(2,Math.floor(target.height*scale/2)*2);
    const context=canvas.getContext('2d',{alpha:false});if(!context)throw Error('تعذر تجهيز صورة الفيديو');
    const crop=bannerVideoCrop(video.videoWidth,video.videoHeight,canvas.width,canvas.height);
    const draw=()=>context.drawImage(video,crop.sx,crop.sy,crop.sw,crop.sh,0,0,canvas.width,canvas.height);
    draw();
    const poster=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',.82));
    stream=canvas.captureStream(24);
    recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:1_400_000});
    const chunks:Blob[]=[];
    const encoded=await new Promise<Blob>((resolve,reject)=>{
      let done=false,lastTime=0,lastAdvance=performance.now(),lastProgress=-1;
      const stop=()=>{if(done)return;done=true;clearInterval(watchdog);video.pause();cancelAnimationFrame(frame);if(recorder?.state!=='inactive')recorder?.stop();};
      const fail=(message:string)=>{stop();reject(Error(message));};
      const watchdog=setInterval(()=>{if(video.currentTime>=duration){stop();return;}if(video.currentTime>lastTime+.01){lastTime=video.currentTime;lastAdvance=performance.now();}else if(performance.now()-lastAdvance>20000)fail('توقف تجهيز الفيديو. أبقِ الصفحة مفتوحة وحاول مجدداً.');},1000);
      recorder!.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
      recorder!.onerror=()=>fail('تعذر ضغط هذا الفيديو');
      recorder!.onstop=()=>{clearInterval(watchdog);resolve(new Blob(chunks,{type:recorder!.mimeType||mimeType}));};
      video.onended=stop;
      video.onerror=()=>fail('تعذر قراءة الفيديو أثناء التجهيز');
      const render=()=>{if(done)return;draw();const percent=Math.min(99,Math.floor(video.currentTime/duration*100));if(percent!==lastProgress){lastProgress=percent;onProgress(percent);}if(video.currentTime>=duration){stop();return;}frame=requestAnimationFrame(render);};
      recorder!.start(500);
      void video.play().then(render).catch(()=>fail('تعذر تشغيل الفيديو للتجهيز، حاول اختياره مرة ثانية'));
    });
    if(!encoded.size||encoded.size>30*1024*1024)throw Error('تعذر تجهيز فيديو بالحجم المناسب، حاول مرة ثانية');
    onProgress(100);
    const type=encoded.type.includes('mp4')?'video/mp4':'video/webm',extension=type==='video/mp4'?'mp4':'webm';
    return {file:new File([encoded],`banner-${Date.now()}.${extension}`,{type}),poster:poster?new File([poster],'banner-poster.webp',{type:'image/webp'}):null,width:canvas.width,height:canvas.height,duration};
  }finally{if(recorder&&recorder.state!=='inactive')recorder.stop();cleanup();}
}

/** The heavier codec converter is loaded only in admin after native decoding fails. */
export async function prepareBannerVideo(original:File,aspect:BannerAspect,onProgress:(percent:number)=>void){
  // iOS photo-library files can be uploaded directly. Avoid fragile canvas recording
  // for an already compatible MP4/MOV; larger files still use preparation.
  const direct=directBannerVideo(original);
  const ios=typeof navigator!=='undefined'&&(/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1));
  if(ios&&direct){onProgress(100);return {file:direct,poster:null,width:0,height:0,duration:0,originalUpload:true};}
  try{return {...await prepareNativeVideo(original,aspect,onProgress),originalUpload:false};}
  catch{
    try{return {...await prepareConvertedVideo(original,aspect,onProgress),originalUpload:false};}
    catch(error){if(direct){onProgress(100);return {file:direct,poster:null,width:0,height:0,duration:0,originalUpload:true};}throw error;}
  }
}
function prepareConvertedVideo(original:File,aspect:BannerAspect,onProgress:(percent:number)=>void):Promise<{file:File;poster:File|null;width:number;height:number;duration:number}>{
 return new Promise((resolve,reject)=>{
  const worker=new Worker('/banner-transcoder.js');
  const finish=()=>{clearTimeout(timeout);worker.terminate();};
  const timeout=setTimeout(()=>{finish();reject(Error('تجهيز الفيديو استغرق وقتاً طويلاً. أبقِ الصفحة مفتوحة وأعد المحاولة.'));},10*60*1000);
  worker.onmessage=({data})=>{
   if(data.progress!==undefined){onProgress(data.progress);return;}
   finish();
   if(data.error){reject(Error(data.error));return;}
   resolve({file:new File([data.video],'banner.mp4',{type:'video/mp4'}),poster:new File([data.poster],'banner-poster.jpg',{type:'image/jpeg'}),width:data.width,height:data.height,duration:BANNER_VIDEO_SECONDS});
  };
  worker.onerror=()=>{finish();reject(Error('تعذر تحميل محول الفيديو. تحقق من الإنترنت وأعد المحاولة.'));};
  worker.postMessage({file:original,aspect});
 });
}

/** Normalize photo-library MIME values without reading/copying the file bytes. */
export function directBannerVideo(file:File){
 if(file.size<1||file.size>30*1024*1024)return null;
 const mime=file.type.split(';')[0].trim().toLowerCase();
 const type=mime==='video/mp4'||mime==='video/quicktime'?mime:/\.(mp4|m4v)$/i.test(file.name)?'video/mp4':/\.mov$/i.test(file.name)?'video/quicktime':null;
 return type?new File([file],file.name,{type}):null;
}
