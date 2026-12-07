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
  const [exported, setExported] = useState<{key:string;pdf:File;png:File}|null>(null);
  const exportKey = `${product.id}:${width}:${height}:${copies}:${svg}`;
  const ready = exported?.key === exportKey ? exported : null;
  useEffect(() => {
    if (!valid || !svg) return;
    let live = true;
    const url = URL.createObjectURL(new Blob([svg], {type:"image/svg+xml"}));
    async function prepare() {
      try {
        const image = new Image(); image.src = url; await image.decode();
        await document.fonts.ready;
        const scale = 300 / 25.4;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext("2d"); if (!ctx) throw Error("canvas");
        ctx.fillStyle = "white"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        const qr = qrSize * scale, top = (canvas.height - qr) / 2;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(image, (canvas.width - qr) / 2, top, qr, qr);
        ctx.fillStyle = "black"; ctx.textAlign = "center"; ctx.direction = "rtl";
        ctx.font = `bold ${Math.round(2.7 * scale)}px Tahoma, Arial, sans-serif`;
        ctx.textBaseline = "bottom";
        ctx.fillText(product.name, canvas.width / 2, top - scale * 0.5, canvas.width - 4 * scale);
        ctx.direction = "ltr"; ctx.font = `${Math.round(2 * scale)}px Arial, sans-serif`;
        ctx.textBaseline = "top";
        ctx.fillText(`${product.sku} · ALB-P${product.id}`, canvas.width / 2, top + qr + scale * 0.5, canvas.width - 4 * scale);
        const pngBlob = await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error("export")),"image/png"));
        const {jsPDF} = await import("jspdf");
        const pdf = new jsPDF({orientation:width>height?"landscape":"portrait",unit:"mm",format:[width,height]});
        const data = canvas.toDataURL("image/png");
        for (let i=0;i<copies;i++) {
          if(i) pdf.addPage([width,height],width>height?"landscape":"portrait");
          pdf.addImage(data,"PNG",0,0,width,height);
        }
        const filename = `ALB-P${product.id}-${width}x${height}mm`;
        if(live) setExported({key:exportKey,pdf:new File([pdf.output("blob")],`${filename}.pdf`,{type:"application/pdf"}),png:new File([pngBlob],`${filename}.png`,{type:"image/png"})});
      } catch { if(live) setNotice("تعذر تجهيز ملف المشاركة. أعد اختيار الحجم وحاول مرة ثانية."); }
      finally { URL.revokeObjectURL(url); }
    }
    prepare();
    return () => {live=false;URL.revokeObjectURL(url);};
  }, [exportKey, valid]);
  function download(file:File) {
    const url=URL.createObjectURL(file),a=document.createElement("a");
    a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    setNotice("تم طلب تنزيل الملف. افتحه من الملفات ثم مشاركة ← HereLabel، أو استورده داخل HereLabel.");
  }
  async function share() {
    if(!ready)return;
    const files=[ready.pdf];
    try {
      if(navigator.canShare?.({files}) && navigator.share) {
        await navigator.share({files});
        setNotice("إذا اخترت HereLabel، أكمل إعداد الطابعة والطباعة من داخله.");
      } else setNotice("المتصفح لا يدعم إرسال الملفات للتطبيقات. نزّل PDF ثم افتحه بواسطة HereLabel.");
    } catch(error) {
      if(error instanceof Error && error.name === "AbortError") return;
      setNotice("تعذر فتح المشاركة. نزّل PDF وافتحه بواسطة HereLabel.");
    }
  }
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
      <div className="my-3 flex flex-wrap gap-2">{[[30,30],[40,40],[50,30],[50,50],[60,40],[100,50]].map(([w,h])=><button type="button" className="rounded-lg border px-3 py-2" key={`${w}-${h}`} onClick={()=>{setWidth(w);setHeight(h)}}>{w} × {h} ملم</button>)}</div>
      {valid && <div className="my-4 overflow-auto rounded-xl bg-stone-100 p-4"><div style={{width:`${width}mm`,height:`${height}mm`,padding:"2mm",boxSizing:"border-box"}} className="mx-auto flex shrink-0 flex-col items-center justify-center overflow-hidden border bg-white text-black"><b style={{fontSize:"8pt",maxWidth:"100%"}} className="truncate">{product.name}</b><div style={{width:`${qrSize}mm`,height:`${qrSize}mm`,flexShrink:0}} dangerouslySetInnerHTML={{__html:svg}}/><small style={{fontSize:"6pt",maxWidth:"100%"}} className="truncate" dir="ltr">{product.sku} · ALB-P{product.id}</small></div></div>}
      {!valid && <p role="alert">العرض بين 20 و210 ملم، والارتفاع بين 25 و297 ملم، والنسخ من 1 إلى 100.</p>}
      <p className="my-3 text-sm">بالطابعة اختَر حجم الورق المطابق، مقياس 100% أو «الحجم الفعلي»، وأوقف رؤوس وتذييلات الصفحة.</p>
      {notice && <p role="status">{notice}</p>}
      <div className="my-4 grid gap-2 rounded-xl border bg-stone-50 p-3">
        <b>الطباعة ببرنامج HereLabel</b>
        <button type="button" disabled={!ready} onClick={share} className="btn-soft">إرسال إلى HereLabel (اختَره من المشاركة)</button>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={!ready} onClick={()=>ready&&download(ready.pdf)} className="btn-soft">تنزيل PDF لـ HereLabel</button><button type="button" disabled={!ready} onClick={()=>ready&&download(ready.png)} className="btn-soft">حفظ صورة الملصق</button></div>
        <small>{ready?"اختَر HereLabel من قائمة المشاركة؛ إذا ما ظهر، نزّل PDF وافتحه من طباعة المستندات داخل البرنامج. عدد النسخ محفوظ بصفحات PDF، والصورة نسخة واحدة.":"جاري تجهيز ملف الملصق بالحجم المحدد..."}</small>
      </div>
      <button type="button" disabled={!valid || !svg} onClick={print} className="btn-soft">طباعة كود هذا المنتج فقط</button>
    </div>
  </div>;
}
