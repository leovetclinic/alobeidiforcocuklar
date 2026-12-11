export type BannerAspect="portrait"|"square"|"wide";
export const BANNER_VIDEO_SECONDS=30;
export function bannerVideoDimensions(aspect:BannerAspect){return aspect==='portrait'?{width:576,height:720}:aspect==='square'?{width:720,height:720}:{width:960,height:540};}
export function bannerVideoCrop(width:number,height:number,targetWidth:number,targetHeight:number){const ratio=targetWidth/targetHeight;const sourceRatio=width/height;return sourceRatio>ratio?{sx:(width-height*ratio)/2,sy:0,sw:height*ratio,sh:height}:{sx:0,sy:(height-width/ratio)/2,sw:width,sh:width/ratio};}

/** Decode directly from the local file; only the silent, prepared clip is uploaded. */
export async function prepareBannerVideo(original:File,aspect:BannerAspect,onProgress:(percent:number)=>void){
  if(typeof MediaRecorder==='undefined'||!HTMLCanvasElement.prototype.captureStream)throw Error('هذا المتصفح لا يدعم تجهيز الفيديو. افتح صفحة البنرات بمتصفح Safari أو Chrome محدث.');
  const mimeType=['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp8','video/webm'].find(type=>MediaRecorder.isTypeSupported(type));
  if(!mimeType)throw Error('صيغة تجهيز الفيديو غير مدعومة بهذا المتصفح');
  const source=URL.createObjectURL(original),video=document.createElement('video'),canvas=document.createElement('canvas');
  video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='auto';video.src=source;
  Object.assign(video.style,{position:'fixed',width:'1px',height:'1px',opacity:'0',pointerEvents:'none',bottom:'0'});video.setAttribute('aria-hidden','true');document.body.appendChild(video);
  let stream:MediaStream|undefined,recorder:MediaRecorder|undefined,frame=0;
  const cleanup=()=>{cancelAnimationFrame(frame);video.pause();video.removeAttribute('src');video.load();video.remove();stream?.getTracks().forEach(track=>track.stop());URL.revokeObjectURL(source);};
  try{
    onProgress(0);
    await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('تعذر قراءة الفيديو، جرّب ملف فيديو آخر')),20000);video.onloadeddata=()=>{clearTimeout(timer);resolve();};video.onerror=()=>{clearTimeout(timer);reject(Error('ترميز هذا الفيديو لا يفتح بهذا المتصفح. جرّب نسخة MP4.'));};});
    if(!video.videoWidth||!video.videoHeight||video.duration<=0)throw Error('تعذر قراءة مدة أو أبعاد الفيديو');
    const target=bannerVideoDimensions(aspect),duration=Number.isFinite(video.duration)?Math.min(video.duration,BANNER_VIDEO_SECONDS):BANNER_VIDEO_SECONDS;
    // Avoid enlarging a low resolution source; use even dimensions for H.264.
    const scale=Math.min(1,video.videoWidth/target.width,video.videoHeight/target.height);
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
