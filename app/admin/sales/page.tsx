"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Archive, ArrowRight, Check, CheckCircle2, Clock, RotateCcw, Trash2, Truck, X } from "lucide-react";
type Item = {
  id: number;
  productId?: number;
  variantId?: number;
  productName: string;
  productCode?: string;
  imageUrl?: string;
  colorName?: string;
  size?: string;
  age?: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  status: string;
  inventoryApplied: boolean;
};
type Order = {
  id: number;
  orderNumber: string;
  customerName: string;
  phone: string;
  governorate?: string;
  address: string;
  landmark?: string;
  deliveryFee: number;
  total: number;
  notes?: string;
  status: string;
  inventoryApplied: boolean;
  createdAt: string;
  items: Item[];
};
const money = (n: number) => new Intl.NumberFormat("ar-IQ").format(n) + " د.ع";
export default function Sales() {
  const orderActionBusy=useRef(false);
  const [actionNotice,setActionNotice]=useState<{orderId:number;text:string}|null>(null);
  const [orders, setOrders] = useState<Order[]>([]),
    [notice, setNotice] = useState(""),
    [working,setWorking]=useState(""),
    [view,setView]=useState<"active"|"archive">("active");
  async function load() {
    const r = await fetch("/api/orders",{cache:"no-store"});
    if (r.status === 401) {
      location.href = `/admin?next=${encodeURIComponent(location.pathname + location.hash)}`;
      return;
    }
    setOrders((await r.json()).orders || []);
  }
  useEffect(() => {
    if (new URLSearchParams(location.search).get("view") === "archive") setView("archive");
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);
  const items = orders.flatMap((o) => o.items),
    pending = items.filter((i) => i.status === "pending"),
    sold = items.filter((i) => i.inventoryApplied),
    total = sold.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
    profit = sold.reduce(
      (s, i) => s + (i.unitPrice - i.unitCost) * i.quantity,
      0,
    ),
    activeOrders = orders.filter((o) => o.status !== "delivered"),
    archivedOrders = orders.filter((o) => o.status === "delivered"),
    displayedOrders = view === "archive" ? archivedOrders : activeOrders;
  function changeView(next: "active" | "archive") {
    setView(next);
    const url = new URL(location.href);
    if (next === "archive") url.searchParams.set("view", "archive");
    else url.searchParams.delete("view");
    history.replaceState(null, "", url.pathname + url.search);
  }
  async function itemAction(o: Order, item: Item, action: string) {
    const key=`${action}-${item.id}`;setWorking(key);setNotice("");
    try { const r = await fetch(`/api/orders/${o.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, itemId: item.id }),
      });
    const x = await r.json().catch(()=>({error:"تعذر قراءة استجابة الموقع"}));
    if(r.status===401){location.href=`/admin?next=${encodeURIComponent(location.pathname+location.hash)}`;return;}
    setNotice(
      r.ok
        ? action === "approveItem"
          ? "تم تأكيد هذا المنتج فقط، نُقص من المخزن واحتُسب ربحه"
          : action === "rejectItem"
            ? "تم إلغاء هذا المنتج بدون تغيير المخزون"
            : "تم التراجع وإرجاع الكمية"
        : x.error || "تعذر تنفيذ العملية",
    );
    if (r.ok) await load();
    } catch { setNotice("تعذر تنفيذ العملية. تحقق من الاتصال وحاول مرة ثانية"); }
    finally {setWorking("");}
  }
  async function orderAction(o:Order,action:"markDelivered"|"undoPurchase"){
    if(orderActionBusy.current||working)return;
    const undo=action==="undoPurchase";
    if(!undo&&!confirm("هل استلم الزبون الطلب فعلاً؟ تأكد من التسليم قبل التأكيد النهائي."))return;
    setActionNotice(null);orderActionBusy.current=true;setWorking(`${action}-${o.id}`);setNotice("");
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const r=await fetch(`/api/orders/${o.id}`,{method:"PATCH",signal:controller.signal,headers:{"content-type":"application/json"},body:JSON.stringify({action})}),x=await r.json();
      if(!r.ok)throw Error(x.error||"تعذر تحديث الطلب");
      setNotice(undo?"تم التراجع عن تأكيد الشراء، رجعت الكميات وتصححت المبيعات. نفس الطلب رجع لمرحلة شركة الشحن وتقدر تأكد استلامه بعد التسليم.":"تم تأكيد استلام الزبون ونقل الطلب للأرشيف");
      setOrders(current=>current.map(order=>order.id===o.id?{...order,status:undo?"shipping":"delivered",inventoryApplied:!undo,items:order.items.map(item=>({...item,inventoryApplied:undo?false:item.status==="approved"?true:item.inventoryApplied}))}:order));
      if(undo)changeView("active");
      void load().catch(()=>{});
    }catch(error){const text=controller.signal.aborted?"تعذر التأكد من نتيجة الإرجاع بسبب تأخر الاتصال. أعد المحاولة بأمان؛ الكميات لن تتكرر.":error instanceof Error?error.message:"تعذر تحديث الطلب، تحقق من الاتصال";setNotice(text);setActionNotice({orderId:o.id,text});}
    finally{clearTimeout(timeout);orderActionBusy.current=false;setWorking("");}
  }
  async function remove(id: number) {
    if (!confirm("حذف الطلب؟ المنتجات المؤكدة سترجع كمياتها للمخزن.")) return;
    setWorking(`delete-${id}`);setNotice("");
    try {
      const r=await fetch(`/api/orders/${id}`, { method: "DELETE" });
      if (r.ok) {
        setOrders((current)=>current.filter((order)=>order.id!==id));
        setNotice("تم حذف الطلب");
        void load();
      } else {const x=await r.json().catch(()=>({}));setNotice(x.error||"تعذر حذف الطلب");}
    } catch {setNotice("تعذر حذف الطلب، تحقق من الاتصال وحاول مرة ثانية");}
    finally {setWorking("");}
  }
  return (
    <main dir="rtl" className="admin-main sales-page relative min-h-screen overflow-hidden bg-[#fff9fb] p-4 md:p-8">
      
      <div className="mx-auto max-w-6xl">
        <a href="/admin" className="inline-flex gap-2">
          <ArrowRight /> رجوع للوحة
        </a>
        <div className="mt-5 flex flex-wrap justify-between gap-3">
          <h1 className="text-3xl font-black">الطلبات والمبيعات</h1>
          {pending.length > 0 && (
            <span className="rounded-full bg-[#f8dce6] px-4 py-2 font-bold">
              <Clock className="inline" /> {pending.length} منتج ينتظر قرارك
            </span>
          )}
        </div>
        <div className="sales-view-tabs mt-5 grid grid-cols-2 gap-3 rounded-3xl bg-white p-2 shadow-sm">
          <button type="button" onClick={()=>changeView("active")} className={`rounded-2xl px-4 py-3 font-black transition ${view==="active"?"bg-[#55434c] text-white":"bg-[#fff9fb] text-[#55434c]"}`}>
            الطلبات الحالية ({activeOrders.length})
          </button>
          <button type="button" onClick={()=>changeView("archive")} className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 font-black transition ${view==="archive"?"bg-[#55434c] text-white":"bg-[#fff9fb] text-[#55434c]"}`}>
            <Archive className="size-5"/> الأرشيف ({archivedOrders.length})
          </button>
        </div>
        {notice && <p className="my-4 rounded-xl bg-[#dff0f8] p-3">{notice}</p>}
        <div className="sales-metrics my-6 grid gap-4 sm:grid-cols-4">
          <Card label="منتجات تنتظر" value={pending.length + ""} />
          <Card
            label="قطع مباعة"
            value={sold.reduce((s, i) => s + i.quantity, 0) + ""}
          />
          <Card label="إجمالي سعر المبيع" value={money(total)} />
          <Card label="صافي الأرباح" value={money(profit)} />
        </div>
        {view === "active" ? (
          <p className="mb-5 rounded-2xl bg-amber-50 p-4">
            وافق أو ارفض كل منتج بصورة مستقلة. فقط المنتج الذي تضغط عليه «تم شراء
            المنتج» ينقص من المخزن ويدخل ضمن المبيعات والأرباح.
          </p>
        ) : (
          <p className="mb-5 rounded-2xl bg-emerald-50 p-4 text-emerald-800">
            هنا تحفظ الطلبات التي تم توصيلها، مع جميع تفاصيل الزبون والمنتجات والمبالغ والأرباح.
          </p>
        )}
        <div className="space-y-4">
          {displayedOrders.length === 0 ? (
            <p className="rounded-3xl bg-white p-8 text-center">
{view === "archive" ? "لا توجد طلبات مؤرشفة بعد." : "لا توجد طلبات حالية."}
            </p>
          ) : (
            displayedOrders.map((o) => (
              <article
                id={`order-${o.id}`}
                key={o.id}
                className="relative scroll-mt-6 overflow-hidden rounded-3xl bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                
                <div className="flex justify-between gap-3">
                  <div>
                    <b>{o.orderNumber}</b>
                    <p>
                      {o.customerName} • {o.phone}
                    </p>
                    <p>{o.governorate && `${o.governorate} • `}{o.address}</p>
                    {o.landmark && <p>أقرب نقطة دالة: {o.landmark}</p>}
                    <p>التوصيل: {money(o.deliveryFee || 0)} • المجموع الكلي: {money(o.total)}</p>
                    <small>
                      {new Date(o.createdAt).toLocaleString("ar-IQ")}
                    </small>
                  </div>
                  {view === "active" && <button
                    type="button"
                    disabled={!!working}
                    onClick={() => remove(o.id)}
                    className="inline-flex min-h-12 min-w-28 touch-manipulation items-center justify-center gap-2 rounded-xl bg-red-100 px-4 py-3 font-black text-red-700 shadow-sm transition active:scale-95 disabled:cursor-wait disabled:opacity-60"
                  >
                    <Trash2 className={working===`delete-${o.id}`?"animate-pulse":""} />
                    {working===`delete-${o.id}`?"جاري الحذف…":"حذف الطلب"}
                  </button>}
                </div>
                <div className="my-5 grid grid-cols-3 gap-2 rounded-3xl bg-[#fff9fb] p-4 text-center">
                  <div className={o.status==="pending"?"text-[#b56d86]":"text-emerald-700"}><Clock className="mx-auto mb-1"/><b className="text-xs">في المخزن</b></div>
                  <div className={o.status==="shipping"||o.status==="delivered"?"text-emerald-700":"text-gray-400"}><Truck className="mx-auto mb-1"/><b className="text-xs">شركة الشحن</b></div>
                  <div className={o.status==="delivered"?"text-emerald-700":"text-gray-400"}><CheckCircle2 className="mx-auto mb-1"/><b className="text-xs">وصل للزبون</b></div>
                </div>
                {o.status==="delivered"&&<div className="mb-4 rounded-2xl border-2 border-amber-200 bg-amber-50 p-3">
                  <button type="button" disabled={!!working} onClick={()=>orderAction(o,"undoPurchase")} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 font-black text-white disabled:opacity-50"><RotateCcw className="size-5"/>{working===`undoPurchase-${o.id}`?"جاري التراجع…":"رجوع إلى شركة الشحن"}</button>
                  <p className="mt-2 text-center text-xs text-amber-900">تراجع عن تأكيد الشراء؛ نفس الطلب يبقى بمواده وأعداده.</p>
                </div>}
                {actionNotice?.orderId===o.id&&<p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 font-bold text-red-700">{actionNotice.text}</p>}
                <div className="mt-4 divide-y">
                  {o.items.map((i) => (
                    <div
                      key={i.id}
                      className={`py-4 ${i.status === "pending" ? "bg-amber-50/50" : ""}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {i.imageUrl ? <img src={i.imageUrl} alt={i.productName} className="size-24 rounded-2xl border object-cover" /> : <div className="grid size-24 place-items-center rounded-2xl bg-gray-100">بدون صورة</div>}
                          <div>
                          <b>{i.productName}</b>
                          <p className="font-bold text-[#b56d86]">كود المنتج: {i.productCode || "—"}</p>
                          <p>
                            {i.colorName || "بدون لون"}{" "}
                            {i.size && `• ${i.size}`} {i.age && `• ${i.age}`} •
                            الكمية {i.quantity}
                          </p>
                          <p>
                            المبيع: {money(i.unitPrice * i.quantity)}{" "}
                            {i.inventoryApplied && (
                              <b className="mr-3 text-emerald-700">
                                الربح:{" "}
                                {money((i.unitPrice - i.unitCost) * i.quantity)}
                              </b>
                            )}
                          </p>
                          </div>
                        </div>
                        {view === "active" && <div className="flex flex-wrap gap-2">
                          {i.status === "pending" && (
                            <>
                              <button
                                type="button"
                                disabled={!!working}
                                onClick={() => itemAction(o, i, "approveItem")}
                                className="inline-flex gap-2 rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white disabled:opacity-50"
                              >
                                <Check /> {working===`approveItem-${i.id}`?"جاري التأكيد...":"تم شراء المنتج"}
                              </button>
                              <button
                                type="button"
                                disabled={!!working}
                                onClick={() => itemAction(o, i, "rejectItem")}
                                className="inline-flex gap-2 rounded-xl bg-red-50 px-4 py-3 text-red-700 disabled:opacity-50"
                              >
                                <X /> {working===`rejectItem-${i.id}`?"جاري الإلغاء...":"ألغي المنتج"}
                              </button>
                            </>
                          )}
                          {i.status === "approved" && (
                            <>
                              <span className="rounded-full bg-emerald-100 px-3 py-2">
                                {i.inventoryApplied?"تم البيع":"بانتظار تأكيد استلام الزبون"}
                              </span>
                              <button
                                type="button"
                                disabled={!!working}
                                onClick={() => itemAction(o, i, "undoItem")}
                                className="inline-flex gap-2 rounded-xl bg-gray-100 px-3 py-2"
                              >
                                <RotateCcw /> تراجع
                              </button>
                            </>
                          )}
                          {i.status === "rejected" && (
                            <>
                              <span className="rounded-full bg-red-100 px-3 py-2">
                                ملغي
                              </span>
                              <button
                                type="button"
                                disabled={!!working}
                                onClick={() => itemAction(o, i, "undoItem")}
                                className="inline-flex gap-2 rounded-xl bg-gray-100 px-3 py-2"
                              >
                                <RotateCcw /> إعادة للمراجعة
                              </button>
                            </>
                          )}
                        </div>}
                      </div>
                    </div>
                  ))}
                </div>
                {o.notes && <p className="mt-3">ملاحظات: {o.notes}</p>}
                {o.status === "shipping" && <button type="button" disabled={!!working} onClick={()=>orderAction(o,"markDelivered")} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#d58fa7] py-3 font-black text-white disabled:opacity-50"><CheckCircle2/> تأكيد الشراء — استلم الزبون الطلب</button>}
                {o.status === "delivered" && <p className="mt-4 rounded-2xl bg-emerald-50 p-3 text-center font-black text-emerald-700">✓ تم توصيل الطلب وتأكيد وصوله</p>}

              </article>
            ))
          )}
        </div>
      </div>
    </main>
  );
}
function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl bg-white p-5">
      <p>{label}</p>
      <b className="text-2xl">{value}</b>
    </div>
  );
}
