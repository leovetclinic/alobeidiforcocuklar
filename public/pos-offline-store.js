// Shared by the page and service worker. Acknowledgements and local reservations
// are transactional; retrying a request always retains the original sale ID.
export const DB_NAME = 'alobeidi-pos-offline-v1';
let opened;
function db() {
  return opened ||= new Promise((resolve,reject)=>{
    const r=indexedDB.open(DB_NAME,1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('state');r.result.createObjectStore('sales',{keyPath:'id'});};
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>{opened=null;reject(r.error);};
  });
}
async function transaction(stores,mode,fn){
  const d=await db();return new Promise((resolve,reject)=>{
    const t=d.transaction(stores,mode);let value;
    t.oncomplete=()=>resolve(value);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||new Error('تعذر حفظ البيانات على الجهاز'));
    fn(t,v=>{value=v;});
  });
}
export function state(key){return transaction(['state'],'readonly',(t,done)=>{const r=t.objectStore('state').get(key);r.onsuccess=()=>done(r.result);});}
export function putState(key,value){return transaction(['state'],'readwrite',t=>{t.objectStore('state').put(value,key);});}
export function updateBarcode(productId,barcode){return transaction(['state'],'readwrite',t=>{const store=t.objectStore('state'),r=store.get('catalog');r.onsuccess=()=>{if(r.result)store.put({...r.result,products:r.result.products.map(p=>p.id===productId?{...p,barcode}:p)},'catalog');};});}
export function pending(){return transaction(['sales'],'readonly',(t,done)=>{const r=t.objectStore('sales').getAll();r.onsuccess=()=>done(r.result.sort((a,b)=>a.occurredAt-b.occurredAt));});}
export function reserve(products,sales){const copy=structuredClone(products);for(const sale of sales)for(const item of sale.items)for(const p of copy){const v=p.variants.find(v=>v.id===item.variantId);if(v)v.stock=Math.max(0,v.stock-item.quantity);}return copy;}
export async function catalog(){const [snapshot,sales]=await Promise.all([state('catalog'),pending()]);return snapshot?{...snapshot,products:reserve(snapshot.products,sales)}:null;}
export function enqueue(sale){
  return transaction(['sales','state'],'readwrite',(t,done)=>{
    const store=t.objectStore('sales'),r=store.get(sale.id);
    r.onsuccess=()=>{if(!r.result)store.add({...sale,status:'pending',error:''});if(sale.source!=='camera')t.objectStore('state').delete('draft');done(sale.id);};
  });
}
export function mark(id,error){return transaction(['sales'],'readwrite',t=>{const s=t.objectStore('sales'),r=s.get(id);r.onsuccess=()=>{if(r.result)s.put({...r.result,status:'review',error});};});}
export function acknowledge(id){return transaction(['sales','state'],'readwrite',t=>{
  const sales=t.objectStore('sales'),r=sales.get(id);r.onsuccess=()=>{if(!r.result)return;const sale=r.result,store=t.objectStore('state'),c=store.get('catalog');c.onsuccess=()=>{if(c.result)store.put({...c.result,products:reserve(c.result.products,[sale])},'catalog');sales.delete(id);};};
});}
export async function request(url,options={}){const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000);try{return await fetch(url,{...options,cache:'no-store',signal:abort.signal});}finally{clearTimeout(timer);}}
let running,rerunRequested=false;
export function sync({refresh=false}={}){
  if(running){rerunRequested=true;return running;}
  const work=async()=>{
    if(!refresh&&!(await pending()).length)return {pending:0};
    try{const auth=await request('/api/auth/me').then(r=>r.json());if(!auth.authenticated)return {pending:(await pending()).length,authRequired:true};}catch{return {pending:(await pending()).length,offline:true};}
    let authRequired=false;
    for(const sale of await pending()){
      try{
        const r=await request('/api/pos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:sale.id,occurredAt:sale.occurredAt,items:sale.items})});
        if(r.status===401){authRequired=true;break;}
        const result=await r.json();
        if(r.ok)await acknowledge(sale.id);
        else if(r.status>=400&&r.status<500)await mark(sale.id,result.error||'تحتاج مراجعة المخزون');
        else break;
      }catch{break;}
    }
    // Do not replace a snapshot while an unacknowledged request might already
    // have reached the server; its reservation must not be deducted twice.
    const rest=await pending();
    if(refresh&&!authRequired&&!rest.some(s=>s.status==='pending')){
      try{const r=await request('/api/products?admin=1');if(r.ok){const x=await r.json();await putState('catalog',{products:(x.products||[]).filter(p=>p.active),savedAt:Date.now()});}}catch{}
    }
    return {pending:rest.length,authRequired};
  };
  running=(globalThis.navigator?.locks?globalThis.navigator.locks.request('alobeidi-pos-sync',work):work()).finally(()=>{running=null;if(rerunRequested){rerunRequested=false;queueMicrotask(()=>{void sync();});}});return running;
}
