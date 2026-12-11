"use client";
import {useEffect,useRef,useState} from 'react';
export function BannerMedia({imageUrl,videoUrl,mediaType,alt,className=''}:{imageUrl?:string|null;videoUrl?:string|null;mediaType?:string;alt:string;className?:string}){
 const ref=useRef<HTMLVideoElement|null>(null),[failed,setFailed]=useState(false);
 const video=mediaType==='video'&&!!videoUrl;
 useEffect(()=>setFailed(false),[videoUrl]);
 useEffect(()=>{
  const el=ref.current;if(!el||!video)return;
  let visible=true;el.defaultMuted=true;el.muted=true;
  const play=()=>{if(visible&&!document.hidden)void el.play().catch(()=>{});else el.pause();};
  const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play();},{threshold:.01}):null;
  observer?.observe(el);document.addEventListener('visibilitychange',play);el.addEventListener('loadeddata',play);play();
  return()=>{observer?.disconnect();document.removeEventListener('visibilitychange',play);el.removeEventListener('loadeddata',play);el.pause();};
 },[video,videoUrl,failed]);
 if(video&&!failed)return <video key={videoUrl} ref={ref} src={videoUrl!} poster={imageUrl||undefined} aria-label={alt} className={'pointer-events-none select-none '+className} autoPlay muted loop playsInline controls={false} disablePictureInPicture disableRemotePlayback controlsList="nodownload nofullscreen noplaybackrate noremoteplayback" preload="metadata" tabIndex={-1} onContextMenu={e=>e.preventDefault()} onError={()=>setFailed(true)}/>;
 if(imageUrl)return <img src={imageUrl} alt={alt} className={className}/>;
 return <div className={'grid place-items-center bg-pink-50 text-sm text-stone-400 '+className}>{failed?'تعذر تشغيل الفيديو؛ استخدم MP4 متوافقاً':'صورة أو فيديو البنر'}</div>;
}
