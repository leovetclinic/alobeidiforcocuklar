"use client";
import {StoreHoursBanner,StoreHoursDialog} from "@/components/store-hours";
import {variantColorKey} from "@/lib/variant-color-key";
import "@/components/storefront-candy.css";
import {BabyParade} from "@/components/baby-parade";
import {ShopIllustration} from "@/components/shop-illustration";
import {BannerMedia} from "@/components/banner-media";
import {QuantityStepper} from "@/components/quantity-stepper";
import { useEffect, useMemo, useState } from "react";
import {
  Baby,
  Sparkles,
  ChevronRight,
  Trash2,
  UserRound,
  Phone,
  NotebookPen,
  CreditCard,
  Clock3,
  PackageCheck,
  ScanLine,
  ArrowLeft,
  SlidersHorizontal,
  Home,
  LayoutGrid,
  Tags,
  Ruler,
  Heart,
  Search,
  ShoppingBag,
  ShoppingCart,
  MapPin,
  MessageCircle,
  Plus,
  Minus,
  X,
  Menu,
  ChevronLeft,
  PackageSearch,
  Truck,
  CheckCircle2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SeasonalEffects, type SeasonalEffect } from "@/components/seasonal-effects";
type Image = { imageUrl: string };
type Variant = {
  id: number;
  colorName: string | null;
  colorHex: string | null;
  size: string | null;
  age: string | null;
  stock: number;
  images: Image[];
};
type Product = {
  id: number;
  name: string;
  sku: string;
  categoryId: number | null;
  shortDescription: string | null;
  description: string | null;
  price: number;
  oldPrice: number | null;
  discountPercent?: number;
  gender: string | null;
  offer: boolean;
  newArrival: boolean;
  featured: boolean;
  variants: Variant[];
};
type Category = {
  id: number;
  name: string;
  icon: string;
  imageUrl?: string | null;
  displayShape?: string | null;
  displayMode?: string | null;
  parentId: number | null;
};
type Banner = {
  id: number;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  buttonText: string | null;
  buttonLink: string | null;
  style?: Partial<BannerStyle> | null;
};
type BannerStyle = {
  mediaType:string;
  videoUrl:string;
  imageWidth: string;
  imageAspect: string;
  imagePosition: string;
  titleSize: string;
  subtitleSize: string;
  textAlign: string;
  background: string;
  buttonBg: string;
  buttonColor: string;
  secondButtonBg: string;
  secondButtonColor: string;
  buttonRadius: string;
  animation: string;
  showStats: boolean;
  badgeText: string;
  secondButtonText: string;
  secondButtonLink: string;
  stat1Value: string;
  stat1Label: string;
  stat2Value: string;
  stat2Label: string;
  stat3Value: string;
  stat3Label: string;
};
const defaultBannerStyle: BannerStyle = {mediaType:"image",videoUrl:"",imageWidth:"46",imageAspect:"portrait",imagePosition:"left",titleSize:"48",subtitleSize:"18",textAlign:"right",background:"#fff8f4",buttonBg:"#a9bb9d",buttonColor:"#ffffff",secondButtonBg:"#fff0ef",secondButtonColor:"#c47f84",buttonRadius:"999",animation:"slide-up",showStats:true,badgeText:"متجر ملابس الأطفال",secondButtonText:"اكتشف الأقسام",secondButtonLink:"#categories",stat1Value:"12-48",stat1Label:"ساعة للتوصيل",stat2Value:"تلقائي",stat2Label:"منتج متنوع",stat3Value:"تلقائي",stat3Label:"توصيل بغداد"};
type Cart = { product: Product; variant: Variant; qty: number };
type PaymentMethod={id:number;name:string;logoUrl:string|null;active:boolean;sortOrder:number;actionType:string;whatsappMessage:string|null;directUrl:string|null};
type BottomNavItem={id:string;label:string;icon:string;action:"home"|"categories"|"products"|"cart"|"tracking"|"category";target?:string;active?:boolean};
const defaultBottomNavItems:BottomNavItem[]=[{id:"home",label:"الرئيسية",icon:"⌂",action:"home",active:true},{id:"categories",label:"الأقسام",icon:"☰",action:"categories",active:true},{id:"shop",label:"تسوق الآن",icon:"⌕",action:"products",active:true},{id:"cart",label:"السلة",icon:"🛍",action:"cart",active:true},{id:"tracking",label:"تتبع",icon:"⌖",action:"tracking",active:true}];
const money = (n: number) => `${n.toLocaleString("en-US")} د.ع`;
const governorates = ["بغداد","البصرة","نينوى","أربيل","السليمانية","دهوك","كركوك","الأنبار","صلاح الدين","ديالى","واسط","بابل","كربلاء","النجف","القادسية","المثنى","ذي قار","ميسان"];
const sizeOptions = ["0-3 شهر","3-6 شهر","6-9 شهر","9-12 شهر","12-18 شهر","18-24 شهر","24-36 شهر"];
function CustomerNavIcon({action}:{action:string}){if(action==="cart")return <ShoppingCart size={25} strokeWidth={1.8}/>;const Icon=action==="home"?Home:action==="categories"||action==="category"?LayoutGrid:action==="cart"?ShoppingBag:action==="tracking"?Truck:Search;return <Icon size={23} strokeWidth={1.8}/>;}
function InstagramIcon(){return <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>}
function FacebookIcon(){return <svg viewBox="0 0 24 24" width="25" height="25" fill="currentColor"><path d="M14 8h3V4h-3c-3.3 0-5 2-5 5v2H6v4h3v9h4v-9h3.5l.5-4h-4V9c0-.7.3-1 1-1Z"/></svg>}
function ProductImage({
  src,
  name,
  className,
}: {
  src?: string;
  name: string;
  className?: string;
}) {
  return src ? (
    <img src={src} alt={name} className={className} loading="lazy" decoding="async" />
  ) : (
    <div
      className={`${className} grid place-items-center bg-gradient-to-br from-[#f8dce6] to-[#dff0f8]`}
    >
      <Baby className="text-[#b7748b]" size={46} />
    </div>
  );
}
export default function Storefront({classicIntro = false}: {classicIntro?: boolean}) {
  const [visibleCount,setVisibleCount]=useState(24);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [quantities,setQuantities]=useState<Record<number,number>>({});
  const [products, setProducts] = useState<Product[]>([]),
    [categories, setCategories] = useState<Category[]>([]),
    [banners, setBanners] = useState<Banner[]>([]),
    [store, setStore] = useState<Record<string, string>>({}),
    [cart, setCart] = useState<Cart[]>([]),
    [selected, setSelected] = useState<Record<number, number>>({}),
    [query, setQuery] = useState(""),
    [filterGender, setFilterGender] = useState(""),
    [filterColor, setFilterColor] = useState(""),
    [filterSize, setFilterSize] = useState(""),
    [sortBy, setSortBy] = useState("new"),
    [category, setCategory] = useState<number | null>(null),
    [mode, setMode] = useState<"all" | "offers" | "new">("all"),
    [detail, setDetail] = useState<Product | null>(null),
    [banner, setBanner] = useState(0),
    [bannerTouch, setBannerTouch] = useState<number | null>(null),
    [recentlyAdded, setRecentlyAdded] = useState<number | null>(null),
    [cartPulse, setCartPulse] = useState(false),
    [sizeGuideOpen, setSizeGuideOpen] = useState(false),
    [mobileMenuOpen, setMobileMenuOpen] = useState(false),
    [bottomActive, setBottomActive] = useState(""),
    [menuCategoriesOpen, setMenuCategoriesOpen] = useState(false),
    [hoursOpen, setHoursOpen] = useState(false),
    [homeCategoriesOpen, setHomeCategoriesOpen] = useState(false),
    [effects, setEffects] = useState<SeasonalEffect[]>([]),
    [effectsDisabled, setEffectsDisabled] = useState(false),
    [payments, setPayments] = useState<PaymentMethod[]>([]),
    [purchaseFocused, setPurchaseFocused] = useState(false),
    [loading, setLoading] = useState(true);
  const [categoriesFailed, setCategoriesFailed] = useState(false);
  useEffect(() => {
    fetch("/api/categories", { cache: "no-store" }).then((r) => {
      if (!r.ok) throw new Error("Categories unavailable");
      return r.json();
    }).then((c) => setCategories(c.categories || [])).catch(() => setCategoriesFailed(true));
    Promise.all([
      fetch("/api/products").then((r) => r.json()),
      fetch("/api/banners").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
      fetch("/api/seasonal-effects").then((r) => r.json()),
      fetch("/api/payment-methods").then((r) => r.json()),
    ]).then(([p, b, s, e, pm]) => {
      setProducts(p.products || []);
      setCart(cart=>cart.map(item=>{const current=(p.products||[]).find((x:Product)=>x.id===item.product.id);return current?{...item,product:current}:item;}));
      setBanners(b.banners || []);
      setStore(s);
      setEffects(e.effects || []);
      setEffectsDisabled(!!e.disabled);
      setPayments((pm.methods || []).filter((x:PaymentMethod)=>x.active));
    }).catch(() => {}).finally(() => setLoading(false));
    const saved = localStorage.getItem("alobeidi_cart");
    if (saved) setCart(JSON.parse(saved));
  }, []);
  useEffect(()=>{
    if(loading)return;
    const nodes=Array.from(document.querySelectorAll<HTMLElement>("#home > section:not(#categories), #products article"));
    nodes.forEach((node,index)=>{node.classList.add("scroll-reveal");node.style.setProperty("--reveal-delay",`${(index%5)*70}ms`)});
    const observer=new IntersectionObserver((entries)=>entries.forEach(entry=>entry.target.classList.toggle("is-visible",entry.isIntersecting)),{threshold:.1,rootMargin:"0px 0px -5% 0px"});
    nodes.forEach(node=>observer.observe(node));
    return()=>observer.disconnect();
  },[loading,products.length,categories.length,mode,category]);
  useEffect(() => {
    localStorage.setItem("alobeidi_cart", JSON.stringify(cart));
  }, [cart]);
  useEffect(()=>{
    const cartSection=document.getElementById("cart");if(!cartSection)return;
    const observer=new IntersectionObserver(([entry])=>setPurchaseFocused(entry.isIntersecting),{threshold:.08});
    observer.observe(cartSection);return()=>observer.disconnect();
  },[loading]);
  const shown = useMemo(() => {
    const categoryIds = category
      ? [
          category,
          ...categories.filter((c) => c.parentId === category).map((c) => c.id),
        ]
      : [];
    const result = products.filter(
      (p) =>
        (!query ||
          p.name.includes(query) ||
          p.sku?.includes(query) ||
          p.variants.some((v) =>
            [v.colorName, v.size, v.age].some((x) => x?.includes(query)),
          )) &&
        (!category || categoryIds.includes(p.categoryId || 0)) &&
        (!filterGender || p.gender === filterGender) &&
        (!filterColor || p.variants.some((v) => v.colorName === filterColor)) &&
        (!filterSize || p.variants.some((v) => (v.size || v.age) === filterSize)) &&
        (mode !== "offers" || p.offer) &&
        (mode !== "new" || p.newArrival),
    );
    return [...result].sort((a,b)=>sortBy==="name"?a.name.localeCompare(b.name,"ar"):sortBy==="price-low"?a.price-b.price:sortBy==="price-high"?b.price-a.price:b.id-a.id);
  }, [products, categories, query, category, mode, filterGender, filterColor, filterSize, sortBy]);
  const colors=useMemo(()=>Array.from(new Set(products.flatMap(p=>p.variants.map(v=>v.colorName).filter(Boolean) as string[]))),[products]);
  const sizes=useMemo(()=>Array.from(new Set([...sizeOptions,...products.flatMap(p=>p.variants.map(v=>v.size||v.age).filter(Boolean) as string[])])),[products]);
  const bottomNavItems=useMemo<BottomNavItem[]>(()=>{try{const parsed=JSON.parse(store.bottomNavItems||"[]");return Array.isArray(parsed)&&parsed.length?parsed.filter((x:BottomNavItem)=>x.active!==false):defaultBottomNavItems}catch{return defaultBottomNavItems}},[store.bottomNavItems]);
  const candy=store.customerAppearance!=="classic";
  useEffect(()=>setVisibleCount(24),[query,category,mode,filterGender,filterColor,filterSize,sortBy]);
  const suggestions = query ? shown.slice(0, 5) : [];
  const total = cart.reduce((s, x) => s + x.product.price * x.qty, 0);
  const sizeGuideRows=(store.sizeGuide||"").split("\n").map(line=>line.split("|").map(x=>x.trim())).filter(row=>row[0]);
  const activeBanner=banners[banner];
  const bannerStyle:BannerStyle={...defaultBannerStyle,...(activeBanner?.style||{})};
  const choose = (p: Product) =>
    p.variants.find(
      (v) =>
        v.id === (selected[p.id] ?? p.variants.find((x) => x.stock > 0)?.id),
    ) ?? p.variants[0];
  function add(p: Product, v: Variant, quantity=1) {
    if (!v || v.stock < 1) return;
    setCart((c) => {
      const i = c.findIndex((x) => x.variant.id === v.id);
      return i < 0
        ? [...c, { product: p, variant: v, qty: Math.min(v.stock, Math.max(1,quantity)) }]
        : c.map((x, n) =>
            n === i ? { ...x, product:p,variant:v,qty: Math.min(v.stock, x.qty + Math.max(1,quantity)) } : x,
          );
    });
    setRecentlyAdded(v.id);
    setCartPulse(true);
    setTimeout(()=>setRecentlyAdded(null),1400);
    setTimeout(()=>setCartPulse(false),550);
  }
  function scrollToSection(id: string, delay = 100) {
    window.setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      const element = document.getElementById(id);
      if (!element) return;
      const header = document.querySelector<HTMLElement>("[data-store-header]");
      const top = element.getBoundingClientRect().top + window.scrollY - (header?.offsetHeight || 0) - 12;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    })), delay);
  }
  function filterCategory(id: number) {
    setCategory(id);
    setMode("all");
    scrollToSection("products");
  }
  function resetProductFilters() {
    setQuery("");
    setFilterGender("");
    setFilterColor("");
    setFilterSize("");
  }
  function go(m: "all" | "offers" | "new") {
    setMode(m);
    setCategory(null);
    if (m === "all") resetProductFilters();
    scrollToSection("products", 50);
  }
  function home() {
    setMode("all");
    setCategory(null);
    resetProductFilters();
    window.setTimeout(() => window.scrollTo({ top: 0, left: 0, behavior: "smooth" }), 50);
  }
  function useBottomItem(item: BottomNavItem) {
    setBottomActive(item.id);
    if(item.action==="home") return home();
    if(item.action==="categories") return scrollToSection("categories",0);
    if(item.action==="products") return go("all");
    if(item.action==="cart") return scrollToSection("cart",0);
    if(item.action==="tracking") return scrollToSection("track-order",0);
    if(item.action==="category"&&item.target) return filterCategory(+item.target);
  }
  if (loading && !classicIntro) return <div dir="rtl" role="status" className="fixed inset-0 z-[200] grid place-items-center bg-gradient-to-br from-[#fce6f0] via-[#fff9fb] to-[#eaddfb] px-6 text-center text-[#592e60]"><div className="w-full max-w-sm rounded-[2rem] border-2 border-white bg-white/75 px-6 py-9 shadow-xl"><img src="/favicon.jpg" alt="" className="mx-auto size-24 rounded-full border-4 border-white object-cover shadow-md"/><p className="mt-5 text-xl font-black">العبيدي لأناقة طفلك</p><p className="mt-2 text-sm">لحظات ونفتح لك المتجر</p><div aria-hidden="true" className="mt-5 flex justify-center gap-2"><span className="size-2.5 rounded-full bg-[#be78c4] motion-safe:animate-bounce"/><span className="size-2.5 rounded-full bg-[#d193b0] motion-safe:animate-bounce [animation-delay:120ms]"/><span className="size-2.5 rounded-full bg-[#9ebac7] motion-safe:animate-bounce [animation-delay:240ms]"/></div></div></div>;
  if (loading) return <div dir="rtl" className="fixed inset-0 z-[200] grid place-items-center overflow-hidden bg-[#fff9f6] px-6 text-center text-[#65585b]"><div className="mx-auto w-full max-w-sm"><img src="/favicon.jpg" className="mx-auto size-28 rounded-full border-4 border-white object-cover shadow-lg sm:size-32" alt="شعار العبيدي لأناقة طفلك"/><b className="mt-5 block text-xl tracking-[.18em] sm:text-2xl">ALOBEIDI</b><div className="my-4 flex justify-center gap-3"><i className="size-3 animate-bounce rounded-full bg-[#c9d9bd]"/><i className="size-3 animate-bounce rounded-full bg-[#b7dbea] [animation-delay:150ms]"/><i className="size-3 animate-bounce rounded-full bg-[#e8b7c5] [animation-delay:300ms]"/></div><p className="mx-auto max-w-xs text-base font-bold leading-8 sm:text-lg">نجهز لك المتجر بلمسة ناعمة وسريعة.. يرجى الانتظار لطفاً</p></div></div>;
  return (
    <div
      dir="rtl"
      className={`store-theme ${candy?"store-candy":"store-classic"} min-h-screen pb-24 md:pb-0`}
      style={{"--site-bg":store.themeBackground||"#fff9fb","--site-text":store.themeText||"#55434c","--site-primary":store.themePrimary||"#d58fa7","--site-secondary":store.themeSecondary||"#b56d86","--site-soft":store.themeSoft||"#f8dce6","--site-accent":store.themeAccent||"#dff0f8","--site-border":store.themeBorder||"#eadfd2","--site-footer":store.themeFooter||"#55434c",background:store.themeBackground||"#fff9fb",color:store.themeText||"#55434c"} as React.CSSProperties}
    >
      <SeasonalEffects effects={effects} disabled={effectsDisabled} suppress={purchaseFocused}/>
      <header data-store-header className="customer-header sticky top-0 z-40 border-b border-[#f0dce4] bg-[#fff9fb]/95 backdrop-blur">
        <div className="customer-header-row mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <button type="button" aria-label="فتح القائمة" aria-expanded={mobileMenuOpen} onClick={()=>setMobileMenuOpen(true)} className="grid size-11 place-items-center rounded-2xl border border-[#eadfd2] bg-white shadow-sm md:hidden"><Menu size={27}/></button>
          <a href="#home" className="customer-brand flex items-center gap-2 font-black">
            {store.logo ? (
              <img
                src={store.logo}
                alt="شعار المتجر"
                className="size-12 rounded-full border-2 border-[#f8dce6] object-cover"
              />
            ) : (
              <span className="grid size-11 place-items-center rounded-full bg-[#dff0f8]">
                <Baby />
              </span>
            )}
            <span className="customer-brand-name">{store.storeName || "العبيدي لأناقة طفلك"}{candy&&<small>ملابس ومستلزمات الأطفال</small>}</span>
          </a>
          <nav className="customer-desktop-nav hidden gap-6 font-bold md:flex">
            <button onClick={home}>{candy&&<Home size={18}/>}الرئيسية</button>
            <button
              onClick={() =>
                scrollToSection("categories", 0)
              }
            >
              {candy&&<LayoutGrid size={18}/>}الأقسام
            </button>
            <button onClick={()=>setHoursOpen(true)}><Clock3 size={18}/> أوقات الدوام</button>
            <button onClick={() => go("offers")}>{candy&&<Tags size={18}/>}العروض</button>
            <button onClick={() => scrollToSection("track-order")}>{candy&&<Truck size={18}/>}تتبع الطلب</button>
            {sizeGuideRows.length>0&&<button onClick={()=>setSizeGuideOpen(true)}>{candy&&<Ruler size={18}/>}دليل المقاسات</button>}
          </nav>
          <div className="flex gap-4">
            {candy?<a href="#cart" onClick={e=>{e.preventDefault();scrollToSection("cart",0);}} aria-label={`سلة التسوق، ${cart.reduce((n,item)=>n+item.qty,0)} قطعة`} className={`customer-header-cart ${cartPulse?'cart-added':''}`}><ShoppingCart size={23}/><span>السلة</span>{cart.length>0&&<b>{cart.reduce((n,item)=>n+item.qty,0)}</b>}</a>:<><Heart/><a href="#cart" className="relative"><ShoppingBag/>{cart.length>0&&<b className="absolute -left-2 -top-2 grid size-5 place-items-center rounded-full bg-[#cf858e] text-xs text-white">{cart.length}</b>}</a></>}
          </div>
        </div>
        <div className="customer-search relative mx-auto max-w-7xl px-4 pb-3">
          <label className="flex gap-2 rounded-full border bg-white px-4 py-2">
            <Search />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full outline-none"
              placeholder="ابحث عن منتج، لون، عمر أو مقاس..."
            />
          </label>
          {suggestions.length > 0 && (
            <div className="absolute inset-x-4 top-12 z-50 overflow-hidden rounded-2xl border bg-white shadow-xl">
              {suggestions.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setDetail(p);
                    setQuery("");
                  }}
                  className="flex w-full items-center gap-3 border-b p-3 text-right hover:bg-[#fff4f7]"
                >
                  <ProductImage
                    src={choose(p)?.images[0]?.imageUrl}
                    name={p.name}
                    className="size-14 rounded-xl bg-white object-contain"
                  />
                  <span className="flex-1">
                    <b>{p.name}</b>
                    <small className="block">{money(p.price)}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <StoreHoursBanner value={store.storeHours}/>
      </header>
      <StoreHoursDialog open={hoursOpen} onChange={setHoursOpen} value={store.storeHours}/>
      {mobileMenuOpen&&<div className="mobile-menu-overlay fixed inset-0 z-[100] md:hidden">
          <button aria-label="إغلاق القائمة" onClick={()=>setMobileMenuOpen(false)} className="mobile-menu-backdrop absolute inset-0 bg-[#3c3035]/45 backdrop-blur-[2px]"/>
          <aside className="mobile-menu-drawer absolute inset-y-0 right-0 flex h-[100dvh] w-[82%] max-w-sm flex-col overflow-y-auto overscroll-y-contain touch-pan-y bg-[#fff9fb] p-5 pt-[max(1.25rem,env(safe-area-inset-top))] shadow-2xl">
            <div className="mb-7 flex items-center justify-between border-b border-[#eadfd2] pb-4">
              <b className="text-xl">قائمة المتجر</b>
              <button aria-label="إغلاق" onClick={()=>setMobileMenuOpen(false)} className="grid size-10 place-items-center rounded-full border bg-white"><X/></button>
            </div>
            <nav className="grid shrink-0 gap-3 text-right text-lg font-black">
              <button onClick={()=>{setMobileMenuOpen(false);home()}} className="rounded-2xl bg-[#f8dce6] px-5 py-4">الرئيسية</button>
              <button aria-expanded={menuCategoriesOpen} aria-controls="mobile-menu-categories" onClick={()=>setMenuCategoriesOpen(x=>!x)} className="flex items-center justify-between rounded-2xl border bg-white px-5 py-4"><span>الأقسام</span><ChevronLeft className={`transition-transform duration-300 ${menuCategoriesOpen?"-rotate-90":""}`}/></button>
              <div id="mobile-menu-categories" className={menuCategoriesOpen?"grid gap-2":"hidden"}>
                <button onClick={()=>{setMobileMenuOpen(false);go("all")}} className="rounded-xl bg-[#f8dce6]/70 px-5 py-3 text-base">كل المنتجات</button>
                {categories.map(c=><button key={c.id} onClick={()=>{setMobileMenuOpen(false);filterCategory(c.id)}} className="flex items-center gap-3 rounded-xl border bg-white px-5 py-3 text-base"><span className="customer-icon-motion text-xl">{c.icon||"🧸"}</span><span>{c.name}</span></button>)}
              </div>
              <button onClick={()=>{setMobileMenuOpen(false);go("offers")}} className="rounded-2xl border bg-white px-5 py-4">العروض</button>
              <button onClick={()=>{setMobileMenuOpen(false);scrollToSection("track-order", 150)}} className="rounded-2xl border bg-white px-5 py-4">تتبع الطلب</button>
              {sizeGuideRows.length>0&&<button onClick={()=>{setMobileMenuOpen(false);setSizeGuideOpen(true)}} className="rounded-2xl border bg-white px-5 py-4">دليل المقاسات</button>}
            </nav>
          </aside>
        </div>}
      <main id="home">
        {candy&&<section className="customer-welcome mx-auto max-w-7xl px-4">
          <ModernCampaign banners={banners} banner={activeBanner} style={bannerStyle} count={banners.length} index={banner} onChange={setBanner} store={store} productCount={products.length}/>
          <div className="customer-quick-links">
            <button onClick={()=>go("new")}><span><ShopIllustration kind="dress" size={40}/></span><b>وصل حديثاً</b><ArrowLeft size={14}/></button>
            <button onClick={()=>go("offers")}><span><Tags size={25}/></span><b>عروض حلوة</b><ArrowLeft size={14}/></button>
            {sizeGuideRows.length>0&&<button onClick={()=>setSizeGuideOpen(true)}><span><Ruler size={25}/></span><b>دليل المقاسات</b><ArrowLeft size={14}/></button>}
          </div>
          <div className="customer-store-summary"><div className="customer-delivery-ribbon"><Truck size={21}/><div><b>توصيل لكل العراق <span>خلال 12–48 ساعة</span></b><small>بغداد {money(+(store.baghdadDeliveryFee||5000))} · المحافظات {money(+(store.provinceDeliveryFee||6000))}</small></div><button onClick={()=>scrollToSection("track-order",0)}>تتبع طلبك</button></div><div className="customer-product-count"><ShoppingBag size={19}/><b>{products.length}+</b><small>منتج متنوع</small></div></div>
        </section>}

        {!candy&&<section className="mx-auto max-w-7xl px-4 py-12 text-center">
          <div className="mx-auto max-w-3xl">
            <span className="rounded-full bg-[#f8dce6] px-4 py-2 text-sm font-bold">
              أناقة تليق بأجمل بداية
            </span>
            <h1 className="mt-5 text-4xl font-black leading-tight md:text-6xl">
              لأن صغيرك يستحق الأجمل 🤍
            </h1>
            <p className="mt-4 text-lg leading-8">
              اكتشفي تشكيلتنا المختارة بعناية من ملابس ومستلزمات الأطفال.
            </p>
            <button
              onClick={() => go("all")}
              className="mt-7 rounded-full bg-[#d58fa7] px-7 py-3 font-bold text-white"
            >
              تسوق الآن
            </button>
          </div>
        </section>
        }
        {!candy && banners.length > 0 && (
          <section className="customer-banners mx-auto max-w-7xl px-4 pb-8">
            <article
              onTouchStart={(e)=>setBannerTouch(e.touches[0].clientX)}
              onTouchEnd={(e)=>{if(bannerTouch===null||banners.length<2)return;const d=e.changedTouches[0].clientX-bannerTouch;if(Math.abs(d)>45)setBanner((x)=>(x+(d<0?1:-1)+banners.length)%banners.length);setBannerTouch(null)}}
              className="relative touch-pan-y select-none overflow-hidden rounded-[2.5rem] border border-[#eadfd2] p-5 shadow-[0_25px_70px_rgba(96,73,61,.10)] md:p-10"
              style={{background:bannerStyle.background}}
            >
              <div className="banner-grid grid items-center gap-7" style={{"--banner-image-width":`${bannerStyle.imageWidth}%`} as React.CSSProperties}>
                <div key={`banner-image-${banner}`} className={`banner-motion banner-${bannerStyle.animation} overflow-hidden rounded-[2rem] border-[10px] border-white bg-white shadow-lg ${bannerStyle.imagePosition==="left"?"md:order-2":"md:order-1"}`}>
                  <BannerMedia imageUrl={activeBanner?.imageUrl} videoUrl={bannerStyle.videoUrl} mediaType={bannerStyle.mediaType} alt={activeBanner?.title||"بنر المتجر"} className={`${bannerStyle.imageAspect==="square"?"aspect-square":bannerStyle.imageAspect==="wide"?"aspect-[16/9]":"aspect-[4/5]"} w-full object-cover`}/>
                </div>
                <div key={`banner-copy-${banner}`} className={`banner-motion banner-${bannerStyle.animation} ${bannerStyle.imagePosition==="left"?"md:order-1":"md:order-2"}`} style={{textAlign:bannerStyle.textAlign==="center"?"center":"right",animationDelay:"90ms"}}>
                  {bannerStyle.badgeText&&<small className="inline-block rounded-full border bg-white/75 px-5 py-2 font-bold text-[#b3797f]">{bannerStyle.badgeText}</small>}
                  <h2 className="mt-5 font-black leading-tight text-[#675850]" style={{fontSize:`clamp(28px,5vw,${bannerStyle.titleSize}px)`}}>{activeBanner?.title}</h2>
                  <p className="mt-4 leading-8 text-[#8a7b73]" style={{fontSize:`${bannerStyle.subtitleSize}px`}}>{activeBanner?.subtitle}</p>
                  <div className={`banner-motion banner-${bannerStyle.animation} mt-6 flex flex-wrap gap-3 ${bannerStyle.textAlign==="center"?"justify-center":"justify-start"}`} style={{animationDelay:"180ms"}}><a href={activeBanner?.buttonLink || "#products"} className="px-7 py-3 font-black shadow-lg transition-transform hover:-translate-y-1" style={{background:bannerStyle.buttonBg,color:bannerStyle.buttonColor,borderRadius:`${bannerStyle.buttonRadius}px`}}>{activeBanner?.buttonText || "تسوق الآن"}</a>{bannerStyle.secondButtonText&&<a href={bannerStyle.secondButtonLink||"#categories"} className="border border-[#edcfd2] px-7 py-3 font-black transition-transform hover:-translate-y-1" style={{background:bannerStyle.secondButtonBg,color:bannerStyle.secondButtonColor,borderRadius:`${bannerStyle.buttonRadius}px`}}>{bannerStyle.secondButtonText}</a>}</div>
                  {bannerStyle.showStats&&<div className={`banner-motion banner-${bannerStyle.animation} mt-8 grid grid-cols-3 gap-2 text-center`} style={{animationDelay:"260ms"}}><span className="rounded-2xl border bg-white/75 p-3"><b className="block text-lg">{bannerStyle.stat1Value}</b><small>{bannerStyle.stat1Label}</small></span><span className="rounded-2xl border bg-white/75 p-3"><b className="block text-lg">{bannerStyle.stat2Value==="تلقائي"?`${products.length}+`:bannerStyle.stat2Value}</b><small>{bannerStyle.stat2Label}</small></span><span className="rounded-2xl border bg-white/75 p-3"><b className="block text-lg">{bannerStyle.stat3Value==="تلقائي"?money(+(store.baghdadDeliveryFee||5000)):bannerStyle.stat3Value}</b><small>{bannerStyle.stat3Label}</small></span></div>}
                </div>
              </div>
              {banners.length>1&&<><button onClick={()=>setBanner(x=>(x-1+banners.length)%banners.length)} className="absolute right-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border bg-white shadow md:right-5"><ChevronLeft className="rotate-180"/></button><button onClick={()=>setBanner(x=>(x+1)%banners.length)} className="absolute left-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border bg-white shadow md:left-5"><ChevronLeft/></button></>}
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
                {banners.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setBanner(i)}
                    className={`size-2 rounded-full ${i === banner ? "bg-[#d58fa7]" : "bg-white"}`}
                  />
                ))}
              </div>
            </article>
          </section>
        )}
        <section id="categories" aria-label="تسوق حسب القسم" className="mx-auto max-w-7xl px-4 py-3">
          <div className="max-w-md min-w-0 lg:max-w-none rounded-2xl border border-[#e4cce3] bg-[#f5e4f8] p-2 shadow-sm">
          <button type="button" aria-expanded={homeCategoriesOpen} aria-controls="home-category-list" onClick={()=>setHomeCategoriesOpen(open=>!open)} className="flex min-h-14 w-full max-w-md items-center gap-3 rounded-xl px-3 py-2 text-base font-black text-[#5b2c60]">
            <LayoutGrid size={22} aria-hidden="true"/><span>تسوّق حسب القسم</span><ChevronLeft size={18} aria-hidden="true" className={`ms-auto ${homeCategoriesOpen?"-rotate-90":""}`}/>
          </button>
          {!homeCategoriesOpen&&categories.length>0&&<div role="region" aria-label="الأقسام — اسحب يمين ويسار" tabIndex={0} className="flex w-full min-w-0 snap-x gap-1.5 overflow-x-auto overscroll-x-contain pb-1">
            {categories.map(c=><button type="button" key={c.id} onClick={()=>{resetProductFilters();filterCategory(c.id)}} className="flex min-h-16 w-[26%] min-w-[4.5rem] shrink-0 snap-start lg:w-36 flex-col items-center justify-center gap-1 rounded-xl border border-[#eee1ec] bg-white px-1 py-2 text-center text-xs font-semibold leading-tight">
              {c.imageUrl?<img loading="lazy" src={c.imageUrl} alt="" className="customer-icon-motion size-7 rounded-md object-cover"/>:<span aria-hidden="true" className="customer-icon-motion text-xl leading-none">{c.icon||"🧸"}</span>}
              <span className="break-words">{c.name}</span>
            </button>)}
          </div>}
          </div>
          <div id="home-category-list" hidden={!homeCategoriesOpen} className="mt-2 max-h-[min(45dvh,22rem)] max-w-md lg:max-w-none overflow-y-auto overscroll-y-contain rounded-xl border border-[#eadfd2] bg-white p-1 shadow-sm">
            <button type="button" onClick={()=>{setHomeCategoriesOpen(false);go("all")}} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm font-bold hover:bg-[#fff4fa]"><ShoppingBag size={18} aria-hidden="true"/>كل المنتجات</button>
            {categories.length ? categories.map(c=><button type="button" key={c.id} onClick={()=>{setHomeCategoriesOpen(false);resetProductFilters();filterCategory(c.id)}} className="flex min-h-11 w-full items-center gap-2 border-t border-[#f2e8ed] px-3 py-2 text-start text-sm hover:bg-[#fff4fa]">
              {c.displayMode==="image"&&c.imageUrl?<img loading="lazy" src={c.imageUrl} alt="" className="customer-icon-motion size-6 shrink-0 rounded object-cover"/>:c.displayMode!=="text"?<span aria-hidden="true" className="customer-icon-motion w-6 shrink-0 text-center">{c.icon||"🧸"}</span>:null}
              <span>{c.name}</span>
              {c.parentId&&<small className="ms-auto text-stone-500">{categories.find(parent=>parent.id===c.parentId)?.name}</small>}
            </button>) : <p className="p-3 text-sm text-stone-600">{categoriesFailed ? "تعذّر تحميل الأقسام. حدّث الصفحة وحاول مرة ثانية." : "الأقسام تظهر هنا بعد إضافتها."}</p>}
          </div>
        </section>
        <section id="products" className="customer-products mx-auto max-w-7xl px-4 py-10">
          <p className="font-bold text-[#b3797f]">
            {mode === "offers"
              ? "تخفيضات مختارة"
              : mode === "new"
                ? "وصل حديثاً"
                : category
                  ? categories.find((c) => c.id === category)?.name
                  : "كل المنتجات"}
          </p>
          <h2 className="mb-6 text-3xl font-black">
            {mode === "offers"
              ? "العروض"
              : mode === "new"
                ? "أحدث المنتجات"
                : "اختيارات لصغيرك"}
          </h2>
          {candy&&<div className="customer-filter-toolbar"><span>{shown.length} منتج <span aria-hidden="true">✧</span></span><button onClick={()=>setFiltersOpen(x=>!x)} aria-expanded={filtersOpen} aria-controls="customer-filters"><SlidersHorizontal size={17}/> ترتيب وتصفية</button></div>}
          {((mode === "all" && !category)||candy) && (!candy||filtersOpen) && <div id="customer-filters" className="mb-6 grid gap-3 rounded-3xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex items-center gap-2 rounded-2xl border px-3"><Search size={20}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث بالاسم أو الكود" className="w-full py-3 outline-none"/></label>
            <select value={filterGender} onChange={e=>setFilterGender(e.target.value)} className="input"><option value="">كل الأنواع</option><option>بناتي</option><option>ولادي</option><option>مشترك</option></select>
            <select value={filterColor} onChange={e=>setFilterColor(e.target.value)} className="input"><option value="">كل الألوان</option>{colors.map(c=><option key={c}>{c}</option>)}</select>
            <select value={filterSize} onChange={e=>setFilterSize(e.target.value)} className="input"><option value="">كل الأعمار والمقاسات</option>{sizes.map(s=><option key={s}>{s}</option>)}</select>
            <select value={sortBy} onChange={e=>setSortBy(e.target.value)} className="input"><option value="new">الأحدث</option><option value="name">حسب الاسم</option><option value="price-low">السعر الأقل</option><option value="price-high">السعر الأعلى</option></select>
          </div>}
          {shown.length === 0 ? (
            <p className="rounded-2xl bg-white p-8 text-center">
              حالياً ما عدنا منتجات بهذا القسم... ترقبوا الجديد 🤍
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {(candy?shown.slice(0,visibleCount):shown).map((p) => {
                const v = choose(p);
                const soldOut = p.variants.every((x) => x.stock < 1);
                const colorChoices = Array.from(
                  p.variants.reduce((groups, variant) => {
                    const key = variantColorKey(variant);
                    const current = groups.get(key);
                    if (!current || (current.stock < 1 && variant.stock > 0) || (!current.images.length && variant.images.length)) {
                      groups.set(key, variant);
                    }
                    return groups;
                  }, new Map<string, Variant>()),
                ).map(([, variant]) => variant);
                return (
                  <article
                    key={p.id}
                    className="customer-product-card animate-in overflow-hidden rounded-[2rem] border bg-white fade-in slide-in-from-bottom-3 duration-500 transition-transform hover:-translate-y-1 hover:shadow-lg"
                  >
                    <button
                      aria-label={`تفاصيل ${p.name}`}
                      onClick={() => setDetail(p)}
                      className="relative block w-full overflow-hidden"
                    >
                      <ProductImage
                        src={v?.images[0]?.imageUrl}
                        name={p.name}
                        className={`aspect-square w-full bg-[#fffaf8] object-contain p-2 transition ${soldOut ? "grayscale opacity-55" : ""}`}
                      />
                      {!!p.discountPercent&&<span className="absolute right-2 top-2 grid size-12 content-center rounded-full bg-rose-500 text-center text-[10px] font-black leading-tight text-white shadow-md">خصم<b className="text-sm">{p.discountPercent}%</b></span>}{soldOut&&<span className="absolute inset-0 grid place-items-center bg-slate-600/35"><i className="absolute h-1.5 w-[145%] -rotate-45 rounded-full bg-slate-700/85"/><b className="relative z-10 rounded-full bg-slate-800/90 px-5 py-2.5 text-base text-white shadow-xl">نفذت الكمية</b></span>}
                    </button>
                    <div className="customer-product-info p-4">
                      <div>
                        {p.newArrival && (
                          <small className="ml-2 rounded-full bg-[#dff0f8] px-2 py-1">
                            جديد
                          </small>
                        )}
                        {p.offer && (
                          <small className="rounded-full bg-[#f8dce6] px-2 py-1">
                            عرض
                          </small>
                        )}
                      </div>
                      <button
                        onClick={() => setDetail(p)}
                        className="customer-product-name mt-3 text-right font-black hover:text-[#b56d86]"
                      >
                        {p.name}
                      </button>
                      <div>
                        <Price product={p}/>
                      </div>
                      <div className="mt-3 flex min-h-8 flex-wrap items-center gap-2" aria-label="ألوان المنتج">
                        {colorChoices.map((x) => {
                          const active = !!v && variantColorKey(v) === variantColorKey(x);
                          return (
                            <button
                              type="button"
                              key={x.id}
                              disabled={x.stock < 1}
                              onClick={() => setSelected((state) => ({ ...state, [p.id]: x.id }))}
                              className={`relative size-8 shrink-0 rounded-full border-2 border-[#8d7b82] shadow-sm transition-transform hover:scale-110 ${active ? "ring-2 ring-[#b56d86] ring-offset-2" : ""} ${x.stock < 1 ? "opacity-30 after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-rotate-45 after:bg-black" : ""}`}
                              style={{ background: x.colorHex || "#eee" }}
                              title={`${x.colorName || "بدون لون"}${x.stock < 1 ? " - نفذت" : ""}`}
                              aria-label={`عرض لون ${x.colorName || "بدون لون"}`}
                            />
                          );
                        })}
                      </div>
                      {v&&v.stock>0&&<div className="mt-3 flex justify-center"><QuantityStepper min={1} max={v.stock} value={Math.min(v.stock,quantities[v.id]||1)} onChange={n=>setQuantities(a=>({...a,[v.id]:n}))} label="عدد قطع اللون المختار"/></div>}
                      <button
                        disabled={!v || v.stock < 1}
                        onClick={() => add(p, v,quantities[v.id]||1)}
                        className={`mt-4 w-full rounded-full py-3 font-bold text-white transition-all duration-300 disabled:opacity-40 ${recentlyAdded===v?.id?"scale-105 bg-emerald-600 shadow-lg":"bg-[#d58fa7] active:scale-95"}`}
                      >
                        {soldOut?"نفذت الكمية":recentlyAdded===v?.id?"✓ تمت الإضافة للسلة":"أضف للسلة"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {candy&&shown.length>visibleCount&&<div className="customer-load-more"><button onClick={()=>setVisibleCount(n=>n+24)}>عرض المزيد من المنتجات <Plus size={17}/></button><small>عرض {Math.min(visibleCount,shown.length)} من {shown.length} منتج</small></div>}
        </section>
        {!candy && !query && !category && mode === "all" && categories.filter((c) => !c.parentId).map((c) => {
          const ids = [c.id, ...categories.filter((x) => x.parentId === c.id).map((x) => x.id)];
          const sectionProducts = products.filter((p) => ids.includes(p.categoryId || 0)).slice(0, 4);
          if (!sectionProducts.length) return null;
          return <section key={c.id} className="mx-auto max-w-7xl px-4 py-8">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div><p className="text-sm font-bold text-[#b3797f]"><span className="customer-icon-motion inline-block" aria-hidden="true">{c.icon}</span> تسوقي حسب القسم</p><h2 className="text-3xl font-black">{c.name}</h2></div>
              <button onClick={()=>filterCategory(c.id)} className="inline-flex items-center gap-1 font-bold text-[#b56d86]">عرض الكل <ChevronLeft size={18}/></button>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">{categories.filter((x)=>x.parentId===c.id).map((x)=><button key={x.id} onClick={()=>filterCategory(x.id)} className="rounded-full border bg-white px-4 py-2 text-sm font-bold">{x.name}</button>)}</div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{sectionProducts.map((p)=>{const v=choose(p),out=p.variants.every(x=>x.stock<1);return <button key={p.id} onClick={()=>setDetail(p)} className="overflow-hidden rounded-[1.7rem] border bg-white text-right shadow-sm transition hover:-translate-y-1"><span className="relative block overflow-hidden"><ProductImage src={v?.images[0]?.imageUrl} name={p.name} className={`aspect-square w-full bg-[#fffaf8] object-contain p-2 ${out?"grayscale opacity-55":""}`}/>{out&&<span className="absolute inset-0 grid place-items-center bg-slate-600/35"><i className="absolute h-1 w-[140%] -rotate-45 rounded-full bg-slate-700/80"/><b className="relative z-10 rounded-full bg-slate-800/90 px-4 py-2 text-sm text-white shadow-lg">نفذت الكمية</b></span>}</span><span className="block p-4"><b className="block">{p.name}</b><small className="text-[#b56d86]">كود {p.sku}</small><strong className="mt-1 block"><Price product={p}/></strong></span></button>})}</div>
          </section>;
        })}
        <section
          id="cart"
          className="mx-auto my-10 grid max-w-7xl gap-6 px-4 lg:grid-cols-[1fr_360px]"
        >
          <div className="rounded-[2rem] bg-white p-5">
            <div className="customer-cart-heading"><h2 className="customer-cart-title text-2xl font-black">{candy&&<ShopIllustration kind="bag" size={42}/>}سلة التسوق</h2>{candy&&<span>{cart.reduce((n,item)=>n+item.qty,0)} قطعة مختارة</span>}</div>
            {!cart.length ? (
              candy?<div className="customer-empty-cart"><ShopIllustration kind="bag" size={82}/><b>سلتك تنتظر اختياراتك الحلوة</b><p>اختار اللون والقياس المناسب لصغيرك وخلي الباقي علينا.</p><button onClick={()=>go("all")} className="customer-primary"><ShoppingBag size={17}/> تسوق المنتجات</button></div>:<p className="py-10 text-center">سلتك بعدّها تنتظر اختياراتك الجميلة 🤍</p>
            ) : (
              cart.map((x, i) => (candy?
                <article key={x.variant.id} className="customer-cart-item">
                  <ProductImage src={x.variant.images[0]?.imageUrl} name={x.product.name} className="customer-cart-thumb"/>
                  <div className="customer-cart-item-copy"><b>{x.product.name}</b><small dir="auto">{x.product.sku}</small><div className="customer-variant-pills">{[x.variant.colorName,x.variant.size||x.variant.age].filter(Boolean).map((label,n)=><span key={n}>{label}</span>)}</div></div>
                  <strong className="customer-line-price">{money(x.product.price*x.qty)}</strong>
                  <div className="customer-cart-item-actions"><QuantityStepper min={1} max={x.variant.stock} value={x.qty} onChange={qty=>setCart(c=>c.map((y,n)=>n===i?{...y,qty}:y))} label={`عدد ${x.product.name}`}/><button aria-label={`حذف ${x.product.name} من السلة`} onClick={()=>setCart(c=>c.filter((_,n)=>n!==i))}><Trash2 size={16}/> حذف</button></div>
                </article>:
                <div
                  key={x.variant.id}
                  className="customer-cart-line flex items-center gap-3 border-b py-4"
                >
                  <ProductImage
                    src={x.variant.images[0]?.imageUrl}
                    name={x.product.name}
                    className="size-20 rounded-2xl object-cover"
                  />
                  <div className="flex-1">
                    <b>{x.product.name}</b>
                    <small className="block text-[#b56d86]">كود المنتج: {x.product.sku}</small>
                    <p>
                      {x.variant.colorName}{" "}
                      {x.variant.size && `• ${x.variant.size}`}{" "}
                      {x.variant.age && `• ${x.variant.age}`}
                    </p>
                    <div className="flex gap-3">
                      <button
                        onClick={() =>
                          setCart((c) =>
                            c.map((y, n) =>
                              n === i
                                ? { ...y, qty: Math.max(1, y.qty - 1) }
                                : y,
                            ),
                          )
                        }
                      >
                        <Minus />
                      </button>
                      {x.qty}
                      <button
                        onClick={() =>
                          setCart((c) =>
                            c.map((y, n) =>
                              n === i
                                ? {
                                    ...y,
                                    qty: Math.min(y.variant.stock, y.qty + 1),
                                  }
                                : y,
                            ),
                          )
                        }
                      >
                        <Plus />
                      </button>
                      <button
                        className="text-red-600"
                        onClick={() =>
                          setCart((c) => c.filter((_, n) => n !== i))
                        }
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                  <b>{money(x.product.price * x.qty)}</b>
                </div>
              ))
            )}
          </div>
          <Checkout
            candy={candy}
            cart={cart}
            total={total}
            store={store}
            onSuccess={() => {
              setCart([]);
              fetch("/api/products")
                .then((r) => r.json())
                .then((x) => setProducts(x.products || []));
            }}
          />
        </section>
        <OrderTracking candy={candy}/>
      </main>
      <footer className="site-footer px-4 py-10 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3">
          <div>
            {store.logo && (
              <img
                src={store.logo}
                className="mb-3 size-20 rounded-full object-cover"
              />
            )}
            <h2 className="text-xl font-black">{store.storeName}</h2>
          </div>
          <div>
            <p className="flex gap-2">
              <MapPin /> {store.address}
            </p>
            <a
              href={`tel:${(store.phone || "+964 790 506 8803").replace(/\s/g, "")}`}
              className="mt-2 inline-flex items-center rounded-full bg-white/10 px-4 py-2 font-bold hover:bg-white/20"
              dir="ltr"
            >
              +964 790 506 8803
            </a>
          </div>
          <div>
            <div className="flex gap-4">
              <a href={store.instagram} aria-label="Instagram"><InstagramIcon /></a>
              <a href={store.facebook} aria-label="Facebook"><FacebookIcon /></a>
              <a href={store.maps} aria-label="موقعنا على الخريطة"><MapPin /></a>
            </div>
            {payments.length>0&&<div className="mt-5"><b className="text-sm">{store.paymentMethodsTitle||"طرق الدفع المتوفرة"}</b><p className="mt-1 text-xs text-white/65">{store.paymentMethodsSubtitle||"للاستفسار عن الدفع عبر WhatsApp"}</p><div className="customer-payment-options mt-3 flex flex-wrap gap-2">{payments.map(method=>{
              const whatsapp=(store.whatsapp||"9647905068803").replace(/\D/g,"");
              const href=method.actionType==='whatsapp'?`https://wa.me/${whatsapp}?text=${encodeURIComponent(method.whatsappMessage||`مرحباً، أريد معرفة تفاصيل الدفع عن طريق ${method.name}.`)}`:method.actionType==='direct'&&method.directUrl?method.directUrl:undefined;
              const content=method.logoUrl?<img src={method.logoUrl} alt={method.name} className="h-9 w-16 object-contain"/>:<span className={`payment-brand ${method.name.toLowerCase().includes('zain')?'zain':'card'}`}>{method.name}</span>;
              return href?<a key={method.id} href={href} target="_blank" rel="noreferrer" title={`استفسار عن ${method.name}`} className="grid h-12 min-w-20 place-items-center rounded-xl bg-white px-2 text-[#55434c] shadow-sm transition hover:-translate-y-0.5">{content}</a>:<span key={method.id} className="grid h-12 min-w-20 place-items-center rounded-xl bg-white px-2 text-[#55434c]">{content}</span>
            })}</div></div>}
          </div>
        </div>
        <p className="mx-auto mt-8 max-w-7xl border-t border-white/15 pt-5 text-center text-sm text-white/75">{store.copyright||"© جميع الحقوق محفوظة للعبيدي لأناقة طفلك 2026."}</p>
      </footer>
      {!detail&&<nav aria-label="التنقل السريع" className="customer-bottom-nav fixed inset-x-0 bottom-0 z-[70] grid rounded-t-[2rem] border-t border-[#eadfd2] bg-[#f1e6dc]/95 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] pt-2 text-[#65585b] shadow-[0_-8px_30px_rgba(70,55,48,.12)] backdrop-blur md:hidden" style={{gridTemplateColumns:`repeat(${bottomNavItems.length+1},minmax(0,1fr))`}}>
        {bottomNavItems.map(item=><button key={item.id} aria-current={(bottomActive||bottomNavItems.find(x=>x.action==="home")?.id)===item.id?"page":undefined} onClick={()=>useBottomItem(item)} className={`${candy&&item.action==="cart"?"customer-cart-nav":""} relative grid place-items-center gap-1 rounded-2xl px-1 py-2 text-[11px] font-black transition-colors duration-200 ${bottomActive===item.id?"bg-white/65 text-[#b56d86]":"text-[#65585b]"}`}><span className="text-[23px] leading-none">{candy?<CustomerNavIcon action={item.action}/>:item.icon||"•"}</span><span className="max-w-full truncate">{item.label}</span>{item.action==="cart"&&cart.length>0&&<b className="absolute left-2 top-1 grid size-5 place-items-center rounded-full bg-[#cf858e] text-[10px] text-white">{candy?cart.reduce((n,item)=>n+item.qty,0):cart.length}</b>}</button>)}
        <button type="button" onClick={()=>setHoursOpen(true)} className="grid place-items-center gap-1 rounded-2xl px-0.5 py-2 text-[10px] font-black"><Clock3 size={23}/><span>أوقات الدوام</span></button>
      </nav>}
      {!detail&&!purchaseFocused&&<a
        className="fixed bottom-24 left-4 z-[75] grid size-14 place-items-center rounded-full bg-[#25d366] text-white shadow-lg md:bottom-5"
        href={`https://wa.me/${store.whatsapp || "9647905068803"}`}
      >
        <MessageCircle />
      </a>}
      {recentlyAdded!==null&&<div className="fixed bottom-24 right-1/2 z-[90] flex translate-x-1/2 animate-in items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 font-black text-white shadow-2xl fade-in slide-in-from-bottom-4 md:bottom-8"><CheckCircle2/> تمت إضافة المنتج إلى السلة</div>}
      <ProductDialog
        candy={candy}
        product={detail}
        open={!!detail}
        onOpenChange={(o) => !o && setDetail(null)}
        selected={detail ? choose(detail) : undefined}
        onSelect={(v) =>
          detail && setSelected((s) => ({ ...s, [detail.id]: v.id }))
        }
        onAdd={add}
      />
      {sizeGuideOpen&&<div className="fixed inset-0 z-[110] grid place-items-center bg-[#3c3035]/65 p-3" onClick={()=>setSizeGuideOpen(false)}>
        <section role="dialog" aria-modal="true" aria-label="دليل المقاسات" onClick={e=>e.stopPropagation()} className={`${candy?"customer-size-guide":""} size-guide-modal max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-2xl`}>
          <div className="size-guide-intro relative bg-gradient-to-l from-[#f8dce6] to-[#dff0f8] p-5 md:p-7">{candy&&<span className="size-guide-symbol"><Ruler size={28}/></span>}<button onClick={()=>setSizeGuideOpen(false)} className="absolute left-4 top-4 grid size-10 place-items-center rounded-full bg-white shadow" aria-label="إغلاق"><X/></button><p className="font-bold text-[#b3797f]">{store.storeName||"العبيدي لأناقة طفلك"}</p><h2 className="mt-1 text-3xl font-black">دليل المقاسات</h2><p className="mt-2">استخدم هذا الدليل لاختيار المقاس المناسب لطفلك حسب العمر والوزن.</p><p className="mt-3 rounded-2xl bg-white/70 p-3 text-sm font-bold">المقاسات تقريبية وقد تختلف حسب الشركة المصنعة. إذا كنت غير متأكد، اختر المقاس الأكبر.</p></div>
          <div className="customer-size-table max-h-[55vh] overflow-auto"><table className="w-full border-collapse text-right"><thead className="sticky top-0 bg-[#fff9fb]"><tr><th className="p-4">المقاس</th><th className="p-4">الفئة العمرية</th><th className="p-4">الوزن التقريبي</th></tr></thead><tbody>{sizeGuideRows.map((row,i)=><tr key={`${row[0]}-${i}`} className="border-t transition hover:bg-[#fff9fb]"><td className="p-4 font-black text-[#b56d86]">{row[0]}</td><td className="p-4">{row[1]||"-"}</td><td className="p-4">{row[2]||"-"}</td></tr>)}</tbody></table></div>
        </section>
      </div>}
    </div>
  );
}
function ProductDialog({
  candy,
  product,
  open,
  onOpenChange,
  selected,
  onSelect,
  onAdd,
}: {
  candy?:boolean;
  product: Product | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  selected?: Variant;
  onSelect: (v: Variant) => void;
  onAdd: (p: Product, v: Variant, quantity?:number) => void;
}) {
  const [quantity,setQuantity]=useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [imageTouch, setImageTouch] = useState<number | null>(null);
  const [imageOpen, setImageOpen] = useState(false);
  const [selectedColorKey, setSelectedColorKey] = useState("");
  const [sizeChosen, setSizeChosen] = useState(false);

  useEffect(() => {
    setImageIndex(0);
    setSelectedColorKey("");
    setSizeChosen(false);
  }, [product?.id, open]);

  const colorGroups = Array.from(
    (product?.variants || []).reduce((groups, variant) => {
      const key = variantColorKey(variant);
      const current = groups.get(key);
      if (current) current.variants.push(variant);
      else groups.set(key, { key, colorName: variant.colorName || "بدون لون", colorHex: variant.colorHex, variants: [variant] });
      return groups;
    }, new Map<string, { key: string; colorName: string; colorHex: string | null; variants: Variant[] }>()),
  ).map(([, group]) => group);

  const selectedGroup = colorGroups.find((group) => group.key === selectedColorKey);
  const productHasSizes = !!product?.variants.some((variant) => !!(variant.size?.trim() || variant.age?.trim()));
  const selectedGroupHasSizes = !!selectedGroup?.variants.some((variant) => !!(variant.size?.trim() || variant.age?.trim()));
  const confirmedSelected = selectedGroupHasSizes
    ? (sizeChosen && selectedGroup?.variants.some((variant) => variant.id === selected?.id) ? selected : undefined)
    : selectedGroup?.variants.find((variant) => variant.stock > 0);
  const imagePool = (selectedGroup?.variants || product?.variants || []).flatMap((variant) => variant.images || []);
  const images = Array.from(new Map(imagePool.map((image) => [image.imageUrl, image])).values());

  useEffect(() => {setImageIndex(0);setQuantity(1);}, [selectedColorKey, confirmedSelected?.id]);
  if (!product) return null;

  const move = (direction: number) => images.length > 1 && setImageIndex((x) => (x + direction + images.length) % images.length);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className={`${candy?"customer-product-dialog":""} max-h-[90dvh] overflow-y-auto rounded-3xl pb-32 sm:max-w-2xl sm:pb-6`}>
        <DialogHeader className={candy?"customer-product-dialog-heading":""}>
          <DialogTitle className="text-right text-2xl">{product.name}</DialogTitle>
          <DialogDescription className="text-right">{product.shortDescription || "تفاصيل المنتج"}</DialogDescription>
        </DialogHeader>
        <div className={candy?"customer-product-dialog-body":"contents"}>
        <div className="customer-product-gallery relative overflow-hidden rounded-2xl touch-pan-y select-none" onTouchStart={(e) => setImageTouch(e.touches[0].clientX)} onTouchEnd={(e) => { if (imageTouch === null) return; const d = e.changedTouches[0].clientX - imageTouch; if (Math.abs(d) > 40) move(d < 0 ? 1 : -1); setImageTouch(null); }}>
          <button type="button" onClick={() => images[imageIndex]?.imageUrl && setImageOpen(true)} className="block w-full cursor-zoom-in bg-[#fffaf8]" aria-label="تكبير صورة المنتج">
            <ProductImage key={`${selectedColorKey}-${imageIndex}`} src={images[imageIndex]?.imageUrl} name={product.name} className="aspect-square w-full animate-in object-contain p-3 fade-in duration-300" />
          </button>
          {images.length > 1 && <>
            <button type="button" onClick={() => move(-1)} className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 shadow" aria-label="الصورة السابقة"><ChevronLeft className="rotate-180" /></button>
            <button type="button" onClick={() => move(1)} className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 shadow" aria-label="الصورة التالية"><ChevronLeft /></button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">{images.map((_, i) => <button type="button" key={i} onClick={() => setImageIndex(i)} className={`size-2.5 rounded-full ${i === imageIndex ? "bg-[#d58fa7]" : "bg-white"}`} aria-label={`الصورة ${i + 1}`} />)}</div>
          </>}
        </div>
        {images.length > 1 && <div className="customer-product-thumbnails flex gap-2 overflow-x-auto pb-1">{images.map((img, i) => <button type="button" key={i} onClick={() => setImageIndex(i)} className={`shrink-0 overflow-hidden rounded-xl border-2 ${i === imageIndex ? "border-[#d58fa7]" : "border-transparent"}`}><img src={img.imageUrl} alt={`${product.name} ${i + 1}`} className="size-16 bg-white object-contain" /></button>)}</div>}
        {imageOpen && <div className="customer-product-zoom fixed inset-0 z-[120] grid cursor-zoom-out place-items-center bg-black/85 p-3" onClick={() => setImageOpen(false)}><img src={images[imageIndex]?.imageUrl} alt={product.name} className="max-h-[94vh] max-w-[96vw] object-contain" /><button type="button" className="absolute left-4 top-4 grid size-11 place-items-center rounded-full bg-white text-black" aria-label="إغلاق الصورة"><X /></button></div>}

        <div className="customer-product-facts grid grid-cols-2 gap-3 rounded-2xl bg-[#fff4f7] p-4">
          <span>السعر: <Price product={product}/></span>
          <span>كود المنتج: <b>{product.sku}</b></span>
          <span>الجنس: <b>{product.gender || "مشترك/غير محدد"}</b></span>
          {productHasSizes && <span>العمر والقياس: <b>{confirmedSelected?.size || confirmedSelected?.age || "اختر القياس"}</b></span>}
          <span>اللون: <b>{selectedGroup?.colorName || "اختر اللون"}</b></span>
          <span><b>{confirmedSelected ? (confirmedSelected.stock > 0 ? "متوفر" : "نفذت الكمية") : "بانتظار الاختيار"}</b></span>
        </div>
        {product.description&&<p className="customer-product-description">{product.description}</p>}

        <div className="customer-product-options">
          <b>{candy?"اللون":"1- اختر اللون:"}</b>
          <div className="mt-3 flex flex-wrap gap-3">
            {colorGroups.map((group) => {
              const available = group.variants.some((variant) => variant.stock > 0);
              return (
                <button
                  type="button"
                  key={group.key}
                  disabled={!available}
                  onClick={() => { setSelectedColorKey(group.key); setSizeChosen(false); }}
                  className={`flex items-center gap-2 rounded-full border px-4 py-2 ${selectedColorKey === group.key ? "ring-2 ring-[#d58fa7] bg-[#fff1f6]" : ""} ${!available ? "opacity-40" : ""}`}
                >
                  <span className="size-6 rounded-full border" style={{ background: group.colorHex || "#eee" }} />
                  {group.colorName}
                </button>
              );
            })}
          </div>
        </div>

        {productHasSizes && (!selectedGroup || selectedGroupHasSizes) && <div className={`customer-product-options ${selectedGroup ? "" : "opacity-60"}`}>
          <b>{candy?"القياس":"2- اختر القياس:"}</b>
          {!selectedGroup && <p className="mt-2 text-sm">اختر اللون أولاً حتى تظهر قياساته المتوفرة.</p>}
          {selectedGroup && <div className="mt-3 flex flex-wrap gap-3">
            {selectedGroup.variants.filter((variant) => variant.size?.trim() || variant.age?.trim()).map((variant) => (
              <button
                type="button"
                key={variant.id}
                disabled={variant.stock < 1}
                onClick={() => { onSelect(variant); setSizeChosen(true); }}
                className={`rounded-full border px-4 py-2 font-bold ${confirmedSelected?.id === variant.id ? "ring-2 ring-[#d58fa7] bg-[#fff1f6]" : ""} ${variant.stock < 1 ? "opacity-40 line-through" : ""}`}
              >
                {variant.size || variant.age}
              </button>
            ))}
          </div>}
        </div>}

        </div>
        <div className={candy?"customer-product-dialog-actions":"contents"}>
        {confirmedSelected&&<div className="customer-product-quantity flex items-center justify-between rounded-xl bg-pink-50 p-3"><b>عدد القطع</b><QuantityStepper min={1} max={confirmedSelected.stock||1} value={quantity} onChange={setQuantity} label="قطع اللون والقياس المختار"/></div>}
        <button
          type="button"
          disabled={!selectedGroup || !confirmedSelected || confirmedSelected.stock < 1}
          onClick={() => confirmedSelected && onAdd(product, confirmedSelected,quantity)}
          className="rounded-full bg-[#d58fa7] py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {!selectedGroup ? "اختر اللون أولاً" : selectedGroupHasSizes && !confirmedSelected ? "اختر القياس أولاً" : "أضف للسلة"}
        </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
type TrackedOrder = {orderNumber:string;status:string;createdAt:number;approvedAt?:number;shippingAt?:number;deliveredAt?:number;governorate?:string;total:number;items:Array<{productName:string;productCode?:string;colorName?:string;size?:string;age?:string;quantity:number;imageUrl?:string;status:string}>};
function TrackingMotionIcon({stage}:{stage:string}){
 if(stage==="pending")return <svg className="tracking-art tracking-package" viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><g className="tracking-package-body"><path d="M6 12 16 17 26 12v13l-10 5-10-5z"/><path d="M16 17v13"/><path d="M11 15v5l4 2"/></g><g className="tracking-package-lid"><path d="M6 12 16 7 26 12 16 17z"/><path d="m11 9.5 10 5"/></g><g className="tracking-package-spark"><path d="M26 3v6m-3-3h6"/></g></svg>;
 if(stage==="shipping")return <svg className="tracking-art tracking-delivery-truck" viewBox="0 0 36 32" width="31" height="30" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><g className="tracking-truck-road"><path d="M1 19h4M1 23h3M4 28h28" opacity=".65"/></g><g className="tracking-truck-body"><path d="M6 7h16v15H6zM22 12h6l6 6v4H22M27 12v6h7"/><g className="tracking-truck-wheel"><circle cx="12" cy="24" r="3.5" fill="#b27bc0"/><path d="M12 21v6m-3-3h6"/></g><g className="tracking-truck-wheel"><circle cx="28" cy="24" r="3.5" fill="#b27bc0"/><path d="M28 21v6m-3-3h6"/></g></g></svg>;
 return <CheckCircle2 size={25}/>;
}
function OrderTracking({candy=false}:{candy?:boolean}){
  const [orderNumber,setOrderNumber]=useState(""),[phone,setPhone]=useState(""),[order,setOrder]=useState<TrackedOrder|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  async function track(){setBusy(true);setError("");setOrder(null);try{const r=await fetch("/api/track-order",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({orderNumber,phone})});const x=await r.json();if(!r.ok)setError(x.error||"تعذر تتبع الطلب");else setOrder(x.order);}catch{setError("تعذر الاتصال، تحقق من الإنترنت وحاول مجدداً");}finally{setBusy(false);}}
  const steps=[{id:"pending",label:"الطلب في المخزن",icon:PackageSearch},{id:"shipping",label:"في مكتب شركة الشحن",icon:Truck},{id:"delivered",label:"تم توصيل الطلب",icon:CheckCircle2}];
  const active=order?.status==="delivered"?2:order?.status==="shipping"?1:0;
  if(candy)return <section id="track-order" className="customer-tracking mx-auto max-w-7xl px-4">
    <div className="customer-panel-heading"><span className="customer-panel-icon"><Truck size={27}/></span><div><small>من متجرنا… لباب بيتك</small><h2>وين وصل طلبك؟</h2></div></div>
    <div className="customer-track-card"><div className="customer-track-intro"><ShopIllustration kind="box" size={76}/><div><h3>تابع كل خطوة من طلبك</h3><p>اكتب رقم الطلب ورقم هاتفك المسجّل بالطلب.</p></div></div>
      <form onSubmit={e=>{e.preventDefault();void track();}} className="customer-track-form"><label><span><ScanLine size={16}/> رقم الطلب</span><input required value={orderNumber} onChange={e=>setOrderNumber(e.target.value)} placeholder="ALB-…" dir="ltr" className="input"/></label><label><span><Phone size={16}/> رقم الهاتف</span><input required type="tel" inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="07xx xxx xxxx" dir="ltr" className="input"/></label><button disabled={busy} className="customer-primary"><PackageSearch size={18}/>{busy?"جاري البحث…":"عرض حالة الطلب"}</button></form>
      {error&&<p role="alert" className="customer-panel-error">{error}</p>}
      {order&&<div className="customer-tracked-result"><div className="customer-tracked-summary"><div><small>رقم الطلب</small><b dir="auto">{order.orderNumber}</b></div><span>{order.status==="delivered"?"تم التوصيل":order.status==="shipping"?"في الطريق إليك":"جاري تجهيز طلبك"}</span><strong>{money(order.total)}</strong></div>
        <><style>{`
          @keyframes tracking-box-motion { 0%,65%,100% { transform:translateY(0) rotate(0); } 25% { transform:translateY(-3px) rotate(-9deg); } 45% { transform:translateY(-1px) rotate(6deg); } }
          @keyframes tracking-truck-motion { 0%,70%,100% { transform:translateX(0); } 25% { transform:translateX(4px); } 48% { transform:translateX(-4px); } }
          @keyframes tracking-check-motion { 0%,70%,100% { transform:scale(1); } 26% { transform:scale(1.23); } 48% { transform:scale(.95); } }
          @keyframes tracking-lid-lift { 0%,100% { transform:translateY(0); } 45% { transform:translateY(-5px) rotate(-8deg); } }
          @keyframes tracking-spark { 0%,100% { opacity:.35;transform:scale(.7); } 45% { opacity:1;transform:scale(1.2); } }
          @keyframes tracking-wheel-turn { to { transform:rotate(360deg); } }
          @keyframes tracking-truck-drive { 0%,100% { transform:translateX(-3px); } 50% { transform:translateX(3px) translateY(-1px); } }
          @keyframes tracking-road { 0%,100% { opacity:.25;transform:translateX(1px); } 50% { opacity:1;transform:translateX(-2px); } }
          @media (prefers-reduced-motion: no-preference) {
            .customer-tracking-steps [data-stage] svg:not(.tracking-art) { animation:var(--stage-motion) 2.4s ease-in-out infinite; animation-delay:var(--stage-delay,0s); transform-origin:center; }
            .customer-tracking-steps .tracking-art { overflow:visible; }
            .customer-tracking-steps .tracking-art g { transform-box:fill-box; transform-origin:center; }
            .customer-tracking-steps .tracking-package-body { animation:tracking-box-motion 2s ease-in-out infinite; }
            .customer-tracking-steps .tracking-package-lid { animation:tracking-lid-lift 2s ease-in-out infinite; }
            .customer-tracking-steps .tracking-package-spark { animation:tracking-spark 2s ease-in-out infinite; }
            .customer-tracking-steps .tracking-truck-body { animation:tracking-truck-drive 1.8s ease-in-out infinite; }
            .customer-tracking-steps .tracking-truck-wheel { animation:tracking-wheel-turn .9s linear infinite; }
            .customer-tracking-steps .tracking-truck-road { animation:tracking-road .9s linear infinite; }
            .customer-tracking-steps [data-stage="pending"] { --stage-motion:tracking-box-motion; }
            .customer-tracking-steps [data-stage="shipping"] { --stage-motion:tracking-truck-motion; --stage-delay:-.8s; }
            .customer-tracking-steps [data-stage="delivered"] { --stage-motion:tracking-check-motion; --stage-delay:-1.6s; }
          }
          .customer-tracking-steps li[data-stage="delivered"][data-complete="true"] { background:linear-gradient(140deg,#fff,#e7f8ed); border-color:#a7dfba; color:#187642; }
          .customer-tracking-steps li[data-stage="delivered"][data-complete="true"]>span { background:#d0f3dc; color:#108047; }
          .customer-tracking-steps li[data-stage="delivered"][data-complete="true"]>small { color:#187642; }
          .customer-tracking-steps li[data-stage="delivered"][data-complete="true"][aria-current="step"] { box-shadow:0 5px 15px #16834520; }
        `}</style><ol className="customer-tracking-steps">{steps.map((step,i)=>{return <li key={step.id} data-stage={step.id} data-complete={i<=active} aria-current={i===active?"step":undefined}><span><TrackingMotionIcon stage={step.id}/></span><b>{step.label}</b>{i===active&&<small>المرحلة الحالية</small>}</li>})}</ol></>
        <div className="customer-tracked-items">{order.items.filter(item=>item.status!=="rejected").map((item,i)=><div key={i}>{item.imageUrl?<img src={item.imageUrl} alt={item.productName} loading="lazy"/>:<span className="customer-tracked-placeholder"><ShoppingBag size={24}/></span>}<div><b>{item.productName}</b><small>{[item.colorName,item.size,item.age].filter(Boolean).join(" · ")}</small><small dir="auto">{item.productCode}</small></div><span>×{item.quantity}</span></div>)}</div>
      </div>}
    </div>
  </section>;
  return <section id="track-order" className="relative mx-auto my-8 max-w-7xl overflow-hidden px-4 py-10">
    <i className="absolute right-[8%] top-8 size-20 animate-pulse rounded-full bg-[#f8dce6]/70"/><i className="absolute bottom-4 left-[7%] size-28 animate-pulse rounded-full bg-[#dff0f8]/70 [animation-delay:400ms]"/>
    <div className="relative rounded-[2rem] border border-[#eadfd2] bg-white/90 p-5 shadow-sm md:p-8">
      <p className="font-bold text-[#b3797f]">وين وصل طلبك؟</p><h2 className="text-3xl font-black">تتبع الطلب</h2><p className="mt-2">اكتب رقم الطلب الذي وصلك في رسالة WhatsApp مع رقم هاتفك.</p>
      <div className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_auto]"><input value={orderNumber} onChange={e=>setOrderNumber(e.target.value)} placeholder="رقم الطلب: ALB-..." className="input uppercase"/><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="رقم الهاتف" className="input"/><button disabled={busy} onClick={track} className="rounded-2xl bg-[#d58fa7] px-7 py-3 font-black text-white disabled:opacity-50">{busy?"جاري البحث...":"تتبع الآن"}</button></div>
      {error&&<p className="mt-4 rounded-2xl bg-red-50 p-3 text-red-700">{error}</p>}
      {order&&<div className="mt-7 rounded-3xl bg-[#fff9fb] p-5">
        <div className="flex flex-wrap justify-between gap-2"><b>طلب {order.orderNumber}</b><b>{money(order.total)}</b></div>
        <div className="relative mt-7 grid grid-cols-3 gap-2 before:absolute before:right-[16%] before:left-[16%] before:top-6 before:h-1 before:rounded-full before:bg-[#eadfd2]">{steps.map((s,i)=>{const I=s.icon;return <div key={s.id} className="relative z-10 text-center"><span className={`mx-auto grid size-12 place-items-center rounded-full transition-all duration-700 ${i<=active?"scale-110 bg-[#d58fa7] text-white shadow-lg":"bg-white text-gray-400"}`}><I/></span><b className="mt-3 block text-sm">{s.label}</b></div>})}</div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">{order.items.filter(i=>i.status!=="rejected").map((i,n)=><div key={n} className="flex gap-3 rounded-2xl bg-white p-3">{i.imageUrl?<img src={i.imageUrl} className="size-16 rounded-xl object-cover" alt={i.productName}/>:<span className="grid size-16 place-items-center rounded-xl bg-[#dff0f8]"><Baby/></span>}<div><b>{i.productName}</b><small className="block">كود: {i.productCode||"—"} • الكمية: {i.quantity}</small><small>{[i.colorName,i.size,i.age].filter(Boolean).join(" • ")}</small></div></div>)}</div>
      </div>}
    </div>
  </section>
}
function Checkout({
  candy=false,
  cart,
  total,
  store,
  onSuccess,
}: {
  candy?:boolean;
  cart: Cart[];
  total: number;
  store: Record<string, string>;
  onSuccess: () => void;
}) {
  const [f, setF] = useState({ name: "", phone: "", governorate: "", address: "", landmark: "", notes: "" }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const delivery = !f.governorate ? 0 : f.governorate === "بغداد" ? +(store.baghdadDeliveryFee || 5000) : +(store.provinceDeliveryFee || 6000);
  const grandTotal = total + delivery;
  async function send() {
    if (!f.name || !f.phone || !f.governorate || !f.address)
      return setError("يرجى إكمال الاسم والهاتف والمحافظة والعنوان");
    setBusy(true);
    const r = await fetch("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        customerName: f.name,
        phone: f.phone,
        governorate: f.governorate,
        address: f.address,
        landmark: f.landmark,
        notes: f.notes,
        items: cart.map((x) => ({ variantId: x.variant.id, quantity: x.qty })),
      }),
    });
    const data = await r.json();
    setBusy(false);
    if (!r.ok) return setError(data.error || "تعذر تسجيل الطلب");
    const items = cart
      .map(
        (x, i) =>
          `${i + 1}- ${x.product.name}\nكود المنتج: ${x.product.sku}\nاللون: ${x.variant.colorName || "غير محدد"}\n${x.variant.age ? `العمر: ${x.variant.age}\n` : ""}${x.variant.size ? `المقاس: ${x.variant.size}\n` : ""}الكمية: ${x.qty}\nالمجموع: ${money(x.product.price * x.qty)}`,
      )
      .join("\n━━━━━━━━━━━━━━\n");
    const msg = `طلب جديد - ${store.storeName || "العبيدي لأناقة طفلك"}\nرقم الطلب: ${data.order.orderNumber}\nالاسم: ${f.name}\nالهاتف: ${f.phone}\nالمحافظة: ${f.governorate}\nالعنوان: ${f.address}\nأقرب نقطة دالة: ${f.landmark || "غير محدد"}\n--------------------\n${items}\n--------------------\nمجموع المنتجات: ${money(total)}\nالتوصيل: ${money(delivery)}\nمدة التوصيل: من 12 إلى 48 ساعة\nالمجموع الكلي: ${money(grandTotal)}\nالملاحظات: ${f.notes || "لا توجد ملاحظات"}\n\n${store.shippingTerms || ""}`;
    onSuccess();
    window.open(
      `https://wa.me/${store.whatsapp || "9647905068803"}?text=${encodeURIComponent(msg)}`,
    );
  }
  if(candy)return <aside className="customer-checkout">
    <div className="customer-panel-heading"><span className="customer-panel-icon"><NotebookPen size={25}/></span><div><small>خطوة صغيرة وتكتمل الفرحة</small><h3>إكمال الطلب</h3></div></div>
    <div className="customer-checkout-fields">
      {([["name","الاسم الكامل",UserRound],["phone","رقم الهاتف",Phone],["address","المنطقة والعنوان",MapPin]] as const).map(([key,label,Icon])=><label key={key} className=""><span><Icon size={15}/>{label}</span><input value={f[key]} type={key==="phone"?"tel":"text"} inputMode={key==="phone"?"tel":"text"} dir={key==="phone"?"ltr":undefined} onChange={e=>setF({...f,[key]:e.target.value})} className="input" placeholder={key==="phone"?"07xx xxx xxxx":label}/></label>)}
      <label className="customer-governorate"><span><Truck size={15}/> المحافظة والتوصيل</span><select value={f.governorate} onChange={e=>setF({...f,governorate:e.target.value})} className="input"><option value="">اختر المحافظة</option>{governorates.map(g=><option key={g}>{g}</option>)}</select></label>
    </div>
    <details className="customer-optional-fields"><summary><NotebookPen size={15}/> نقطة دالة أو ملاحظة (اختياري)</summary><div>{([["landmark","أقرب نقطة دالة"],["notes","ملاحظات الطلب"]] as const).map(([key,label])=><label key={key}><span>{label}</span><input className="input" value={f[key]} onChange={e=>setF({...f,[key]:e.target.value})} placeholder={label}/></label>)}</div></details>
    <div className="customer-order-totals"><div><span>المنتجات ({cart.reduce((n,item)=>n+item.qty,0)} قطعة)</span><b>{money(total)}</b></div><div><span>أجرة التوصيل</span><b>{f.governorate?money(delivery):"اختر المحافظة"}</b></div><div className="customer-grand-total"><span><CreditCard size={18}/> المجموع الكلي</span><strong>{money(grandTotal)}</strong></div></div>
    {store.shippingTerms&&<details className="customer-shipping-terms"><summary><PackageCheck size={17}/> شروط التوصيل والاستبدال</summary><p>{store.shippingTerms}</p></details>}
    {error&&<p role="alert" className="customer-panel-error">{error}</p>}
    <button disabled={!cart.length||busy} onClick={()=>{void send().catch(()=>setError("تعذر الاتصال، حاول مجدداً")).finally(()=>setBusy(false));}} className="customer-checkout-submit"><MessageCircle size={20}/>{busy?"جاري تسجيل الطلب…":"تأكيد الطلب عبر WhatsApp"}</button>
    <small className="customer-checkout-footnote">راجع الألوان والقياسات قبل تأكيد طلبك ♡</small>
  </aside>;
  return (
    <aside className="h-fit rounded-[2rem] bg-[#f1e6dc] p-5">
      <h3 className="text-xl font-black">إكمال الطلب</h3>
      {[
        ["name", "الاسم الكامل"],
        ["phone", "رقم الهاتف"],
      ].map(([k, l]) => (
        <input key={k} placeholder={l} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="input" />
      ))}
      <select value={f.governorate} onChange={(e)=>setF({...f,governorate:e.target.value})} className="input">
        <option value="">اختر المحافظة</option>
        {governorates.map(g=><option key={g}>{g}</option>)}
      </select>
      {[
        ["address", "المنطقة والعنوان"],
        ["landmark", "أقرب نقطة دالة (اختياري)"],
        ["notes", "ملاحظات (اختياري)"],
      ].map(([k, l]) => (
        <input
          key={k}
          placeholder={l}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
          className="input"
        />
      ))}
      {error && <p className="mt-3 text-red-600">{error}</p>}
      <div className="mt-5 space-y-2 border-t pt-4">
        <div className="flex justify-between"><span>مجموع المنتجات</span><b>{money(total)}</b></div>
        <div className="flex justify-between"><span>التوصيل</span><b>{delivery ? money(delivery) : "اختر المحافظة"}</b></div>
        <p className="text-sm">⏱ مدة التوصيل من 12 إلى 48 ساعة</p>
        <div className="flex justify-between text-xl"><b>المجموع الكلي</b><b>{money(grandTotal)}</b></div>
      </div>
      {store.shippingTerms && <details className="mt-4 rounded-2xl bg-white/60 p-3 text-sm"><summary className="cursor-pointer font-bold">شروط الشحن والاستبدال</summary><p className="mt-2 whitespace-pre-line leading-6">{store.shippingTerms}</p></details>}
      <button
        disabled={!cart.length || busy}
        onClick={send}
        className="mt-5 w-full rounded-full bg-[#25a85a] py-3 font-black text-white disabled:opacity-40"
      >
        {busy ? "جاري تسجيل الطلب..." : "إرسال الطلب عبر WhatsApp"}
      </button>
    </aside>
  );
}

function Price({product:p}:{product:Product}){return <span className="inline-flex flex-wrap items-center gap-2">{p.oldPrice!=null&&p.oldPrice>p.price&&<del className="text-xs font-normal text-stone-400">{money(p.oldPrice)}</del>}<b className="text-[#a43b67]">{money(p.price)}</b>{!!p.discountPercent&&<small className="rounded-full bg-rose-100 px-2 py-1 text-[10px] text-rose-700">خصم {p.discountPercent}%</small>}</span>}

function ModernCampaign({banners,banner:current,style:s,count,index,onChange,store,productCount}:{banners:Banner[];banner?:Banner;style:BannerStyle;count:number;index:number;onChange:(index:number)=>void;store:Record<string,string>;productCount:number}) {
  const [start,setStart]=useState<{x:number;y:number}|null>(null);
  const slides=count?Array.from(new Set([index,(index+1)%count,(index-1+count)%count])).map(i=>({item:banners[i],position:i})):[];
  const hasMedia=!!current?.imageUrl||(s.mediaType==='video'&&!!s.videoUrl);
  return <article className={`customer-campaign ${hasMedia?'':'campaign-no-media'}`} aria-label="عروض وبنرات المتجر" onTouchStart={e=>setStart({x:e.touches[0].clientX,y:e.touches[0].clientY})} onTouchCancel={()=>setStart(null)} onTouchEnd={e=>{if(!start||count<2)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)*1.25)onChange((index+(dx<0?1:-1)+count)%count);setStart(null);}}>
    <BabyParade variant="corners"/>
    <div className={`customer-campaign-grid ${s.imagePosition==='right'?'campaign-media-right':''}`}>
      <div className="customer-campaign-copy" style={{textAlign:s.textAlign==='center'?'center':'right'}}>
        
        <h1>{current?.title||store.storeName||'العبيدي لأناقة طفلك'}</h1>
        <p>{current?.subtitle||""}</p>
        <div className="customer-campaign-actions"><a href={current?.buttonLink||'#products'} className="customer-primary"><ShoppingBag size={18}/>{current?.buttonText||'تسوق المنتجات'}</a>{s.secondButtonText&&<a href={s.secondButtonLink||'#categories'} className="customer-secondary"><LayoutGrid size={17}/>{s.secondButtonText}</a>}</div>
        {s.showStats&&<div className="customer-campaign-stats">{[[s.stat1Value,s.stat1Label,Clock3],[s.stat2Value==='تلقائي'?`${productCount}+`:s.stat2Value,s.stat2Label,ShoppingBag],[s.stat3Value==='تلقائي'?money(+(store.baghdadDeliveryFee||5000)):s.stat3Value,s.stat3Label,Truck]].filter(([,label])=>!/توصيل|شحن|ساعة|منتج/.test(String(label))).map(([value,label,Icon],i)=>{const I=Icon as typeof Truck;return <div key={i}><I size={19}/><span><b>{value as string}</b><small>{label as string}</small></span></div>})}</div>}
      </div>
      <div className="customer-campaign-media campaign-stage" aria-live="off">{slides.map(({item,position})=>{const media={...defaultBannerStyle,...item.style},active=position===index;return <div key={item.id} className={`campaign-slide ${active?'is-active':''}`} aria-hidden={!active}><BannerMedia imageUrl={item.imageUrl} videoUrl={media.videoUrl} mediaType={media.mediaType} alt={item.title||'بنر المتجر'} active={active} preload={active||position===(index+1)%count?'auto':'metadata'} priority={active} className={`campaign-visual campaign-${media.imageAspect}`}/></div>})}</div>
    </div>
    {count>1&&<div className="customer-campaign-navigation"><button aria-label="البنر السابق" onClick={()=>onChange((index-1+count)%count)}><ChevronRight size={18}/></button><div>{Array.from({length:count},(_,i)=><button key={i} aria-label={`عرض البنر ${i+1}`} aria-current={index===i?'true':undefined} onClick={()=>onChange(i)}/>)}</div><button aria-label="البنر التالي" onClick={()=>onChange((index+1)%count)}><ChevronLeft size={18}/></button></div>}
  </article>;
}
