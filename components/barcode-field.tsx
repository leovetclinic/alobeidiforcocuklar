"use client";
import {useEffect,useId,useRef,useState} from "react";
import {ScanLine} from "lucide-react";
import {scanModes,scanFormats,scanBox,normalizeBarcode,type ScanMode} from "@/lib/product-barcode";
import {offlineStore} from "@/lib/offline-pos";

export function BarcodeField({productId,initialValue}:{productId?:number;initialValue?:string|null}){
 const input=useRef<HTMLInputElement>(null),id=useId(),[mode,setMode]=useState<ScanMode>("auto"),[camera,setCamera]=useState(false),[notice,setNotice]=useState(""),[saving,setSaving]=useState(false);
 const scannerId="register-barcode-"+id.replace(/[^a-zA-Z0-9_-]/g,"");
 useEffect(()=>{
  if(!camera)return;
  let disposed=false,starting=true,seen=false,scanner:import("html5-qrcode").Html5Qrcode|undefined;
  async function release(){if(!scanner)return;try{await scanner.stop()}catch{}try{scanner.clear()}catch{}}
  void (async()=>{try{
   const {Html5Qrcode,Html5QrcodeSupportedFormats}=await import("html5-qrcode");
   if(disposed)return;
   scanner=new Html5Qrcode(scannerId,{formatsToSupport:scanFormats(mode,Html5QrcodeSupportedFormats),useBarCodeDetectorIfSupported:true,verbose:false});
   await scanner.start({facingMode:"environment"},{fps:15,disableFlip:true,qrbox:(w,h)=>scanBox(mode,w,h)},text=>{
    if(disposed||seen)return;
    try{const value=normalizeBarcode(text);if(!value)return;seen=true;if(input.current)input.current.value=value;setNotice(productId?"تمت قراءة الباركود، اضغط حفظ الباركود":"تمت قراءة الباركود، احفظ المنتج");setCamera(false)}catch{setNotice("الكود المقروء غير صالح، حاول مرة ثانية")}
   },()=>{});
   try{const caps=scanner.getRunningTrackCapabilities() as any;if(caps.focusMode?.includes("continuous"))void scanner.applyVideoConstraints({advanced:[{focusMode:"continuous"}]} as any).catch(()=>{})}catch{}
  }catch{if(!disposed){setNotice("تعذر فتح الكاميرا. تأكد من السماح باستخدامها");setCamera(false)}}finally{starting=false;if(disposed)await release()}})();
  return()=>{disposed=true;if(!starting)void release()};
 },[camera,mode,scannerId,productId]);
 async function saveBarcode(){
  if(!productId||saving||camera)return;
  setSaving(true);setNotice("");
  try{const barcode=normalizeBarcode(input.current?.value);const r=await fetch(`/api/products/${productId}`,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({action:"barcode",barcode})});const x=await r.json();if(!r.ok)throw new Error(x.error||"تعذر حفظ الباركود");
   setNotice("تم حفظ الباركود للمنتج");
   // Update just the barcode in the existing offline snapshot, not its quantities.
   try{const store=await offlineStore();await store.updateBarcode(productId,barcode);window.dispatchEvent(new Event("pos-updated"))}catch{}
  }catch(e){setNotice(e instanceof Error?e.message:"تعذر حفظ الباركود")}finally{setSaving(false)}
 }
 return <div className="rounded-2xl border border-pink-100 bg-white p-3 md:col-span-2">
  <label htmlFor={id} className="mb-2 block font-bold">الباركود الأصلي للمنتج (اختياري)</label>
  <div className="flex flex-wrap items-center gap-2"><input ref={input} id={id} name="barcode" defaultValue={initialValue||""} dir="ltr" maxLength={256} autoComplete="off" placeholder="امسح الباركود أو اكتب رقمه" className="input min-w-0 flex-1" disabled={camera||saving} onKeyDown={e=>{if(e.key==="Enter")e.preventDefault()}}/><button type="button" className="btn-soft" disabled={saving} onClick={()=>{setNotice("");setCamera(v=>!v)}}><ScanLine size={18}/>{camera?"إغلاق الكاميرا":"قراءة بالكاميرا"}</button></div>
  <label className="mt-2 flex flex-wrap items-center gap-2 text-sm">نوع الكود<select className="rounded-xl border bg-white p-2" value={mode} disabled={camera||saving} onChange={e=>setMode(e.target.value as ScanMode)}>{scanModes.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
  {camera&&<div className="mt-3 mx-auto max-w-md overflow-hidden rounded-xl" id={scannerId}/>}
  {productId&&<button type="button" className="btn-soft mt-3" disabled={saving||camera} onClick={saveBarcode}>{saving?"جاري الحفظ…":"حفظ الباركود"}</button>}
  {notice&&<p role="status" className="mt-2 text-sm">{notice}</p>}
  <small className="mt-2 block text-stone-500">الكود الأصلي مستقل عن QR وكود المنتج الحالي.{productId?" حذف الرقم ثم حفظ الباركود يلغي الربط فقط.":""}</small>
 </div>;
}
