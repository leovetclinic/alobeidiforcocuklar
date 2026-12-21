"use client";
import {useEffect,useState} from "react";
import {Clock3} from "lucide-react";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from "@/components/ui/dialog";

const days=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
const weekday=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const zone="Asia/Baghdad";
const clock=new Intl.DateTimeFormat("ar-IQ",{timeZone:zone,numberingSystem:"latn",hour:"numeric",minute:"2-digit",hour12:true});
const calendar=new Intl.DateTimeFormat("en-GB",{timeZone:zone,weekday:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const labelTime=(time:string)=>clock.format(new Date("2026-01-01T"+time+":00+03:00"));
const validTime=(value:unknown):value is string=>typeof value==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const validColor=(value:unknown):value is string=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value);
type Day={open:string;close:string;closed:boolean};
type Config={week:Day[];mode:"auto"|"custom"|"both";text:string;color:string;transparent:boolean;show:boolean};
function read(raw?:string):Config {
 let x:any={};try{x=JSON.parse(raw||"{}")||{};}catch{}
 return {week:days.map((_,i)=>{const d=x.week?.[i];return {open:validTime(d?.open)?d.open:"09:00",close:validTime(d?.close)?d.close:"20:00",closed:d?.closed===true};}),
 mode:x.mode==="custom"||x.mode==="both"?x.mode:"auto",text:typeof x.text==="string"?x.text.slice(0,240):"",color:validColor(x.color)?x.color:"#f0d9ef",transparent:x.transparent===true,show:x.show!==false};
}
function useClock(){
 const [now,setNow]=useState<Date|null>(null);
 useEffect(()=>{const update=()=>setNow(new Date());update();const timer=setInterval(update,5000);return()=>clearInterval(timer);},[]);
 return now;
}
function today(config:Config,now:Date){
 const parts=Object.fromEntries(calendar.formatToParts(now).map(p=>[p.type,p.value]));
 const index=weekday.indexOf(parts.weekday),time=parts.hour+":"+parts.minute;
 const slot=config.week[index],previous=config.week[(index+6)%7];
 const isOpen=(!slot.closed&&time>=slot.open&&(slot.close<slot.open||time<slot.close))||
  (!previous.closed&&previous.close<previous.open&&time<previous.close);
 return {index,isOpen,slot};
}
const hours=(day:Day)=>day.closed?"مغلق":labelTime(day.open)+" – "+labelTime(day.close)+(day.close<day.open?" (اليوم التالي)":"");

export function StoreHoursBanner({value}:{value?:string}){
 const c=read(value);
 if(!c.show||c.mode==="custom"&&!c.text.trim())return null;
 return <MovingHours config={c}/>;
}
function MovingHours({config:c}:{config:Config}){
 const now=useClock();
 const t=now?today(c,now):null;
 const automatic=t?`أوقات الدوام • ${days[t.index]}: ${hours(t.slot)}`:"أوقات دوام العبيدي";
 const text=c.mode==="custom"?c.text:c.mode==="both"?[c.text.trim(),automatic].filter(Boolean).join(" • "):automatic;
 const [r,g,b]=c.color.slice(1).match(/../g)!.map(v=>parseInt(v,16));
 return <div dir="ltr" className="flex flex-row-reverse items-center gap-2 py-1.5 pe-3 text-xs font-bold sm:text-sm" style={{background:c.transparent?"transparent":c.color,color:c.transparent||.299*r+.587*g+.114*b>150?"#41253d":"#fff"}}>
  <style>{`@keyframes alobeidi-hours-scroll{from{transform:translateX(-50%)}to{transform:translateX(0)}}.alobeidi-hours-track{display:flex;width:max-content;animation:alobeidi-hours-scroll 25s linear infinite}.alobeidi-hours-track span{min-width:100vw;padding-inline:1rem;text-align:center}@media(prefers-reduced-motion:reduce){.alobeidi-hours-track{display:block;animation:none;width:auto}.alobeidi-hours-track span{display:block;min-width:0}.alobeidi-hours-track span[aria-hidden]{display:none}}`}</style>
  {t&&<span role="img" aria-label={t.isOpen?"مفتوح الآن":"مغلق الآن"} title={t.isOpen?"مفتوح الآن":"مغلق الآن"} className={`size-2.5 shrink-0 rounded-full ring-1 ring-white ${t.isOpen?"bg-green-600":"bg-red-600"}`}/>}
  <div className="min-w-0 flex-1 overflow-hidden"><div className="alobeidi-hours-track"><span dir="rtl">{text}</span><span dir="rtl" aria-hidden="true">{text}</span></div></div>
 </div>;
}
export function StoreHoursDialog({open,onChange,value}:{open:boolean;onChange:(open:boolean)=>void;value?:string}){
 return <Dialog open={open} onOpenChange={onChange}>
  <DialogContent dir="rtl" className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
   <DialogHeader><DialogTitle className="flex items-center gap-2"><Clock3 size={22}/> أوقات الدوام</DialogTitle><DialogDescription>مواعيد العبيدي لأناقة طفلك بتوقيت بغداد</DialogDescription></DialogHeader>
   {open&&<HoursTable value={value}/>}
  </DialogContent>
 </Dialog>;
}
function HoursTable({value}:{value?:string}){
 const c=read(value),now=useClock(),t=now?today(c,now):null;
 return <div>
  {t&&now&&<p className="mb-3 rounded-xl bg-violet-50 p-3 text-sm font-bold">{days[t.index]} • {t.isOpen?"مفتوح الآن":"مغلق الآن"}</p>}
  <ul>{days.map((day,i)=><li key={day} className={`flex justify-between gap-2 rounded-lg px-3 py-2 text-sm ${t?.index===i?"bg-pink-100 font-bold":""}`}><span>{day}</span><span>{hours(c.week[i])}</span></li>)}</ul>
 </div>;
}

export function StoreHoursSettings({value,onSaved}:{value?:string;onSaved:(value:string)=>void}){
 const [draft,setDraft]=useState(()=>read(value)),[saving,setSaving]=useState(false),[message,setMessage]=useState("");
 useEffect(()=>{setDraft(read(value));},[value]);
 const update=(i:number,change:Partial<Day>)=>setDraft(c=>({...c,week:c.week.map((d,n)=>n===i?{...d,...change}:d)}));
 async function save(){
  if(draft.week.some(d=>!d.closed&&(!validTime(d.open)||!validTime(d.close)||d.open===d.close))){setMessage("حدد وقت فتح وغلق مختلفين لكل يوم مفتوح.");return;}
  if(draft.show&&draft.mode==="custom"&&!draft.text.trim()){setMessage("اكتب النص اللي تريد تعرضه بالشريط.");return;}
  setSaving(true);setMessage("");
  try{
   const value=JSON.stringify(draft);
   const r=await fetch("/api/settings",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeHours:value})});
   if(!r.ok)throw Error();
   onSaved(value);setMessage("تم حفظ أوقات الدوام والشريط.");
  }catch{setMessage("تعذّر الحفظ. جرّب مرة ثانية.");}finally{setSaving(false);}
 }
 return <details className="mb-4 rounded-2xl border border-violet-100 bg-white p-4">
 <summary className="cursor-pointer py-2 text-lg font-black">أوقات الدوام والشريط المتحرك</summary>
 <fieldset disabled={saving} className="mt-3 space-y-3">
  <p className="text-sm">كل الأوقات بتوقيت بغداد.</p>
  {days.map((day,i)=><div key={day} className="flex flex-wrap items-center gap-2 border-b pb-2 text-sm"><b className="w-16">{day}</b>
   <label>فتح <input type="time" aria-label={"فتح "+day} value={draft.week[i].open} disabled={draft.week[i].closed} onChange={e=>update(i,{open:e.target.value})}/></label>
   <label>غلق <input type="time" aria-label={"غلق "+day} value={draft.week[i].close} disabled={draft.week[i].closed} onChange={e=>update(i,{close:e.target.value})}/></label>
   <label><input type="checkbox" checked={draft.week[i].closed} onChange={e=>update(i,{closed:e.target.checked})}/> مغلق</label>
  </div>)}
  <label className="block"><input type="checkbox" checked={draft.show} onChange={e=>setDraft({...draft,show:e.target.checked})}/> عرض الشريط تحت البحث</label>
  <label className="block">محتوى الشريط<select className="input" value={draft.mode} onChange={e=>setDraft({...draft,mode:e.target.value as Config["mode"]})}><option value="auto">الدوام تلقائياً</option><option value="custom">نص أكتبه بنفسي</option><option value="both">النص والدوام معاً</option></select></label>
  {draft.mode!=="auto"&&<label className="block">نص الشريط<input className="input" value={draft.text} maxLength={240} onChange={e=>setDraft({...draft,text:e.target.value})}/></label>}
  <div className="flex flex-wrap items-center gap-3"><label>لون الشريط <input type="color" value={draft.color} disabled={draft.transparent} onChange={e=>setDraft({...draft,color:e.target.value})}/></label>
  <label><input type="checkbox" checked={draft.transparent} onChange={e=>setDraft({...draft,transparent:e.target.checked})}/> خلفية شفافة</label></div>
  <button type="button" className="btn-soft" onClick={()=>void save()}>{saving?"جاري الحفظ…":"حفظ الدوام والشريط"}</button>
 </fieldset>
 <p role="status" className="mt-2 text-sm">{message}</p>
 </details>;
}
