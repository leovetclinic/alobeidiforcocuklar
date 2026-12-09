"use client";
import {useEffect,useState} from 'react';
import {offlineStore} from '@/lib/offline-pos';
export function OfflineStatus(){
 const [text,setText]=useState(''),[count,setCount]=useState(0),[busy,setBusy]=useState(false),[ready,setReady]=useState(false),[online,setOnline]=useState(true);
 useEffect(()=>{
  let live=true;
  const update=async()=>{if(!live)return;setOnline(navigator.onLine);try{const store=await offlineStore();if(navigator.onLine){const result=await store.sync();if(result.authRequired)setText('سجّل الدخول لمزامنة الفواتير المحفوظة');}const rows=await store.pending();if(live){setCount(rows.length);if(rows.some((s:any)=>s.status==='review'))setText('فواتير تحتاج مراجعة المخزون · افتح البيع');}window.dispatchEvent(new Event('pos-updated'));}catch{}};
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/pos-sw.js',{scope:'/',type:'module'}).catch(()=>{if(live)setText('تعذر تفعيل الأوفلاين، أعد المحاولة');});
  if('caches' in window)caches.open('alobeidi-pos-shell-v1').then(c=>c.match('/pos-ready')).then(r=>{if(live)setReady(!!r);}).catch(()=>{});
  update();window.addEventListener('online',update);window.addEventListener('offline',update);window.addEventListener('focus',update);const timer=setInterval(update,30000);
  return()=>{live=false;clearInterval(timer);window.removeEventListener('online',update);window.removeEventListener('offline',update);window.removeEventListener('focus',update);};
 },[]);
 async function prepare(){setBusy(true);setText('جاري تنزيل واجهة البيع والكاميرا والطباعة…');try{
  if(!('serviceWorker' in navigator))throw Error('هذا المتصفح لا يدعم التجهيز بدون نت');
  const store=await offlineStore(),result=await store.sync();if(result.authRequired)throw Error('سجّل الدخول أولاً ثم جهّز الأوفلاين');if(!await store.catalog())throw Error('اتصل بالإنترنت لتنزيل المنتجات');
  await navigator.serviceWorker.register('/pos-sw.js',{scope:'/',type:'module'});
  const registration=await Promise.race([navigator.serviceWorker.ready,new Promise<never>((_,reject)=>setTimeout(()=>reject(Error('تعذر تفعيل نسخة الأوفلاين، أعد المحاولة')),15000))]),snapshot=await store.catalog();
  const images=snapshot.products.map((p:any)=>p.variants.flatMap((v:any)=>v.images||[]).find((i:any)=>i.url||i.imageUrl)).filter(Boolean).map((i:any)=>i.url||i.imageUrl);
  await new Promise<void>((resolve,reject)=>{const channel=new MessageChannel(),timer=setTimeout(()=>reject(Error('التنزيل لم يكتمل، أعد المحاولة')),180000);channel.port1.onmessage=e=>{clearTimeout(timer);e.data.ok?resolve():reject(Error(e.data.error));};registration.active?.postMessage({type:'PREPARE',images},[channel.port2]);});
  await navigator.storage?.persist?.();setReady(true);setText('جاهز للبيع والطباعة بدون نت');
 }catch(e){setText(e instanceof Error?e.message:'تعذر التجهيز');}finally{setBusy(false);}}
 return <div dir="rtl" className="border-b border-pink-100 bg-[#fff5fb] px-3 py-2 text-xs text-[#63345e]"><div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2"><span>{online?'🟢 متصل':'🟠 بدون نت'} · {ready?'الأوفلاين جاهز':'جهّز الأوفلاين مرة واحدة'}</span>{count>0&&<a href="/admin/pos" className="font-bold">{count} فاتورة بانتظار المزامنة</a>}<a href="/admin/pos" className="rounded-lg bg-white px-2 py-1">البيع والأكواد</a><button type="button" disabled={busy||!online} onClick={prepare} className="rounded-lg bg-pink-100 px-2 py-1 font-bold disabled:opacity-50">{busy?'جاري التجهيز…':ready?'تحديث نسخة الأوفلاين':'تجهيز بدون نت'}</button>{text&&<span role="status" className="w-full text-[11px]">{text}</span>}</div></div>;
}
