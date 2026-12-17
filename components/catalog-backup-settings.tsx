"use client";

import {useState} from "react";
import {catalogBackup,type CatalogBackup} from "@/lib/catalog-backup";

const allowedImage=/^data:image\/(png|jpeg|webp|gif|avif|bmp|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/=]+$/;
type Backup=CatalogBackup & {media:Record<string,string>};
const managed=(url:string|null,key?:string|null)=>{
  if(key)return "/api/images/"+key;
  return url?.startsWith("/api/images/")?url:null;
};
const assets=(data:CatalogBackup)=>new Set([
  ...data.categories.map(c=>managed(c.imageUrl)),
  ...data.images.map(i=>managed(i.imageUrl,i.objectKey)),
].filter((url):url is string=>!!url));
const dataUrl=(blob:Blob)=>new Promise<string>((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob);
});
async function inGroups<T>(list:T[],work:(item:T)=>Promise<void>){
  for(let i=0;i<list.length;i+=3)await Promise.all(list.slice(i,i+3).map(work));
}
function download(blob:Blob,extension:string){
  const href=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=href;link.download="alobeidi-products-"+new Date().toISOString().slice(0,10)+"."+extension;
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),60000);
}
export function CatalogBackupSettings(){
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[preview,setPreview]=useState<Backup|null>(null);
  async function run(task:()=>Promise<void>){
    setBusy(true);setNotice("");
    try{await task();}catch(error){setNotice(error instanceof Error?error.message:"تعذّر تنفيذ العملية.");}
    finally{setBusy(false);}
  }
  async function save(format:"json"|"csv"){
    const response=await fetch("/api/catalog-backup?format="+format,{cache:"no-store"});
    if(!response.ok)throw Error("تعذّر تنزيل النسخة. تأكد من تسجيل الدخول.");
    if(format==="csv"){download(await response.blob(),"csv");return;}
    const catalog=catalogBackup.parse(await response.json()), media:Backup["media"]=Object.create(null);
    const urls=[...assets(catalog)];let completed=0, missing=0;
    await inGroups(urls,async url=>{
      try{
        const result=await fetch(url);
        if(!result.ok)throw Error();
        const encoded=await dataUrl(await result.blob());
        if(!allowedImage.test(encoded))throw Error();
        media[url]=encoded;
      }catch{missing++;}
      setNotice("جاري حفظ الصور: "+(++completed)+" من "+urls.length);
    });
    download(new Blob([JSON.stringify({...catalog,media})],{type:"application/json"}),"json");
    setNotice(missing?"نُزّلت النسخة. "+missing+" صورة تعذّر نسخها وبقي رابطها محفوظاً.":"نُزّلت نسخة المنتجات والصور.");
  }
  async function inspect(file:File){
    setPreview(null);
    const raw=JSON.parse(await file.text());
    const parsed=catalogBackup.safeParse(raw);
    if(!parsed.success)throw Error("اختَر ملف JSON من زر «تنزيل نسخة الموقع».");
    const media:Backup["media"]=Object.create(null);
    for(const path of assets(parsed.data)){
      const encoded=raw.media?.[path];
      if(encoded===undefined)continue;
      if(typeof encoded!=="string"||encoded.length>11_200_000||!allowedImage.test(encoded))throw Error("أحد ملفات الصور في النسخة غير صالح.");
      media[path]=encoded;
    }
    setPreview({...parsed.data,media});
  }
  async function restore(backup:Backup){
    const {media,...catalog}=backup;
    const uploads=new Map<string,{url:string;key:string}>();
    const entries=Object.entries(media);let completed=0;
    await inGroups(entries,async ([path,encoded])=>{
      const blob=await (await fetch(encoded)).blob();
      const form=new FormData();
      form.set("file",blob,"restored."+blob.type.split("/")[1].replace("jpeg","jpg"));
      const response=await fetch("/api/upload",{method:"POST",body:form});
      if(!response.ok)throw Error("تعذّر استرجاع إحدى الصور؛ لم تتغيّر بيانات المنتجات.");
      uploads.set(path,await response.json());
      setNotice("جاري رفع الصور: "+(++completed)+" من "+entries.length);
    });
    const response=await fetch("/api/catalog-backup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
      ...catalog,
      categories:catalog.categories.map(c=>({...c,imageUrl:uploads.get(managed(c.imageUrl)||"")?.url||c.imageUrl})),
      images:catalog.images.map(i=>{const uploaded=uploads.get(managed(i.imageUrl,i.objectKey)||"");return uploaded?{...i,imageUrl:uploaded.url,objectKey:uploaded.key}:i;}),
    })});
    const result=await response.json();
    if(!response.ok)throw Error(result.error||"تعذّر الاسترجاع.");
    setPreview(null);
    setNotice(`تم استرجاع ${result.products} منتج و${result.variants} خيار. حدّث الصفحة حتى تظهر البيانات.`);
  }
  return <details className="mb-4 rounded-2xl border border-violet-100 bg-white p-4">
    <summary className="cursor-pointer py-2 text-lg font-black">نسخة المنتجات الاحتياطية</summary>
    <p className="my-2 text-sm">ملف الموقع يرجّع المنتجات والأقسام والأكواد والمخزون والصور المحفوظة. ملف CSV يفتح بإكسل للمراجعة.</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn-soft" disabled={busy} onClick={()=>void run(()=>save("json"))}>تنزيل نسخة الموقع (JSON)</button>
      <button type="button" className="btn-soft" disabled={busy} onClick={()=>void run(()=>save("csv"))}>تنزيل ملف إكسل (CSV)</button>
    </div>
    <label className="mt-4 block text-sm font-bold" htmlFor="catalog-restore">اختيار ملف للاسترجاع</label>
    <input id="catalog-restore" className="input mt-1" type="file" accept=".json,application/json" disabled={busy} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value="";if(file)void run(()=>inspect(file));}}/>
    {preview&&<div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
      <p>بالنسخة {preview.products.length} منتج، {preview.variants.length} خيار، {preview.categories.length} قسم و{Object.keys(preview.media).length} صورة مضمّنة.</p>
      <p className="my-2 text-sm">راح يسترجع التفاصيل والكميات للمواد المطابقة ويضيف الناقصة. المنتجات خارج النسخة ما تنحذف.</p>
      <button type="button" className="btn-soft" disabled={busy} onClick={()=>void run(()=>restore(preview))}>تأكيد استرجاع المنتجات</button>
      <button type="button" className="btn-soft" disabled={busy} onClick={()=>setPreview(null)}>إلغاء</button>
    </div>}
    <p role="status" className="mt-2 text-sm">{notice|| (busy?"جاري تنفيذ العملية…":"")}</p>
  </details>;
}
