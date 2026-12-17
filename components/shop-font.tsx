"use client";

import {useEffect, useState} from "react";

const fonts = [
  {value: "auto", label: "تلقائي (الخط الحالي)"},
  {value: "tajawal", label: "Tajawal — تجوّل"},
  {value: "din", label: "DIN Next LT Arabic"},
] as const;
const apply = (value: unknown) => {
  if (value === "tajawal" || value === "din") document.documentElement.dataset.shopFont = value;
  else delete document.documentElement.dataset.shopFont;
};

export function ShopFont() {
  useEffect(() => {
    const controller = new AbortController();
    const load = () => fetch("/api/settings", {cache: "no-store", signal: controller.signal})
      .then(response => response.ok ? response.json() : null)
      .then(settings => { if (settings && !controller.signal.aborted) apply(settings.shopFont); })
      .catch(() => {});
    void load();
    return () => controller.abort();
  }, []);
  return null;
}

export function ShopFontSettings({value, onSaved}: {value?: string; onSaved: (font: string) => void}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function save(font: string) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/settings", {
        method: "PUT", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({shopFont: font}),
      });
      if (!response.ok) throw new Error();
      apply(font);
      onSaved(font);
      setNotice("تم حفظ الخط للمتجر ولوحة المدير.");
    } catch {
      setNotice("تعذّر حفظ الخط. حاول مرة ثانية.");
    } finally {
      setBusy(false);
    }
  }
  return <section className="my-4 rounded-2xl border bg-white p-4">
    <label htmlFor="shop-font-picker" className="mb-2 block font-black">خط المتجر ولوحة المدير</label>
    <div className="flex flex-wrap items-center gap-2">
      <select id="shop-font-picker" className="input max-w-xs" value={value || "auto"} disabled={busy} onChange={event=>void save(event.target.value)}>
        {fonts.map(font=><option key={font.value} value={font.value}>{font.label}</option>)}
      </select>
      <button type="button" className="btn-soft" disabled={busy || !value || value==="auto"} onClick={()=>void save("auto")}>رجوع للتلقائي</button>
    </div>
    <p role="status" className="mt-2 text-sm">{busy ? "جاري حفظ الخط…" : notice}</p>
  </section>;
}
