"use client";
import {useEffect,useRef,useState} from "react";
import {ShopIllustration} from "@/components/shop-illustration";

/** Small vector artwork: no videos, animation libraries or downloaded images. */
export function BabyToy({kind}:{kind:string}) {
  if(kind==="dress"||kind==="bag")return <ShopIllustration kind={kind} size={100}/>;
  return <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
    <ellipse cx="50" cy="90" rx="30" ry="5" fill="#a77eb4" opacity=".13"/>
    {kind==="rattle"?<><circle cx="50" cy="32" r="24" fill="#d9bbf3" stroke="#b38bd3" strokeWidth="2"/><circle cx="50" cy="32" r="17" fill="#fff5fd"/><path d="m48 20 4 7 8 1-6 6 1 8-7-4-7 4 2-8-6-6 8-1Z" fill="#efbf68"/><rect x="43" y="54" width="14" height="29" rx="6" fill="#efa8c8"/><path d="M44 62h12m-12 8h12" stroke="#fff1f8" strokeWidth="3"/></>:kind==="ball"?<><circle cx="50" cy="50" r="35" fill="#fff0bd"/><path d="M50 15Q13 50 50 85Q87 50 50 15" fill="#eaa7c8"/><path d="M17 39Q50 58 83 39M17 63Q50 42 83 63" stroke="#bfa4e3" strokeWidth="8"/><path d="M31 29q6-6 11-6" stroke="white" strokeWidth="4" strokeLinecap="round"/></>:kind==="boot"?<><path d="M30 15H62V52Q85 48 88 68Q88 85 66 85H22Q10 83 12 68L26 43Z" fill="#c7e9e3" stroke="#9dccc4" strokeWidth="2"/><path d="M26 15h38v17H25Z" fill="#b3a0d8"/><path d="M33 22H57M35 63h16m-16 8h16" stroke="#f8f4ff" strokeWidth="3" strokeLinecap="round"/><path d="M15 77Q49 84 85 77" stroke="white" strokeWidth="4"/></>:kind==="teddy"?<>
      <circle cx="28" cy="24" r="13" fill="#cb925d"/><circle cx="72" cy="24" r="13" fill="#cb925d"/>
      <circle cx="28" cy="24" r="7" fill="#f2c69e"/><circle cx="72" cy="24" r="7" fill="#f2c69e"/>
      <ellipse cx="50" cy="65" rx="26" ry="25" fill="#dda46c"/><ellipse cx="50" cy="67" rx="16" ry="18" fill="#ffe2be"/>
      <ellipse cx="22" cy="60" rx="10" ry="16" transform="rotate(25 22 60)" fill="#dda46c"/><ellipse cx="78" cy="60" rx="10" ry="16" transform="rotate(-25 78 60)" fill="#dda46c"/>
      <ellipse cx="30" cy="84" rx="13" ry="10" fill="#cb925d"/><ellipse cx="70" cy="84" rx="13" ry="10" fill="#cb925d"/>
      <circle cx="50" cy="35" r="26" fill="#edbb88"/><path d="M33 18Q45 10 58 15" stroke="#ffe3bd" strokeWidth="4" strokeLinecap="round"/>
      <ellipse cx="50" cy="44" rx="13" ry="10" fill="#ffe4c7"/><circle cx="40" cy="33" r="2.7" fill="#533b38"/><circle cx="60" cy="33" r="2.7" fill="#533b38"/>
      <path d="M46 40Q50 36 54 40Q50 47 46 40Z" fill="#684943"/><path d="M50 44v3m-5 0q5 5 10 0" stroke="#684943" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M49 58Q36 48 35 59Q35 68 50 65Q65 68 65 59Q64 48 51 58" fill="#e78fb8"/><circle cx="50" cy="61" r="4" fill="#c968a0"/>
    </>:kind==="stroller"?<>
      <path d="M27 47Q27 15 59 15V47Z" fill="#c4a0ea"/><path d="M59 15Q80 22 83 47H59Z" fill="#e8d2fb"/>
      <path d="M22 47H85Q83 70 58 70Q34 70 22 47Z" fill="#eea2c7"/><path d="m34 67 29 18m8-18L43 85" stroke="#b588b5" strokeWidth="4" strokeLinecap="round"/>
      <path d="m27 49-9-24H10" stroke="#b588b5" strokeWidth="5" strokeLinecap="round"/>
      <circle cx="37" cy="83" r="9" fill="#fff8ef" stroke="#b588b5" strokeWidth="4"/><circle cx="70" cy="83" r="9" fill="#fff8ef" stroke="#b588b5" strokeWidth="4"/>
      <path d="M36 29Q41 21 50 21" stroke="#f9eeff" strokeWidth="3" strokeLinecap="round"/>
      <path d="M49 51q5-7 10 0q5-7 10 0q0 7-10 12q-10-5-10-12" fill="#fff4fa"/>
    </>:<>
      <path d="M43 13Q43 5 50 5Q57 5 57 13V22H43Z" fill="#eedac0"/><rect x="32" y="21" width="36" height="12" rx="5" fill="#c6a8ed"/>
      <rect x="29" y="32" width="42" height="55" rx="14" fill="#e2f6f1" stroke="#a8dcd0" strokeWidth="2"/><path d="M31 56H69V73Q69 85 56 85H44Q31 85 31 73Z" fill="#fff7e8"/>
      <path d="M37 41v24" stroke="white" strokeWidth="4" strokeLinecap="round"/><path d="M59 44h7m-7 8h7m-7 8h7" stroke="#a5c9be" strokeWidth="2" strokeLinecap="round"/>
      <path d="m48 63 3 5 6 1-4 4 1 6-6-3-5 3 1-6-4-4 6-1Z" fill="#e9be62"/>
    </>}
  </svg>;
}

const toys=["teddy","dress","stroller","bottle","bag","dress","teddy","stroller"];
export function BabyParade({variant="line"}:{variant?:"line"|"corners"}) {
  const ref=useRef<HTMLDivElement>(null);
  const [visible,setVisible]=useState(true),[held,setHeld]=useState(false);
  useEffect(()=>{
    const element=ref.current;if(!element)return;
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));observer.observe(element);
    const change=()=>{const rect=element.getBoundingClientRect();setVisible(!document.hidden&&rect.bottom>0&&rect.top<window.innerHeight);};
    document.addEventListener("visibilitychange",change);
    const parent=variant==='corners'?element.parentElement:null;
    const hold=()=>setHeld(true),release=()=>setHeld(false);
    const enter=(e:PointerEvent)=>{if(e.pointerType==='mouse')setHeld(true);};
    parent?.addEventListener('pointerenter',enter);parent?.addEventListener('pointerleave',release);parent?.addEventListener('pointerdown',hold);parent?.addEventListener('pointerup',release);parent?.addEventListener('pointercancel',release);
    return()=>{observer.disconnect();document.removeEventListener("visibilitychange",change);parent?.removeEventListener('pointerenter',enter);parent?.removeEventListener('pointerleave',release);parent?.removeEventListener('pointerdown',hold);parent?.removeEventListener('pointerup',release);parent?.removeEventListener('pointercancel',release);};
  },[variant]);
  if(variant==='corners')return <div ref={ref} className="baby-parade-corners" data-paused={!visible||held} aria-hidden="true">{['teddy','dress','bottle','rattle','stroller','ball','bag','boot','dress','rattle','teddy','ball','boot','bottle','bag','stroller'].map((kind,i)=><span className={`baby-corner-item corner-${i}`} style={{'--toy-delay':`${i*-.8}s`,'--toy-turn':`${i%2?-9:9}deg` } as React.CSSProperties} key={i}><BabyToy kind={kind}/></span>)}</div>;
  return <div ref={ref} className="baby-parade" data-paused={!visible||held} aria-label="أغراض أطفال متحركة، تتوقف عند اللمس أو مرور الماوس"
    onPointerDown={()=>setHeld(true)} onPointerUp={()=>setHeld(false)} onPointerCancel={()=>setHeld(false)} onPointerLeave={()=>setHeld(false)}>
    <div className="baby-parade-track" aria-hidden="true">
      {[0,1].map(copy=><div key={copy} className="baby-parade-set">{toys.map((kind,index)=><span className={`baby-parade-toy toy-${index%4}`} key={index}><BabyToy kind={kind}/></span>)}</div>)}
    </div>
    <span className="parade-spark sparkle-one" aria-hidden="true">✧</span><span className="parade-spark sparkle-two" aria-hidden="true">✦</span>
  </div>;
}
