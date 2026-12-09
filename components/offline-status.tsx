"use client";
import {useEffect} from 'react';
import {offlineStore} from '@/lib/offline-pos';
// Silent migration/sync only. No polling, catalogue downloads, or offline UI.
export function OfflineStatus(){
 useEffect(()=>{
  let live=true,lastAttempt=0;
  const sync=async()=>{if(!live||!navigator.onLine||Date.now()-lastAttempt<15000)return;lastAttempt=Date.now();try{const store=await offlineStore();if(!(await store.pending()).length)return;await store.sync();if(live)window.dispatchEvent(new Event('pos-updated'));}catch{}};
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/pos-sw.js',{scope:'/',type:'module'}).catch(()=>{});
  void sync();window.addEventListener('online',sync);window.addEventListener('focus',sync);
  return()=>{live=false;window.removeEventListener('online',sync);window.removeEventListener('focus',sync);};
 },[]);
 return null;
}
