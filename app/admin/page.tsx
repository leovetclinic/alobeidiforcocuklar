"use client";
import {SecuritySettingsPanel} from "@/components/security-center";
import {StoreHoursSettings} from "@/components/store-hours";
import {CatalogBackupSettings} from "@/components/catalog-backup-settings";
import {BarcodeField} from "@/components/barcode-field";
import {ShopFontSettings} from "@/components/shop-font";
import "./access.css";
import {QuantityStepper} from "@/components/quantity-stepper";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ScanBarcode,
  Archive,
  Baby,
  Bell,
  Boxes,
  LayoutDashboard,
  PackagePlus,
  Settings as SettingsIcon,
  LogIn,
  Plus,
  Trash2,
  ImagePlus,
  Eye,
  EyeOff,
  Search,
  ShoppingCart,
  Tags,
  ExternalLink,
  Save,
} from "lucide-react";
import {CustomerAppearanceSettings} from "@/components/customer-appearance-settings";
import {AppearanceSettings} from "@/components/admin-appearance";
const AdminOverview=lazy(()=>import("@/components/admin-overview").then(m=>({default:m.AdminOverview})));
import {offlineStore} from "@/lib/offline-pos";
import {ShopIllustration} from "@/components/shop-illustration";
const POS = lazy(()=>import("@/app/admin/pos/page"));
import { compressProductImage } from "@/lib/compress-image";
type Img = {
  key?: string;
  url?: string;
  imageUrl?: string;
  objectKey?: string;
};
type V = {
  id?: number;
  colorName: string;
  colorHex: string;
  size: string;
  age: string;
  stock: number;
  images: Img[];
  sizeStocks?: Record<string, number>;
  hasSizes?: boolean;
};
type P = {
  id: number;
  name: string;
  sku: string;
  barcode?:string|null;
  categoryId: number | null;
  price: number;
  cost: number;
  oldPrice: number | null;
  gender: string | null;
  active: boolean;
  featured: boolean;
  newArrival: boolean;
  offer: boolean;
  variants: (V & { id: number })[];
};
type Cat = { id: number; name: string; parentId: number | null };
const blank = (): V => ({
  colorName: "",
  colorHex: "#eeb5c3",
  size: "",
  age: "",
  stock: 0,
  images: [],
  sizeStocks: {},
  hasSizes: false,
});
const sizeOptions = ["0-3 شهر","3-6 شهر","6-9 شهر","9-12 شهر","12-18 شهر","18-24 شهر","24-36 شهر"];
const themeDefaults={themeBackground:"#fff9fb",themeText:"#55434c",themePrimary:"#d58fa7",themeSecondary:"#b56d86",themeSoft:"#f8dce6",themeAccent:"#dff0f8",themeBorder:"#eadfd2",themeFooter:"#55434c"};
export default function Admin() {
  const [offline,setOffline]=useState(false);
  const [alertsOpen,setAlertsOpen]=useState(false);
  const [scannerOpen,setScannerOpen]=useState(false);
  const [codesOpen,setCodesOpen]=useState(false);
  const [mobileMenu,setMobileMenu]=useState(false);
  const [auth, setAuth] = useState<boolean | null>(null),
    [tab, setTab] = useState("dashboard"),
    [products, setProducts] = useState<P[]>([]),
    [categories, setCategories] = useState<Cat[]>([]),
    [orders, setOrders] = useState<any[]>([]),
    [variants, setVariants] = useState<V[]>([blank()]),
    [notice, setNotice] = useState(""),
    [saving, setSaving] = useState(false),
    [settings, setSettings] = useState<Record<string, string>>({}),
    [search, setSearch] = useState(""),
    [gender, setGender] = useState(""),
    [color, setColor] = useState(""),
    [age, setAge] = useState("");
  async function restoreOffline(){const store=await offlineStore(),saved=await store.catalog();if(saved){setProducts(saved.products);setSettings(await store.state('dashboard-settings')||{});setAuth(true);setTab('dashboard');setOffline(true);document.documentElement.dataset.posOffline='true';}else{setNotice('افتح الإدارة مرة بالإنترنت حتى تنحفظ واجهة الكاميرا');setAuth(false);}}
  useEffect(()=>{const update=()=>{setOffline(!navigator.onLine);if(!navigator.onLine)setTab('dashboard');};update();window.addEventListener('offline',update);window.addEventListener('online',update);return()=>{window.removeEventListener('offline',update);window.removeEventListener('online',update);};},[]);
  useEffect(() => {
    if(!navigator.onLine){void restoreOffline();return;}
    const requestedTab = new URLSearchParams(window.location.search).get("tab");
    if (["dashboard", "add", "products", "inventory", "settings"].includes(requestedTab || "")) {
      setTab(requestedTab!);
    }
    fetch("/api/settings")
      .then((r) => r.json())
      .then(setSettings).catch(()=>{});
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((x) => {
        setAuth(x.authenticated);
        if (x.authenticated) load().catch(()=>restoreOffline());
      }).catch(()=>restoreOffline());
  }, []);
  async function load() {
    const [p, c, s, o] = await Promise.all([
      fetch("/api/products?admin=1").then((r) => r.json()),
      fetch("/api/categories?admin=1").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
      fetch("/api/orders").then((r) => r.json()),
    ]);
    setProducts(p.products || []);
    setCategories(c.categories || []);
    setSettings(s);
    setOrders(o.orders || []);
    void offlineStore().then(async store=>{if(!(await store.pending()).some((x:any)=>x.status==='pending'))await store.putState('catalog',{products:p.products||[],savedAt:Date.now()});await store.putState('dashboard-settings',s);window.dispatchEvent(new Event('camera-offline-ready'));}).catch(()=>{});
  }
  const [blockedUntil,setBlockedUntil]=useState(0),[loginNow,setLoginNow]=useState(Date.now()),[contactPhone,setContactPhone]=useState("");
  useEffect(()=>{if(!blockedUntil)return;const t=setInterval(()=>setLoginNow(Date.now()),1000);return()=>clearInterval(t)},[blockedUntil]);
  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(blockedUntil>Date.now())return;
    const d = new FormData(e.currentTarget),
      r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          username: d.get("username"),
          password: d.get("password"),
        }),
      });
    if (r.ok) {
      const next = new URLSearchParams(location.search).get("next");
      if (next?.startsWith("/admin/")) location.href = next;
      else { setAuth(true); load(); }
    } else {const x=await r.json();setNotice(x.error);if(r.status===429){setBlockedUntil(Date.now()+Number(x.retryAfter||900)*1000);setLoginNow(Date.now());setContactPhone(x.contactPhone||"");}}
  }
  const pendingUploads = useRef(0);
  const [uploading, setUploading] = useState(false);
  async function upload(i: number, files: FileList | null) {
    const selected = Array.from(files || []);
    if (!selected.length) return;
    pendingUploads.current += 1;
    setUploading(true);
    try {
      for (const original of selected) {
        const file = await compressProductImage(original);
        const body = new FormData();
        body.append("file", file);
        const response = await fetch("/api/upload", { method: "POST", body });
        const img = await response.json();
        if (!response.ok || !img.url) throw new Error(img.error || "تعذر رفع الصورة");
        setVariants((items) => items.map((v, n) => n === i ? { ...v, images: [...v.images, img] } : v));
      }
    } catch (error) {
      setNotice(error instanceof Error ? `${error.message} — أعد اختيار الصور التي لم تظهر قبل الحفظ` : "تعذر رفع الصور، يرجى إعادة المحاولة");
    } finally {
      pendingUploads.current -= 1;
      setUploading(pendingUploads.current > 0);
    }
  }
  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pendingUploads.current || saving) {
      setNotice("يرجى انتظار اكتمال رفع جميع الصور قبل الحفظ");
      return;
    }
    const form = e.currentTarget;
    if(form.querySelector('[name="barcode"]:disabled')){setNotice("أغلق كاميرا الباركود أولاً بعد إكمال القراءة");return;}
    setSaving(true);
    const expandedVariants = variants.flatMap((v) => {
      const sizes = Object.entries(v.sizeStocks || {}).filter(([, stock]) => Number(stock) >= 0);
      return v.hasSizes && sizes.length
        ? sizes.map(([size, stock]) => ({ ...v, size, age: "", stock: Number(stock), sizeStocks: undefined, hasSizes: undefined }))
        : [{ ...v, size: "", age: "", stock: Number(v.stock || 0), sizeStocks: undefined, hasSizes: undefined }];
    });
    const d = new FormData(form),
      r = await fetch("/api/products", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: d.get("name"),
          sku: d.get("sku"),
          barcode:d.get("barcode"),
          categoryId: d.get("categoryId"),
          price: +(d.get("price") || 0),
          cost: +(d.get("cost") || 0),
          oldPrice: +(d.get("oldPrice") || 0) || null,
          gender: d.get("gender"),
          shortDescription: d.get("shortDescription"),
          description: d.get("description"),
          newArrival: !!d.get("newArrival"),
          offer: !!d.get("offer"),
          featured: !!d.get("featured"),
          bestSeller: !!d.get("bestSeller"),
          variants: expandedVariants,
        }),
      });
    setSaving(false);
    const result = await r.json();
    setNotice(r.ok ? "تم حفظ المنتج بنجاح" : result.error || "تعذر حفظ المنتج");
    if (r.ok) {
      form.reset();
      setVariants([blank()]);
      load();
    }
  }
  async function remove(id: number) {
    if (!confirm("هل تريد حذف المنتج نهائياً؟")) return;
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    setNotice("تم حذف المنتج");
    load();
  }
  async function toggle(p: P) {
    await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...p, active: !p.active }),
    });
    load();
  }
  async function stock(productId: number, variantId: number, value: number) {
    await fetch(`/api/products/${productId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "stock", variantId, stock: value }),
    });
    setNotice("تم حفظ المخزون");
    load();
  }
  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(settings),
    });
    setNotice("تم حفظ الإعدادات");
  }
  useEffect(() => {
    if (tab !== "products" || !products.length) return;
    const productId = new URLSearchParams(window.location.search).get("product");
    if (!productId) return;
    window.setTimeout(() => document.getElementById(`product-${productId}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 120);
  }, [tab, products.length]);

  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          (!search || p.name.includes(search) || p.sku.includes(search) || p.barcode?.includes(search)) &&
          (!gender || p.gender === gender) &&
          (!color || p.variants.some((v) => v.colorName === color)) &&
          (!age || p.variants.some((v) => v.age === age)),
      ),
    [products, search, gender, color, age],
  );
  if (auth === null) return <Center>جاري التحميل...</Center>;
  if (!auth)
    return (
      <main dir="rtl" className="admin-access">
        <div className="access-decoration access-decoration-one" aria-hidden="true"><ShopIllustration kind="dress"/></div>
        <div className="access-decoration access-decoration-two" aria-hidden="true"><ShopIllustration kind="box"/></div>
        <form onSubmit={login} className="admin-access-card">
          <a href="/" className="access-store-link"><ExternalLink size={16}/> واجهة الزبون</a>
          <div className="access-brand-mark">{settings.logo?<img src={settings.logo} alt="شعار العبيدي"/>:<Baby size={48}/>}</div>
          <span className="access-eyebrow">العبيدي لأناقة طفلك</span>
          <h1>أهلاً بيك من جديد ✨</h1>
          <p className="access-intro">سجّل دخولك وخلّي يومك مليان مبيعات حلوة</p>
          <label htmlFor="admin-username">اسم المستخدم</label>
          <input id="admin-username" name="username" required autoComplete="username" placeholder="اكتب اسم المستخدم" className="input"/>
          <label htmlFor="admin-password">كلمة المرور</label>
          <input id="admin-password" name="password" required type="password" autoComplete="current-password" placeholder="اكتب كلمة المرور" className="input"/>
          {notice&&<p role="alert" className="access-error">{notice}</p>}
          {blockedUntil>loginNow&&<p role="status">المحاولات موقوفة: {Math.ceil((blockedUntil-loginNow)/1000)} ثانية. {contactPhone&&<a href={`https://wa.me/${contactPhone}`} target="_blank" rel="noopener noreferrer">راسل المدير</a>}</p>}
          <button disabled={blockedUntil>loginNow} className="access-submit"><LogIn size={20}/> دخول لوحة الإدارة</button>
          <small className="access-caption">منتجاتك، مخزونك ومبيعاتك… كلها بمكان واحد ♡</small>
        </form>
      </main>
    );
  const totalStock = products
      .flatMap((p) => p.variants)
      .reduce((s, v) => s + v.stock, 0),
    threshold = +(settings.lowStock || 3),
    lowItems = products
      .flatMap((p) => p.variants.map((v) => ({ p, v })))
      .filter((x) => x.v.stock <= threshold),
    pending = orders.filter(
      (o) => o.status === "pending" && !o.inventoryApplied,
    ),
    shipping = orders.filter((o) => o.status === "shipping"),
    archived = orders.filter((o) => o.status === "delivered"),
    alerts = pending.length + shipping.length + lowItems.length;
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#fff9fb] md:grid md:grid-cols-[260px_1fr]"
    >
      <aside className={`admin-sidebar bg-[#55434c] p-5 text-white ${mobileMenu?"mobile-menu-open":""}`}><button type="button" className="mobile-only mobile-close" onClick={()=>setMobileMenu(false)}>إغلاق القائمة ×</button>
        <div className="flex items-start justify-between">
          <h1 className="flex items-center gap-2 text-xl font-black">
            <Baby /> إدارة العبيدي
          </h1>
          <button type="button" aria-label="فتح التنبيهات والنواقص" onClick={()=>setAlertsOpen(true)} className="relative rounded-full bg-white/10 p-2"><Bell/>{alerts>0&&<b className="absolute -left-2 -top-2 grid size-6 place-items-center rounded-full bg-red-500 text-xs text-white">{alerts}</b>}</button>
        </div>
        <div className="mt-5 grid gap-2">
          <button type="button" className="rounded-xl bg-white/10 p-3 text-right" onClick={async()=>{const r=await fetch("/api/auth/logout",{method:"POST"});if(r.ok)location.replace("/admin");else setNotice("تعذّر تسجيل الخروج، تحقّق من الاتصال")}}>تسجيل خروج</button>
          <a
            href="/"
            target="_blank"
            className="flex gap-2 rounded-xl bg-[#dff0f8] p-3 font-bold text-[#55434c]"
          >
            <ExternalLink /> واجهة الزبون
          </a>
          <a
            href="/admin/sales"
            className="flex gap-2 rounded-xl bg-[#f8dce6] p-3 font-bold text-[#55434c]"
          >
            <ShoppingCart /> المبيعات{" "}
            {pending.length > 0 && <b>({pending.length})</b>}
          </a>
          <a
            href="/admin/sales?view=archive"
            className="flex gap-2 rounded-xl bg-white/10 p-3"
          >
            <Archive /> الأرشيف{" "}
            {archived.length > 0 && <b>({archived.length})</b>}
          </a>
          <a
            href="/admin/categories"
            className="flex gap-2 rounded-xl bg-white/10 p-3"
          >
            <Tags /> الأقسام
          </a>
        </div>
        <a href="/admin/discounts" className="mt-4 flex items-center gap-2 rounded-xl bg-white/15 p-3"><Tags size={22}/> الخصم</a><a href="/admin/pos" className="mt-4 flex gap-2 rounded-xl bg-white/15 p-3"><ShopIllustration kind="scan" size={34}/> بيع المحل وأكواد المنتجات</a>
        <nav className="mt-5 space-y-2">
          {[
            ["dashboard", "الرئيسية", LayoutDashboard],
            ["add", "إضافة منتج", PackagePlus],
            ["products", "المنتجات", Boxes],
            ["inventory", "المخزن", Boxes],
            ["settings", "الإعدادات", SettingsIcon],
          ].map(([id, label, I]: any) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex w-full gap-2 rounded-xl p-3 ${tab === id ? "bg-white/15" : ""}`}
            >
              <span className="modern-only"><ShopIllustration kind={id==='products'?'dress':id==='inventory'?'box':id==='add'?'bag':id==='dashboard'?'chart':'clipboard'} size={32}/></span><span className="classic-only"><I /></span>
              {label}
            </button>
          ))}
        </nav><details className="mt-3"><summary className="cursor-pointer rounded-xl bg-white/15 p-3 font-bold">📊 الإحصائيات والملخص المالي</summary><div className="mt-2 grid gap-2 pr-3"><a className="rounded-xl bg-white/10 p-3" href="/admin/daily">🧾 الفاتورة اليومية</a><a className="rounded-xl bg-white/10 p-3" href="/admin/expenses">💸 المصاريف</a><a className="rounded-xl bg-white/10 p-3" href="/admin/statistics">📈 الإيرادات والإحصائيات</a></div></details>
      </aside>
      {alertsOpen&&<div className="fixed inset-0 z-[300] flex items-start justify-center overflow-y-auto bg-[#43203e]/30 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="التنبيهات والنواقص" onClick={e=>{if(e.target===e.currentTarget)setAlertsOpen(false);}} onKeyDown={e=>{if(e.key==="Escape")setAlertsOpen(false);}}>
<section dir="rtl" className="my-3 w-full max-w-lg overflow-hidden rounded-3xl border border-white bg-[#fff9fc] text-[#55275e] shadow-2xl">
<header className="flex items-center justify-between gap-3 bg-gradient-to-l from-pink-100 to-purple-50 p-4"><div><h2 className="flex items-center gap-2 text-lg font-black"><Bell size={21}/> التنبيهات والنواقص</h2><p className="mt-1 text-xs">{lowItems.length} نقص بالمخزن · {pending.length+shipping.length} تنبيه طلبات</p></div><button autoFocus type="button" aria-label="إغلاق التنبيهات" onClick={()=>setAlertsOpen(false)} className="grid size-9 place-items-center rounded-full bg-white shadow-sm">×</button></header>
<div className="max-h-[70dvh] space-y-2 overflow-y-auto p-3">
{lowItems.length>0&&<h3 className="px-1 text-xs font-bold text-[#926585]">نواقص المخزن</h3>}
{lowItems.map(({p,v})=>{const photo=(v.images||[]).find(i=>i.imageUrl||i.url)||p.variants.flatMap(x=>x.images||[]).find(i=>i.imageUrl||i.url);return <button type="button" key={v.id} onClick={()=>{setSearch(p.name);setTab("inventory");setAlertsOpen(false);setMobileMenu(false);window.scrollTo({top:0});}} className="flex w-full items-center gap-3 rounded-2xl border border-pink-100 bg-white p-2.5 text-right shadow-sm">{photo?<img src={photo.imageUrl||photo.url} alt={p.name} loading="lazy" decoding="async" className="size-12 shrink-0 rounded-xl bg-pink-50 object-cover"/>:<span className="grid size-12 shrink-0 place-items-center rounded-xl bg-pink-50"><Boxes size={24}/></span>}<span className="min-w-0 flex-1"><b className="block text-sm leading-5">{p.name}</b><small className="mt-1 block text-[11px] text-stone-500">{[v.colorName,v.size,v.age].filter(Boolean).join(" · ")||"بدون قياس أو لون"}</small></span><span className={`min-w-14 shrink-0 rounded-xl p-2 text-center ${v.stock===0?"bg-red-50 text-red-700":"bg-amber-50 text-amber-800"}`}><b className="block text-xl leading-6">{v.stock}</b><small className="text-[10px]">{v.stock===0?"نافد":"قطع متبقية"}</small></span></button>;})}
{pending.length+shipping.length>0&&<h3 className="px-1 pt-2 text-xs font-bold text-[#926585]">الطلبات</h3>}
{pending.map(o=><a key={o.id} href={`/admin/sales#order-${o.id}`} className="flex items-center gap-3 rounded-2xl border border-pink-100 bg-white p-3 text-sm"><ShoppingCart size={23} className="shrink-0 text-pink-400"/><span className="flex-1"><b className="block">{o.customerName}</b><small className="text-stone-500">طلب جديد بانتظار الموافقة</small></span><span className="rounded-xl bg-pink-50 px-2 py-1 text-xs">#{o.orderNumber||o.id}</span></a>)}
{shipping.map(o=><a key={"shipping-"+o.id} href={`/admin/sales#order-${o.id}`} className="flex items-center gap-3 rounded-2xl border border-sky-100 bg-white p-3 text-sm"><Boxes size={23} className="shrink-0 text-sky-400"/><span className="flex-1"><b className="block">الطلب {o.orderNumber}</b><small className="text-stone-500">لدى شركة الشحن · تأكيد الوصول</small></span></a>)}
{alerts===0&&<p className="py-10 text-center text-sm">المخزون تمام، ماكو تنبيهات حالياً 🤍</p>}
</div></section></div>}
      {codesOpen&&<div role="dialog" aria-modal="true" aria-label="أكواد المنتجات" className="fixed inset-0 z-[200] overflow-auto bg-[#fff9fb]"><div className="sticky top-0 z-[210] flex justify-between border-b bg-white p-3"><b>أكواد المنتجات</b><button type="button" onClick={()=>setCodesOpen(false)} className="btn-soft">إغلاق والرجوع</button></div><Suspense fallback={<p className="p-4 text-sm">جاري فتح الأكواد…</p>}><POS labelsOnly embedded/></Suspense></div>}
      {scannerOpen&&<div role="dialog" aria-modal="true" aria-label="مسح الباركود وقائمة البيع" className="fixed inset-0 z-[200] overflow-auto bg-[#fff9fb]"><div className="sticky top-0 z-[210] flex justify-between border-b bg-white p-3"><b>مسح الباركود وقائمة البيع</b><button type="button" onClick={()=>{setScannerOpen(false);load();}} className="btn-soft">إغلاق والرجوع</button></div><Suspense fallback={<p className="p-4 text-sm">جاري فتح الكاميرا…</p>}><POS initialScan embedded/></Suspense></div>}
      <header className="mobile-only mobile-header"><button type="button" aria-label="فتح التنبيهات والنواقص" className="mobile-bell" onClick={()=>setAlertsOpen(true)}><Bell size={27}/>{alerts>0&&<b>{alerts}</b>}</button><a href="/" target="_blank" rel="noopener noreferrer" className="mobile-customer-link">واجهة الزبون <ExternalLink size={13}/></a><h1>إدارة العبيدي <Baby size={29}/></h1></header><main className="admin-main min-w-0 p-4 md:p-8"><div className="admin-search modern-only mb-5 flex flex-wrap items-center justify-between gap-3"><label className="flex w-full max-w-md items-center gap-3 rounded-full border border-white bg-white/80 px-5 py-3 shadow-sm"><Search size={20}/><input className="min-w-0 flex-1 bg-transparent outline-none" placeholder="بحث عن منتج…" value={search} onChange={e=>{setSearch(e.target.value);if(e.target.value)setTab('products');}}/></label><span className="rounded-full bg-white px-4 py-2 text-sm shadow-sm">🧸 العبيدي · مدير المتجر</span></div>
        {notice && (
          <div className="mb-5 rounded-xl bg-[#dff0f8] p-3">
            {notice}
            <button onClick={() => setNotice("")} className="float-left">
              ×
            </button>
          </div>
        )}
        {tab === "dashboard" && (
          <>
            <section className="candy-hero relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#55434c] via-[#81576b] to-[#b56d86] p-7 text-white shadow-lg md:p-10">
              <button type="button" onClick={()=>setScannerOpen(true)} aria-label="مسح باركود للبيع" className="hero-scan relative z-10 mb-5 flex flex-col items-center gap-2 rounded-2xl border border-white/30 bg-white/15 p-4 text-white shadow-lg transition hover:bg-white/25 md:absolute md:left-8 md:top-8"><ScanBarcode size={42}/><span className="text-sm font-bold">مسح باركود</span></button><button type="button" onClick={()=>setCodesOpen(true)} className="hero-codes hero-scan relative z-10 mb-5 flex flex-col items-center gap-2 rounded-2xl border border-white/30 bg-white/15 p-4 text-white shadow-lg"><ShopIllustration kind="scan" size={42}/><span className="text-sm font-bold">أكواد المنتجات</span></button><span className="absolute -left-8 -top-12 size-52 rounded-full border-[25px] border-white/10" aria-hidden="true"/>
              <div className="hero-copy"><p className="relative mb-3 text-sm font-bold text-pink-100">العبيدي لأناقة طفلك</p>
              <h2 className="relative text-3xl font-black md:pl-40">أهلاً بيك، يوم جديد ومبيعات جديدة ✨</h2>
              <p className="relative mt-3 text-white/80">منتجاتك، مخزونك وطلباتك… كلها بمكان واحد.</p>
              <button onClick={()=>setTab("add")} className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-[#55434c] shadow"><Plus size={18}/> إضافة منتج جديد</button></div>
            </section>
            <div className="dashboard-stats mt-6 grid gap-4 sm:grid-cols-4">
              <Stat n={products.length} l="المنتجات" />
              <Stat n={totalStock} l="إجمالي المخزون" />
              <Stat n={lowItems.length} l="تنبيهات المخزون" />
              <Stat n={pending.length} l="طلبات تنتظر الموافقة" />
            </div>
            <h3 className="shortcuts-title mb-4 mt-8 text-xl font-black">اختصارات إدارة المتجر</h3><div className="mobile-only mobile-shortcuts"><a href="/admin/sales"><ShopIllustration kind="bag" size={64}/><b>المبيعات</b></a><a href="/admin/sales?view=archive"><ShopIllustration kind="box" size={64}/><b>الأرشيف</b></a><a href="/admin/categories"><Tags size={54}/><b>الأقسام</b></a><a href="/admin/pos"><ShopIllustration kind="scan" size={64}/><b>بيع المحل<br/>وأكواد المنتجات</b></a><a href="/admin/discounts"><Tags size={50}/><b>الخصم</b></a><details className="mobile-finance-menu"><summary><ShopIllustration kind="chart" size={58}/><b>الإيرادات والإحصائيات</b><span aria-hidden="true">⌄</span></summary><div><a href="/admin/daily"><ShopIllustration kind="clipboard" size={38}/><b>الفاتورة اليومية</b></a><a href="/admin/expenses"><ShopIllustration kind="bag" size={38}/><b>المصاريف</b></a><a href="/admin/statistics"><ShopIllustration kind="chart" size={38}/><b>الإيرادات والإحصائيات</b></a></div></details></div>
            <div className="desktop-shortcuts grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <a href="/admin/pos" className="rounded-3xl border border-pink-100 bg-gradient-to-br from-pink-50 to-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"><ShopIllustration kind="scan" size={70}/><b className="mb-2 mt-4 block text-lg">بيع المحل والأكواد</b><p className="text-sm text-stone-500">افتح صفحة البيع واستخدم زر المسح بالكاميرا الموجود داخلها.</p></a>
              <button onClick={()=>setTab("inventory")} className="rounded-3xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white p-6 text-right shadow-sm transition hover:-translate-y-1 hover:shadow-md"><ShopIllustration kind="box" size={70}/><b className="mb-2 mt-4 block text-lg">راجع المخزن</b><p className="text-sm text-stone-500">صور المنتجات والكميات المتوفرة وتحديث المخزون.</p></button>
              <a href="/admin/sales" className="rounded-3xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"><ShopIllustration kind="clipboard" size={70}/><b className="mb-2 mt-4 block text-lg">طلبات ومبيعات</b><p className="text-sm text-stone-500">تابع الطلبات والشحن والمبيعات من مكان واحد.</p></a>
            </div>{!offline?<Suspense fallback={null}><AdminOverview orders={orders}/></Suspense>:<div className="offline-summary grid grid-cols-2 gap-3 mt-5">{["الملخص المالي","حركة المبيعات","الأكثر مبيعاً","أحدث الطلبات"].map(l=><div key={l} className="overview-card"><b>{l}</b><p className="mt-2 text-xs">متاح عند الاتصال بالإنترنت</p></div>)}</div>}
          </>
        )}
        {tab === "add" && (
          <ProductForm
            categories={categories}
            variants={variants}
            setVariants={setVariants}
            upload={upload}
            save={add}
            saving={saving}
            uploading={uploading}
          />
        )}{" "}
        {tab === "products" && (
          <Products
            products={filtered}
            all={products}
            search={search}
            setSearch={setSearch}
            gender={gender}
            setGender={setGender}
            color={color}
            setColor={setColor}
            age={age}
            setAge={setAge}
            toggle={toggle}
            remove={remove}
          />
        )}{" "}
        {tab === "inventory" && (
          <Inventory
            products={filtered}
            search={search}
            setSearch={setSearch}
            stock={stock}
          />
        )}{" "}
        {tab === "settings" && (
          <SettingsForm
            settings={settings}
            setSettings={setSettings}
            save={saveSettings}
          />
        )}
      </main><nav className="mobile-only mobile-bottom-nav" aria-label="التنقل الرئيسي">{[["dashboard","الرئيسية",LayoutDashboard],["products","المنتجات",Baby],["add","إضافة منتج",Plus],["inventory","المخزن",Archive],["settings","الإعدادات",SettingsIcon]].map(([id,label,Icon]:any)=><button type="button" key={id} aria-current={tab===id?"page":undefined} onClick={()=>{setTab(id);setMobileMenu(false);window.scrollTo({top:0,behavior:"smooth"});}}><Icon size={27}/><span>{label}</span></button>)}</nav>
    </div>
  );
}
function ProductForm({
  categories,
  variants,
  setVariants,
  upload,
  save,
  saving,
  uploading,
}: any) {
  return (
    <>
      <h2 className="text-3xl font-black">إضافة منتج</h2>
      <form onSubmit={save} className="product-create-form mt-5 space-y-5">
        <section className="grid gap-4 rounded-3xl bg-white p-5 md:grid-cols-2">
          <Field name="name" label="اسم المنتج *" required />
          <Field name="sku" label="كود المنتج (اختياري — يتولد تلقائياً)" />
          <BarcodeField/>
          <label>
            القسم *
            <select name="categoryId" required className="input">
              <option value="">اختر القسم</option>
              {categories.map((c: Cat) => (
                <option key={c.id} value={c.id}>
                  {c.parentId ? "↳ " : ""}
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            الجنس
            <select name="gender" className="input">
              <option value="">بدون</option>
              <option>بناتي</option>
              <option>ولادي</option>
              <option>مشترك</option>
            </select>
          </label>
          <Field name="price" label="سعر البيع *" type="number" required />
          <div>
            <Field
              name="cost"
              label="سعر الجملة (خاص بالإدارة فقط)"
              type="number"
            />
            <small>
              لا يظهر هذا السعر للزبون ويُستخدم فقط لحساب صافي الربح.
            </small>
          </div>
          <Field name="oldPrice" label="السعر القديم" type="number" />
          <Field name="shortDescription" label="الوصف المختصر" />
          <label className="md:col-span-2">
            الوصف الكامل
            <textarea name="description" className="input min-h-24" />
          </label>
          <div className="md:col-span-2 flex flex-wrap gap-5">
            <Check name="newArrival" label="وصل حديثاً" />
            <Check name="offer" label="عرض" />
            <Check name="featured" label="مميز" />
            <Check name="bestSeller" label="الأكثر طلباً" />
          </div>
        </section>
        <fieldset disabled={saving || uploading} className="min-w-0 rounded-3xl bg-white p-5">
          <div className="flex justify-between">
            <h3 className="text-xl font-black">الألوان والعمر والقياس والصور</h3>
            <button
              type="button"
              onClick={() => setVariants((v: V[]) => [...v, blank()])}
              className="btn-soft"
            >
              <Plus /> إضافة قياس أو لون
            </button>
          </div>
          {variants.map((v: V, i: number) => (
            <div key={i} className="mt-4 rounded-2xl border p-4">
              <div className="grid items-end gap-3 md:grid-cols-[1fr_90px_1fr_auto_auto]">
                <label className="text-sm font-bold">
                  اللون
                  <input
                    value={v.colorName}
                    onChange={(e) => setVariants((a: V[]) => a.map((x, n) => n === i ? { ...x, colorName: e.target.value } : x))}
                    placeholder="مثلاً: سمائي"
                    className="input"
                  />
                </label>
                <input
                  type="color"
                  value={v.colorHex}
                  onChange={(e) => setVariants((a: V[]) => a.map((x, n) => n === i ? { ...x, colorHex: e.target.value } : x))}
                  className="h-12 w-full rounded-xl"
                  aria-label="لون المنتج"
                />
                <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed p-2 text-xs font-bold">
                  {v.images[0] ? <img src={v.images[0].url || v.images[0].imageUrl} className="size-16 rounded-lg object-cover" /> : <span className="grid size-16 place-items-center rounded-lg bg-stone-50"><ImagePlus /></span>}
                  صور هذا اللون (ترفع مرة واحدة)
                  <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => upload(i, e.target.files)} />
                </label>
                <button type="button" onClick={() => setVariants((a: V[]) => [...a, blank()])} className="btn-soft">
                  <Plus /> لون آخر
                </button>
                <button type="button" onClick={() => setVariants((a: V[]) => a.filter((_, n) => n !== i))} className="text-red-600" aria-label="حذف اللون">
                  <Trash2 />
                </button>
              </div>
              <div className="mt-4 rounded-2xl bg-[#fff9fb] p-4">
                <label className="flex items-center gap-3 font-bold">
                  <input
                    type="checkbox"
                    checked={!!v.hasSizes}
                    onChange={(e) => setVariants((a: V[]) => a.map((x, n) => n === i ? { ...x, hasSizes: e.target.checked, sizeStocks: e.target.checked ? (x.sizeStocks || {}) : {} } : x))}
                  />
                  هذا اللون يحتوي قياسات
                </label>
                {v.hasSizes ? (
                  <>
                    <b className="mt-4 block">حددي القياسات المتوفرة لهذا اللون والكمية لكل قياس:</b>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {sizeOptions.map((size) => {
                        const checked = Object.prototype.hasOwnProperty.call(v.sizeStocks || {}, size);
                        return (
                          <label key={size} className={`flex items-center gap-2 rounded-xl border p-3 ${checked ? "border-[#d58fa7] bg-[#fff1f6]" : "bg-white"}`}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => setVariants((a: V[]) => a.map((x, n) => {
                                if (n !== i) return x;
                                const next = { ...(x.sizeStocks || {}) };
                                if (e.target.checked) next[size] = 0;
                                else delete next[size];
                                return { ...x, sizeStocks: next };
                              }))}
                            />
                            <span className="flex-1 font-bold">{size}</span>
                            {checked && (
                              <QuantityStepper value={(v.sizeStocks||{})[size]??0} onChange={value=>setVariants((a:V[])=>a.map((x,n)=>n===i?{...x,sizeStocks:{...(x.sizeStocks||{}),[size]:value}}:x))} label={`كمية ${size}`}/>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <label className="mt-4 block font-bold">
                    العدد المتوفر
                    <QuantityStepper value={v.stock||0} onChange={value=>setVariants((a:V[])=>a.map((x,n)=>n===i?{...x,stock:value}:x))} label="العدد المتوفر لهذا اللون"/>
                  </label>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {v.images.map((img, j) => (
                  <div key={j} className="relative">
                    <img src={img.url || img.imageUrl} className="size-24 rounded-xl object-cover" />
                    <button type="button" onClick={() => setVariants((a: V[]) => a.map((x, n) => n === i ? { ...x, images: x.images.filter((_, k) => k !== j) } : x))} className="absolute -left-1 -top-1 rounded-full bg-red-600 px-2 text-white">×</button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </fieldset>
        <button
          disabled={saving || uploading}
          className="rounded-xl bg-[#d58fa7] px-8 py-3 font-bold text-white"
        >
          {uploading ? "جاري رفع الصور..." : saving ? "جاري الحفظ..." : "حفظ المنتج"}
        </button>
      </form>
    </>
  );
}
function Products({
  products,
  all,
  search,
  setSearch,
  gender,
  setGender,
  color,
  setColor,
  age,
  setAge,
  toggle,
  remove,
}: any) {
  const [visibleCount,setVisibleCount]=useState(40);
  useEffect(()=>{setVisibleCount(40);},[search,gender,color,age]);
  const targetId=typeof window!=="undefined"?Number(new URLSearchParams(window.location.search).get("product")):0;
  const displayCount=Math.max(visibleCount,products.findIndex((p:P)=>p.id===targetId)+1);
  const colors = [
      ...new Set(
        all
          .flatMap((p: P) => p.variants.map((v) => v.colorName))
          .filter(Boolean),
      ),
    ],
    ages = [
      ...new Set(
        all.flatMap((p: P) => p.variants.map((v) => v.age)).filter(Boolean),
      ),
    ];
  return (
    <>
      <h2 className="text-3xl font-black">المنتجات</h2>
      <Filters
        search={search}
        setSearch={setSearch}
        gender={gender}
        setGender={setGender}
        color={color}
        setColor={setColor}
        age={age}
        setAge={setAge}
        colors={colors}
        ages={ages}
      />
      <div className="product-table-wrap mt-5 overflow-x-auto rounded-2xl bg-white">
        <table className="w-full min-w-[850px] text-right">
          <thead>
            <tr>
              <th>#</th>
              <th>الصورة</th>
              <th>SKU</th>
              <th>المنتج</th>
              <th>الجنس</th>
              <th>السعر</th>
              <th>المخزون</th>
              <th>الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {products.slice(0,displayCount).map((p: P, i: number) => (
              <tr id={`product-${p.id}`} key={p.id} className="border-t scroll-mt-6">
                <td data-label="التسلسل">{i + 1}</td>
                <td data-label="الصور">
                  <div className="flex max-w-56 gap-1 overflow-x-auto">
                    {Array.from(new Map(p.variants.flatMap((v) => v.images).map((image) => [image.url || image.imageUrl, image])).values()).slice(0,3).map((image) => (
                      <img key={image.url || image.imageUrl} src={image.url || image.imageUrl} alt={p.name} loading="lazy" decoding="async" className="size-14 shrink-0 rounded-xl object-cover" />
                    ))}
                  </div>
                </td>
                <td data-label="SKU">{p.sku}</td>
                <td data-label="المنتج">
                  <b>{p.name}</b>
                </td>
                <td data-label="الجنس">{p.gender || "—"}</td>
                <td data-label="السعر">{p.price.toLocaleString()} د.ع</td>
                <td data-label="القطع">{p.variants.reduce((s, v) => s + v.stock, 0)}</td>
                <td data-label="الإجراءات">
                  <a
                    href={`/admin/products/${p.id}?returnProduct=${p.id}`}
                    className="ml-3 font-bold text-[#b56d86]"
                  >
                    تعديل
                  </a>
                  <button onClick={() => toggle(p)} className="ml-3">
                    {p.active ? <EyeOff /> : <Eye />}
                  </button>
                  <button onClick={() => remove(p.id)} className="text-red-600">
                    <Trash2 />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>{products.length>displayCount&&<button type="button" className="btn-soft mx-auto mt-4" onClick={()=>setVisibleCount(displayCount+40)}>عرض المزيد ({products.length-displayCount})</button>}
    </>
  );
}
function Inventory({ products, search, setSearch, stock }: any) {
  const [draft, setDraft] = useState<Record<number, number>>({});
  const [visibleCount,setVisibleCount]=useState(40);
  useEffect(()=>{setVisibleCount(40);},[search]);
  const inventoryRows=useMemo(()=>products.flatMap((p:P)=>p.variants.map(v=>({p,v}))),[products]);
  return (
    <>
      <h2 className="text-3xl font-black">المخزن</h2>
      <div className="relative mt-4 max-w-md">
        <Search className="absolute right-3 top-3" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم المنتج"
          className="input pr-11"
        />
      </div>
      <div className="mt-5 space-y-3">
        {inventoryRows.slice(0,visibleCount).map(({p,v}:{p:P;v:V}) => (
            <div
              key={v.id}
              className="inventory-row grid items-center gap-3 rounded-2xl bg-white p-4 md:grid-cols-[1fr_1fr_130px_160px]"
            >
              <div className="inventory-identity flex items-center gap-3">
                {(v.images?.[0]?.imageUrl || v.images?.[0]?.url || p.variants.flatMap(x=>x.images || []).find(x=>x.imageUrl || x.url)?.imageUrl || p.variants.flatMap(x=>x.images || []).find(x=>x.imageUrl || x.url)?.url) ? <img
                  src={v.images?.[0]?.imageUrl || v.images?.[0]?.url || p.variants.flatMap(x=>x.images || []).find(x=>x.imageUrl || x.url)?.imageUrl || p.variants.flatMap(x=>x.images || []).find(x=>x.imageUrl || x.url)?.url}
                  alt={p.name} loading="lazy" className="size-20 shrink-0 rounded-xl border bg-white object-contain"
                /> : <span className="grid size-20 shrink-0 place-items-center rounded-xl bg-stone-100 text-xs">بدون صورة</span>}
                <div><b>{p.name}</b><small className="mt-1 block">المتوفر: <strong>{v.stock}</strong> قطعة</small></div>
              </div>
              <span className="inventory-variant">
                {v.colorName} {v.size && `• ${v.size}`} {v.age && `• ${v.age}`}
              </span>
              <span className="inventory-status">
                {v.stock === 0
                  ? "🔴 نفذت"
                  : v.stock <= 3
                    ? "🟠 قليل"
                    : "🟢 متوفر"}
              </span>
              <div className="inventory-controls flex gap-2">
                <input
                  aria-label={`عدد قطع ${p.name}`} type="number"
                  min="0"
                  value={draft[v.id!] ?? v.stock}
                  onChange={(e) =>
                    setDraft({ ...draft, [v.id!]: +e.target.value })
                  }
                  className="input w-20"
                />
                <button
                  onClick={() => stock(p.id, v.id, draft[v.id!] ?? v.stock)}
                  className="rounded-xl bg-[#dff0f8] p-3"
                  title="حفظ" aria-label={`حفظ مخزون ${p.name}`}
                >
                  <Save />
                </button>
              </div>
            </div>
          ))}
      </div>{inventoryRows.length>visibleCount&&<button type="button" className="btn-soft mx-auto mt-4" onClick={()=>setVisibleCount(visibleCount+40)}>عرض المزيد ({inventoryRows.length-visibleCount})</button>}
    </>
  );
}
function Filters({
  search,
  setSearch,
  gender,
  setGender,
  color,
  setColor,
  age,
  setAge,
  colors,
  ages,
}: any) {
  return (
    <div className="mt-4 grid gap-3 rounded-2xl bg-white p-4 md:grid-cols-4">
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="بحث بالاسم أو SKU"
        className="input"
      />
      <select
        value={gender}
        onChange={(e) => setGender(e.target.value)}
        className="input"
      >
        <option value="">كل الأجناس</option>
        <option>بناتي</option>
        <option>ولادي</option>
        <option>مشترك</option>
      </select>
      <select
        value={color}
        onChange={(e) => setColor(e.target.value)}
        className="input"
      >
        <option value="">كل الألوان</option>
        {colors.map((x: string) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <select
        value={age}
        onChange={(e) => setAge(e.target.value)}
        className="input"
      >
        <option value="">كل الأعمار</option>
        {ages.map((x: string) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </div>
  );
}
function SettingsForm({ settings, setSettings, save }: any) {
  const [introBusy, setIntroBusy] = useState(false);
  const [introNotice, setIntroNotice] = useState("");
  async function saveIntro(value: "modern" | "classic") {
    setIntroBusy(true);
    setIntroNotice("");
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: {"content-type": "application/json"},
        body: JSON.stringify({storeIntroAppearance: value}),
      });
      if (!response.ok) throw new Error();
      setSettings((current: Record<string,string>)=>({...current, storeIntroAppearance: value}));
      setIntroNotice("تم حفظ شكل شاشة الدخول.");
    } catch {
      setIntroNotice("تعذّر حفظ شكل شاشة الدخول.");
    } finally {
      setIntroBusy(false);
    }
  }
  const [passwordMessage,setPasswordMessage]=useState("");
  const [navCategories,setNavCategories]=useState<Cat[]>([]);
  useEffect(()=>{fetch("/api/categories?admin=1").then(r=>r.json()).then(x=>setNavCategories(x.categories||[])).catch(()=>{})},[]);
  const defaultNavItems=[{id:"home",label:"الرئيسية",icon:"⌂",action:"home",active:true},{id:"categories",label:"الأقسام",icon:"☰",action:"categories",active:true},{id:"shop",label:"تسوق الآن",icon:"⌕",action:"products",active:true},{id:"cart",label:"السلة",icon:"🛍",action:"cart",active:true},{id:"tracking",label:"تتبع",icon:"⌖",action:"tracking",active:true}];
  const navItems=useMemo(()=>{try{const x=JSON.parse(settings.bottomNavItems||"[]");return Array.isArray(x)&&x.length?x:defaultNavItems}catch{return defaultNavItems}},[settings.bottomNavItems]);
  const setNavItems=(items:any[])=>setSettings({...settings,bottomNavItems:JSON.stringify(items)});
  const changeNavItem=(id:string,key:string,value:any)=>setNavItems(navItems.map((x:any)=>x.id===id?{...x,[key]:value}:x));
  const moveNavItem=(index:number,dir:number)=>{const target=index+dir;if(target<0||target>=navItems.length)return;const next=[...navItems];[next[index],next[target]]=[next[target],next[index]];setNavItems(next)};

  const [passwordBusy,setPasswordBusy]=useState(false);
  async function changePassword(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setPasswordBusy(true);setPasswordMessage("");
    const form=e.currentTarget,d=new FormData(form);
    const r=await fetch("/api/auth/change-password",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({currentPassword:d.get("currentPassword"),newPassword:d.get("newPassword"),confirmPassword:d.get("confirmPassword")})});
    const x=await r.json();setPasswordMessage(x.message||x.error||"تعذر تغيير كلمة السر");setPasswordBusy(false);if(r.ok)form.reset();
  }
  async function logo(file?: File) {
    if (!file) return;
    const f = new FormData();
    f.append("file", file);
    const r = await fetch("/api/upload", { method: "POST", body: f }),
      x = await r.json();
    if (r.ok) {
      const next = { ...settings, logo: x.url };
      setSettings(next);
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(next),
      });
    }
  }
  const fields = [
    ["storeName", "اسم المتجر"],
    ["phone", "الهاتف"],
    ["whatsapp", "WhatsApp"],
    ["address", "العنوان"],
    ["maps", "Google Maps"],
    ["instagram", "Instagram"],
    ["facebook", "Facebook"],
    ["lowStock", "حد المخزون القليل"],
    ["baghdadDeliveryFee", "أجرة توصيل بغداد (د.ع)"],
    ["provinceDeliveryFee", "أجرة توصيل باقي المحافظات (د.ع)"],
    ["paymentMethodsTitle", "عنوان قسم طرق الدفع في نهاية الموقع"],
    ["paymentMethodsSubtitle", "النص التوضيحي أسفل عنوان طرق الدفع"],
  ];
  return (
    <>
      <details className="mb-4 rounded-2xl border border-violet-100 bg-white p-4">
        <summary className="cursor-pointer py-2 text-lg font-black">المظهر والخطوط</summary>
        <div className="mt-3">
      <AppearanceSettings/>
      <ShopFontSettings value={settings.shopFont} onSaved={font=>setSettings((current: Record<string,string>)=>({...current,shopFont:font}))}/>
      <CustomerAppearanceSettings settings={settings} onChange={setSettings}/>
          <section className="rounded-2xl border p-4">
            <label htmlFor="store-intro-appearance" className="mb-2 block font-black">شاشة دخول المتجر</label>
            <select id="store-intro-appearance" className="input" value={settings.storeIntroAppearance==="classic"?"classic":"modern"} disabled={introBusy} onChange={event=>void saveIntro(event.target.value==="classic"?"classic":"modern")}>
              <option value="modern">التصميم الجديد</option>
              <option value="classic">الرجوع للشكل القديم</option>
            </select>
            <p role="status" className="mt-2 text-sm">{introBusy?"جاري الحفظ…":introNotice}</p>
          </section>
        </div>
      </details>
      <StoreHoursSettings value={settings.storeHours} onSaved={value=>setSettings((current: Record<string,string>)=>({...current,storeHours:value}))}/>
      <CatalogBackupSettings/>
      <SecuritySettingsPanel/>
      <div className="settings-heading flex justify-between">
        <h2 className="text-3xl font-black">الإعدادات</h2>
        <div className="flex gap-2">
          <a href="/admin/banners" className="btn-soft">
            البنرات
          </a>
          <a href="/admin/categories" className="btn-soft">
            الأقسام
          </a>
          <a href="/admin/effects" className="btn-soft">
            المؤثرات الموسمية
          </a>
          <a href="/admin/payments" className="btn-soft">
            طرق الدفع
          </a>
        </div>
      </div>
      <form
        onSubmit={save}
        className="store-settings-form mt-5 grid gap-4 rounded-3xl bg-white p-5 md:grid-cols-2"
      >
        <div className="flex items-center gap-4 md:col-span-2">
          {settings.logo ? (
            <img
              src={settings.logo}
              className="size-24 rounded-full object-cover"
            />
          ) : (
            <Baby />
          )}
          <label className="cursor-pointer rounded-xl border-2 border-dashed p-4">
            <ImagePlus className="inline" /> تغيير الشعار
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => logo(e.target.files?.[0])}
            />
          </label>
        </div>
        {fields.map(([k, l]) => (
          <label key={k}>
            {l}
            <input
              value={settings[k] || ""}
              onChange={(e) =>
                setSettings({ ...settings, [k]: e.target.value })
              }
              className="input"
            />
          </label>
        ))}
        <section className="rounded-2xl bg-[#fff9fb] p-4 md:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl font-black">ألوان الموقع</h3><p className="text-sm text-stone-500">غيّر الألوان وشاهدها بالواجهة بعد الحفظ.</p></div><button type="button" onClick={()=>setSettings({...settings,...themeDefaults})} className="rounded-xl border bg-white px-4 py-2 font-bold">إرجاع الألوان الافتراضية</button></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[["themeBackground","خلفية الموقع"],["themeText","لون الكتابة"],["themePrimary","اللون الرئيسي والأزرار"],["themeSecondary","لون العناوين الثانوية"],["themeSoft","اللون الناعم الأول"],["themeAccent","اللون الناعم الثاني"],["themeBorder","لون الحدود"],["themeFooter","لون نهاية الموقع"]].map(([k,l])=><label key={k}>{l}<input type="color" value={settings[k]||themeDefaults[k as keyof typeof themeDefaults]} onChange={e=>setSettings({...settings,[k]:e.target.value})} className="input h-12"/></label>)}</div>
        </section>
        <label className="md:col-span-2">
          دليل المقاسات (كل سطر: المقاس | الفئة العمرية | الوزن)
          <textarea
            className="input min-h-72 font-mono text-sm"
            value={settings.sizeGuide || ""}
            onChange={(e) => setSettings({ ...settings, sizeGuide: e.target.value })}
            placeholder="0-3 أشهر | حديث ولادة | 3 إلى 4.5 كيلو"
          />
          <small>تقدر تعدّل أي سطر، تمسحه، أو تضيف سطراً جديداً بنفس ترتيب الفواصل.</small>
        </label>
        <label className="md:col-span-2">
          نص حقوق النشر
          <input className="input" value={settings.copyright || ""} onChange={(e)=>setSettings({...settings,copyright:e.target.value})}/>
        </label>
        <label className="md:col-span-2">
          شروط الشحن التي تظهر بنهاية الطلب
          <textarea
            className="input min-h-36"
            value={settings.shippingTerms || ""}
            onChange={(e) => setSettings({ ...settings, shippingTerms: e.target.value })}
          />
        </label>
        <section className="rounded-2xl bg-[#fff9fb] p-4 md:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl font-black">الشريط الثابت أسفل الهاتف</h3><p className="text-sm text-stone-500">عدّل الاسم والأيقونة والوظيفة، أو أضف زراً يفتح قسماً معيناً.</p></div><button type="button" onClick={()=>setNavItems([...navItems,{id:"nav-"+Date.now(),label:"زر جديد",icon:"⭐",action:"category",target:"",active:true}])} className="btn-soft"><Plus/> إضافة زر</button></div>
          <div className="space-y-3">{navItems.map((item:any,index:number)=><div key={item.id} className="grid items-end gap-3 rounded-2xl border bg-white p-3 md:grid-cols-6">
            <label>الاسم<input className="input" value={item.label||""} onChange={e=>changeNavItem(item.id,"label",e.target.value)}/></label>
            <label>الأيقونة أو الإيموجي<input className="input text-xl" value={item.icon||""} onChange={e=>changeNavItem(item.id,"icon",e.target.value)} placeholder="⭐"/></label>
            <label>وظيفة الزر<select className="input" value={item.action||"category"} onChange={e=>changeNavItem(item.id,"action",e.target.value)}><option value="home">بداية الصفحة</option><option value="categories">أقسام الواجهة</option><option value="products">كل المنتجات</option><option value="cart">السلة</option><option value="tracking">تتبع الطلب</option><option value="category">قسم معين</option></select></label>
            {item.action==="category"?<label>اختر القسم<select className="input" value={item.target||""} onChange={e=>changeNavItem(item.id,"target",e.target.value)}><option value="">اختر القسم</option>{navCategories.filter(x=>!x.parentId).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>:<span/>}
            <label className="flex items-center gap-2 pb-3"><input type="checkbox" checked={item.active!==false} onChange={e=>changeNavItem(item.id,"active",e.target.checked)}/> ظاهر</label>
            <div className="flex gap-1"><button type="button" onClick={()=>moveNavItem(index,-1)} className="rounded-xl border px-3 py-2">↑</button><button type="button" onClick={()=>moveNavItem(index,1)} className="rounded-xl border px-3 py-2">↓</button><button type="button" onClick={()=>setNavItems(navItems.filter((x:any)=>x.id!==item.id))} className="rounded-xl bg-red-50 px-3 py-2 text-red-600"><Trash2 size={18}/></button></div>
          </div>)}</div>
          <button type="button" onClick={()=>setNavItems(defaultNavItems)} className="mt-3 rounded-xl border bg-white px-4 py-2 font-bold">إرجاع الشريط الافتراضي</button>
        </section>
        <button className="rounded-xl bg-[#d58fa7] py-3 font-bold text-white md:col-span-2">
          حفظ الإعدادات
        </button>
      </form>
      <form onSubmit={changePassword} className="mt-5 grid gap-4 rounded-3xl bg-white p-5 md:grid-cols-3">
        <div className="md:col-span-3"><h3 className="text-xl font-black">تغيير كلمة سر المدير</h3><p className="mt-1 text-sm text-stone-500">اكتب كلمة السر الحالية، وبعدها اختر كلمة سر جديدة خاصة بك.</p></div>
        <label>كلمة السر الحالية<input name="currentPassword" type="password" required className="input" autoComplete="current-password" /></label>
        <label>كلمة السر الجديدة<input name="newPassword" type="password" required minLength={8} className="input" autoComplete="new-password" /></label>
        <label>تأكيد كلمة السر<input name="confirmPassword" type="password" required minLength={8} className="input" autoComplete="new-password" /></label>
        {passwordMessage&&<p className="md:col-span-3 rounded-xl bg-[#fff3f6] p-3 font-bold">{passwordMessage}</p>}
        <button disabled={passwordBusy} className="rounded-xl bg-[#6c8f80] py-3 font-bold text-white md:col-span-3 disabled:opacity-60">{passwordBusy?"جاري التغيير...":"تغيير كلمة السر"}</button>
      </form>
    </>
  );
}
function Field(p: any) {
  return (
    <label>
      {p.label}
      <input
        {...p}
        label={undefined}
        min={p.type === "number" ? 0 : undefined}
        className="input"
      />
    </label>
  );
}
function Check({ name, label }: any) {
  return (
    <label>
      <input type="checkbox" name={name} /> {label}
    </label>
  );
}
function Stat({ n, l }: { n: number; l: string }) {
  return (
    <div className="candy-stat relative overflow-hidden rounded-3xl border border-white bg-gradient-to-br from-white to-[#f8dce6]/40 p-6 shadow-[0_8px_30px_-15px_rgba(85,67,76,0.3)]">
      <span className="stat-illustration modern-only"><ShopIllustration kind={l==='المنتجات'?'dress':l==='طلبات تنتظر الموافقة'?'clipboard':'box'} size={76} alert={l==='تنبيهات المخزون'}/></span><span className="mb-4 block h-1 w-8 rounded-full bg-[#d58fa7]"/>
      <b className="text-4xl font-black">{n}</b>
      <p>{l}</p>
    </div>
  );
}
function Center({ children }: { children: React.ReactNode }) {
  return (
    <div dir="rtl" className="grid min-h-screen place-items-center">
      {children}
    </div>
  );
}

