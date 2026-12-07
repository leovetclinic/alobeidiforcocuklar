"use client";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

type Product = { id: number; name: string; sku: string };
const escape = (text: string) => text.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function ProductLabelPrinter({ product, close }: { product: Product; close: () => void }) {
  const [width, setWidth] = useState(40), [height, setHeight] = useState(40), [copies, setCopies] = useState(1);
  const [svg, setSvg] = useState(""), [notice, setNotice] = useState("");
  const frame = useRef<HTMLIFrameElement | null>(null);
  useEffect(() => {
    let live = true;
    QRCode.toString(`ALB-P${product.id}`, { type: "svg", margin: 4, errorCorrectionLevel: "M" }).then(value => { if (live) setSvg(value.replace("<svg", '<svg width="100%" height="100%"')); }).catch(() => { if (live) setNotice("تعذر تجهيز الكود، أعد فتح الطباعة"); });
    return () => { live = false; frame.current?.remove(); };
  }, [product.id]);
  const valid = Number.isFinite(width) && width >= 20 && width <= 210 && Number.isFinite(height) && height >= 25 && height <= 297 && Number.isInteger(copies) && copies >= 1 && copies <= 100;
  const qrSize = Math.max(1, Math.min(width - 4, height - 13));
  async function print() {
    if (!valid || !svg) return;
    frame.current?.remove();
    const iframe = document.createElement("iframe");
    iframe.title = "طباعة كود المنتج المحدد";
    iframe.style.cssText = "position:fixed;left:-10000px;top:0;width:1px;height:1px;border:0";
    frame.current = iframe;
    const label = `<section class="label"><b>${escape(product.name)}</b><div class="qr">${svg}</div><small>${escape(product.sku)} · ALB-P${product.id}</small></section>`;
    iframe.onload = () => {
      try { iframe.contentWindow?.focus(); iframe.contentWindow?.print(); }
      catch { setNotice("تعذر فتح الطباعة، حاول من متصفح آخر"); }
    };
    iframe.srcdoc = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>كود ${escape(product.name)}</title><style>
      @page { size:${width}mm ${height}mm; margin:0; }
      * { box-sizing:border-box; } html,body{margin:0;padding:0;background:white;color:black;font-family:Tahoma,Arial,sans-serif}
      .label{width:${width}mm;height:${height}mm;padding:2mm;display:flex;align-items:center;justify-content:center;flex-direction:column;overflow:hidden;break-after:page;page-break-after:always}
      .label:last-child{break-after:auto;page-break-after:auto}
      b{font-size:8pt;line-height:1.2;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .qr,.qr svg{display:block;width:${qrSize}mm;height:${qrSize}mm;flex:none}
      small{font-size:6pt;line-height:1.2;direction:ltr;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      </style></head><body>${label.repeat(copies)}</body></html>`;
    document.body.appendChild(iframe);
  }
  return <div className="fixed inset-0 z-[150] overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="حجم ملصق المنتج">
    <div className="mx-auto max-w-lg rounded-2xl bg-white p-5" dir="rtl">
      <div className="flex justify-between gap-3"><h2 className="text-xl font-bold">طباعة كود: {product.name}</h2><button type="button" onClick={close} aria-label="إغلاق">✕</button></div>
      <div className="my-4 grid grid-cols-2 gap-3">
        <label>العرض (ملم)<input type="number" min="20" max="210" step="0.5" className="input" value={width} onChange={e=>setWidth(+e.target.value)}/></label>
        <label>الارتفاع (ملم)<input type="number" min="25" max="297" step="0.5" className="input" value={height} onChange={e=>setHeight(+e.target.value)}/></label>
        <label>عدد النسخ<input type="number" min="1" max="100" className="input" value={copies} onChange={e=>setCopies(+e.target.value)}/></label>
      </div>
      <div className="my-3 flex flex-wrap gap-2">{[[30,30],[40,40],[50,30],[50,50],[60,40]].map(([w,h])=><button type="button" className="rounded-lg border px-3 py-2" key={`${w}-${h}`} onClick={()=>{setWidth(w);setHeight(h)}}>{w} × {h} ملم</button>)}</div>
      {valid && <div className="my-4 overflow-auto rounded-xl bg-stone-100 p-4"><div style={{width:`${width}mm`,height:`${height}mm`,padding:"2mm",boxSizing:"border-box"}} className="mx-auto flex shrink-0 flex-col items-center justify-center overflow-hidden border bg-white text-black"><b style={{fontSize:"8pt",maxWidth:"100%"}} className="truncate">{product.name}</b><div style={{width:`${qrSize}mm`,height:`${qrSize}mm`,flexShrink:0}} dangerouslySetInnerHTML={{__html:svg}}/><small style={{fontSize:"6pt",maxWidth:"100%"}} className="truncate" dir="ltr">{product.sku} · ALB-P{product.id}</small></div></div>}
      {!valid && <p role="alert">العرض بين 20 و210 ملم، والارتفاع بين 25 و297 ملم، والنسخ من 1 إلى 100.</p>}
      <p className="my-3 text-sm">بالطابعة اختَر حجم الورق المطابق، مقياس 100% أو «الحجم الفعلي»، وأوقف رؤوس وتذييلات الصفحة.</p>
      {notice && <p role="status">{notice}</p>}
      <button type="button" disabled={!valid || !svg} onClick={print} className="btn-soft">طباعة كود هذا المنتج فقط</button>
    </div>
  </div>;
}
