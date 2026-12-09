"use client";
import {useEffect} from 'react';
import {offlineStore} from '@/lib/offline-pos';
export function OfflineStatus(){
 useEffect(()=>{
  let live=true,lastAttempt=0,preparing=false;
  const locks='.admin-sidebar,.mobile-header,.admin-search,.dashboard-stats,.mobile-shortcuts,.desktop-shortcuts,.shortcuts-title,.mobile-bottom-nav,.hero-copy,.hero-codes,.offline-summary,.offline-lock,.camera-pos a';
  const style=()=>{const offline=!navigator.onLine;document.documentElement.dataset.posOffline=String(offline);document.querySelectorAll(locks).forEach(e=>{(e as HTMLElement).inert=offline;});};
  const sync=async()=>{style();if(!live||!navigator.onLine||Date.now()-lastAttempt<15000)return;lastAttempt=Date.now();try{const store=await offlineStore();if((await store.pending()).length){await store.sync();if(live)window.dispatchEvent(new Event('pos-updated'));}}catch{}};
  const prepare=async()=>{if(!live||preparing||!navigator.onLine||!('serviceWorker' in navigator))return;preparing=true;try{const store=await offlineStore();if(!await store.catalog())return;await navigator.serviceWorker.register('/pos-sw.js',{scope:'/',type:'module'});const r=await navigator.serviceWorker.ready;r.active?.postMessage({type:'PREPARE_CAMERA'});}catch{}finally{preparing=false;}};
  const idle=()=>{if('requestIdleCallback' in window)(window as any).requestIdleCallback(()=>{void prepare();},{timeout:6000});else setTimeout(()=>{void prepare();},3000);};
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/pos-sw.js',{scope:'/',type:'module'}).then(idle).catch(()=>{});
  const observer=new MutationObserver(style);observer.observe(document.body,{childList:true,subtree:true});style();void sync();
  const reconnect=()=>{void sync();idle();};
  window.addEventListener('online',reconnect);window.addEventListener('offline',style);window.addEventListener('focus',sync);window.addEventListener('camera-offline-ready',idle);
  return()=>{live=false;observer.disconnect();window.removeEventListener('online',reconnect);window.removeEventListener('offline',style);window.removeEventListener('focus',sync);window.removeEventListener('camera-offline-ready',idle);};
 },[]);
 return null;
}
