"use client";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

type Product = { id: number; name: string; sku: string };
const escape = (text: string) => text.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function ProductLabelPrinter({ product, close }: { product: Product; close: () => void }) {
  const [width, setWidth] = useState(50), [height, setHeight] = useState(25), [copies, setCopies] = useState(1);
  const [svg, setSvg] = useState(""), [notice, setNotice] = useState("");
  const frame = useRef<HTMLIFrameElement | null>(null);
  useEffect(() => {
    let live = true;
    QRCode.toString(String(product.id), { type: "svg", margin: 4, errorCorrectionLevel: "M" }).then(value => { if (live) setSvg(value.replace("<svg", '<svg width="100%" height="100%"')); }).catch(() => { if (live) setNotice("تعذر تجهيز الكود، أعد فتح الطباعة"); });
    return () => { live = false; frame.current?.remove(); };
  }, [product.id]);
  const valid = Number.isFinite(width) && width >= 20 && width <= 210 && Number.isFinite(height) && height >= 25 && height <= 297 && Number.isInteger(copies) && copies >= 1 && copies <= 100;
  const qrSize = Math.max(1, Math.min(width - 4, height - 2));
  const [exported, setExported] = useState<{key:string;pdf:File;png:File}|null>(null);
  const exportKey = `${product.id}:${width}:${height}:${copies}:${product.name}:${product.sku}:${svg}`;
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
        ctx.drawImage(image, scale, top, qr, qr);
        ctx.fillStyle = "black"; ctx.textAlign = "center"; ctx.direction = "rtl";
        ctx.font = `bold ${Math.round(3 * scale)}px Tahoma, Arial, sans-serif`;
        ctx.textBaseline = "middle";
        const textLeft = qr + 2 * scale, textWidth = canvas.width - textLeft - scale;
        const words = product.name.split(/\s+/), textLines:string[] = []; let line = "";
        for(const word of words){const next=line?`${line} ${word}`:word;if(line&&ctx.measureText(next).width>textWidth){textLines.push(line);line=word;}else line=next;}
        if(line)textLines.push(line);
        const visible=textLines.slice(0,Math.max(1,Math.floor((canvas.height-7*scale)/(3.8*scale))));
        visible.forEach((text,i)=>ctx.fillText(text,textLeft+textWidth/2,canvas.height/2-2*scale+(i-(visible.length-1)/2)*3.8*scale,textWidth));
        ctx.direction = "ltr";
        ctx.font = `bold ${Math.round(2.6 * scale)}px Arial, sans-serif`;
        ctx.fillText(product.sku, textLeft+textWidth/2, canvas.height/2-2*scale+((visible.length-1)/2)*3.8*scale+4*scale, textWidth);
        const pngBlob = await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error("export")),"image/png"));
        const {jsPDF} = await import("jspdf");
        const pdf = new jsPDF({orientation:width>height?"landscape":"portrait",unit:"mm",format:[width,height]});
        const data = canvas.toDataURL("image/png");
        for (let i=0;i<copies;i++) {
          if(i) pdf.addPage([width,height],width>height?"landscape":"portrait");
          pdf.addImage(data,"PNG",0,0,width,height);
        }
        const filename = `product-${product.id}-${width}x${height}mm`;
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
    setNotice("تم طلب حفظ الملصق: الباركود واسم المنتج وSKU.");
  }
  async function share(format: "png" | "pdf" = "png") {
    if(!ready)return;
    const files=[ready[format]];
    try {
      if(navigator.canShare?.({files}) && navigator.share) {
        await navigator.share({files});
        setNotice("أكمل الإرسال من قائمة المشاركة.");
      } else setNotice("المشاركة غير متاحة هنا. بالآيفون افتح الموقع في Safari، أو احفظ صورة الملصق وشاركها من تطبيق الصور.");
    } catch(error) {
      if(error instanceof Error && error.name === "AbortError") return;
      setNotice("تعذر فتح المشاركة. افتح الموقع في Safari أو احفظ الصورة وشاركها من الصور.");
    }
  }
  async function print() {
    if (!valid || !svg) return;
    frame.current?.remove();
    const iframe = document.createElement("iframe");
    iframe.title = "طباعة كود المنتج المحدد";
    iframe.style.cssText = "position:fixed;left:-10000px;top:0;width:1px;height:1px;border:0";
    frame.current = iframe;
    const label = `<section class="label"><div class="qr">${svg}</div><div class="label-text"><b>${escape(product.name)}</b><small dir="ltr">${escape(product.sku)}</small></div></section>`;
    iframe.onload = () => {
      try { iframe.contentWindow?.focus(); iframe.contentWindow?.print(); }
      catch { setNotice("تعذر فتح الطباعة، حاول من متصفح آخر"); }
    };
    iframe.srcdoc = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>كود ${escape(product.name)}</title><style>
      @page { size:${width}mm ${height}mm; margin:0; }
      * { box-sizing:border-box; } html,body{margin:0;padding:0;background:white;color:black;font-family:Tahoma,Arial,sans-serif}
      .label{width:${width}mm;height:${height}mm;padding:1mm;display:flex;align-items:center;justify-content:center;flex-direction:row-reverse;gap:1mm;overflow:hidden;break-after:page;page-break-after:always}
      .label:last-child{break-after:auto;page-break-after:auto}
      .label-text{flex:1;min-width:0;text-align:center;overflow:hidden;max-height:100%;display:flex;flex-direction:column;gap:1mm} b{font-size:9pt;line-height:1.3;overflow-wrap:anywhere}
      .qr,.qr svg{display:block;width:${qrSize}mm;height:${qrSize}mm;flex:none}
      small{font-size:8pt;font-weight:bold;line-height:1.2;direction:ltr;max-width:100%;overflow-wrap:anywhere}
      </style></head><body>${label.repeat(copies)}</body></html>`;
    document.body.appendChild(iframe);
  }
  return <div className="label-print-overlay fixed inset-0 z-[300] overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="حجم ملصق المنتج">
    <div className="label-print-panel mx-auto max-w-lg rounded-2xl bg-white p-5" dir="rtl">
      <div className="flex justify-between gap-3"><h2 className="text-xl font-bold">طباعة كود: {product.name}</h2><button type="button" onClick={close} aria-label="إغلاق">✕</button></div>
      <div className="label-dimensions my-4 grid grid-cols-2 gap-3">
        <label>العرض (ملم)<input type="number" min="20" max="210" step="0.5" className="input" value={width} onChange={e=>setWidth(+e.target.value)}/></label>
        <label>الارتفاع (ملم)<input type="number" min="25" max="297" step="0.5" className="input" value={height} onChange={e=>setHeight(+e.target.value)}/></label>
        <label>عدد النسخ<input type="number" min="1" max="100" className="input" value={copies} onChange={e=>setCopies(+e.target.value)}/></label>
      </div>
      <details className="label-presets"><summary>مقاسات جاهزة أخرى</summary><div className="my-3 flex flex-wrap gap-2">{[[50,25],[30,30],[40,40],[50,30],[50,50],[60,40],[100,50]].map(([w,h])=><button type="button" className="rounded-lg border px-3 py-2" key={`${w}-${h}`} onClick={()=>{setWidth(w);setHeight(h)}}>{w} × {h} ملم</button>)}</div></details>
      {valid && <div className="label-preview my-4 overflow-auto rounded-xl bg-stone-100 p-4"><div dir="ltr" style={{width:`${width}mm`,height:`${height}mm`,padding:"1mm",gap:"1mm",boxSizing:"border-box"}} className="mx-auto flex shrink-0 items-center justify-center overflow-hidden border bg-white text-black"><div style={{width:`${qrSize}mm`,height:`${qrSize}mm`,flexShrink:0}} dangerouslySetInnerHTML={{__html:svg}}/><div style={{flex:1,minWidth:0,overflowWrap:"anywhere",maxHeight:"100%",overflow:"hidden",textAlign:"center"}}><b dir="rtl" style={{fontSize:"9pt",lineHeight:1.3,display:"block"}}>{product.name}</b><small dir="ltr" style={{fontSize:"8pt",fontWeight:"bold",display:"block",marginTop:"1mm"}}>{product.sku}</small></div></div></div>}

      {!valid && <p role="alert">العرض بين 20 و210 ملم، والارتفاع بين 25 و297 ملم، والنسخ من 1 إلى 100.</p>}
      <details className="label-print-help"><summary>إرشادات الطباعة والمشاركة</summary><p className="my-2 text-xs">اختَر نفس قياس الملصق ومقياس 100%، وأوقف رؤوس وتذييلات الصفحة. إذا المشاركة محجوبة بالآيفون افتح الموقع في Safari أو احفظ الملف وشاركه.</p></details>
      {notice && <p role="status">{notice}</p>}
      <div className="label-export-actions my-4 grid gap-2 rounded-xl border bg-stone-50 p-3">
        
        <button type="button" disabled={!ready} onClick={()=>share()} className="btn-soft">مشاركة صورة الملصق</button>
        <button type="button" disabled={!ready} onClick={()=>share("pdf")} className="btn-soft">مشاركة PDF</button><div className="flex flex-wrap gap-2"><button type="button" disabled={!ready} onClick={()=>ready&&download(ready.pdf)} className="btn-soft">حفظ PDF</button><button type="button" disabled={!ready} onClick={()=>ready&&download(ready.png)} className="btn-soft">حفظ صورة الملصق</button></div>
        {!ready&&<small>جاري تجهيز الملصق…</small>}
      </div>
      <button type="button" disabled={!valid || !svg} onClick={print} className="btn-soft">طباعة كود هذا المنتج فقط</button>
    </div>
  </div>;
}
