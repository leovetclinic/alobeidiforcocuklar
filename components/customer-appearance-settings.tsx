"use client";
import {useState} from "react";
import {Sparkles, RotateCcw, Check} from "lucide-react";

export function CustomerAppearanceSettings({settings,onChange}:{settings:Record<string,string>;onChange:(value:Record<string,string>)=>void}) {
  const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const modern=settings.customerAppearance!=="classic";
  async function choose(value:"modern"|"classic") {
    setBusy(true);setMessage("");
    try {
      const response=await fetch("/api/settings",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({customerAppearance:value})});
      if(!response.ok)throw new Error("تعذر حفظ التصميم، حاول مجدداً");
      onChange({...settings,customerAppearance:value});
      setMessage(value==="classic"?"تم إرجاع واجهة الزبون القديمة":"تم تفعيل واجهة الزبون الجديدة");
    }catch(error){setMessage(error instanceof Error?error.message:"تعذر الحفظ");}
    finally{setBusy(false);}
  }
  return <section className="mb-5 rounded-3xl border border-pink-100 bg-gradient-to-l from-pink-50 to-violet-50 p-4">
    <h3 className="flex items-center gap-2 text-lg font-black"><Sparkles size={20}/> تصميم واجهة الزبون</h3>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={()=>choose("modern")} aria-pressed={modern} className="btn-soft disabled:opacity-50"><Sparkles size={18}/> التصميم الجديد {modern&&<Check size={16}/>}</button>
      <button type="button" disabled={busy} onClick={()=>choose("classic")} aria-pressed={!modern} className="btn-soft disabled:opacity-50"><RotateCcw size={18}/> الرجوع للواجهة القديمة {!modern&&<Check size={16}/>}</button>
    </div>
    <p className="mt-3 text-xs leading-6">يتطبق مباشرة لكل الزبائن. المنتجات والبنرات والطلبات تبقى محفوظة.</p>
    <p role="status" className="text-sm font-bold">{busy?"جاري الحفظ…":message}</p>
  </section>;
}
