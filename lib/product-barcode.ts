// The printed store QR stays independent of the manufacturer's barcode.
export const scanModes=[
 ["auto","تلقائي — جميع الأنواع"],["QR_CODE","QR Code"],["EAN_13","EAN-13"],["EAN_8","EAN-8"],["UPC_A","UPC-A"],["UPC_E","UPC-E"],
 ["CODE_128","Code 128"],["CODE_39","Code 39"],["CODE_93","Code 93"],["ITF","ITF"],["CODABAR","Codabar"],
 ["DATA_MATRIX","Data Matrix"],["PDF_417","PDF417"],["AZTEC","Aztec"],["RSS_14","GS1 DataBar"],["RSS_EXPANDED","GS1 DataBar Expanded"],["MAXICODE","MaxiCode"],["UPC_EAN_EXTENSION","UPC/EAN Extension"]
] as const;
export type ScanMode=typeof scanModes[number][0];
export function scanFormats<T extends Record<Exclude<ScanMode,"auto">,number>>(mode:ScanMode,formats:T){
 return mode==="auto"?scanModes.slice(1).map(([key])=>formats[key as Exclude<ScanMode,"auto">]):[formats[mode]];
}
export function scanBox(mode:ScanMode,w:number,h:number){
 const side=Math.max(50,Math.min(340,Math.floor(Math.min(w,h)*.8)));
 return {width:mode==="QR_CODE"?side:Math.max(50,Math.min(560,Math.floor(w*.92))),height:side};
}
export function normalizeBarcode(value:unknown):string|null{
 if(value===null||value===undefined||value==="")return null;
 if(typeof value!=="string"||value.length>256||/[\u0000-\u001c\u001e-\u001f\u007f]/.test(value))throw new Error("الباركود غير صالح");
 return value.trim()||null;
}
type CatalogCode={id:number;sku:string;barcode?:string|null};
export function resolveSaleCode<T extends CatalogCode>(products:T[],value:string,format:string){
 const code=value.trim();
 const legacy=products.find(p=>code===String(p.id)||code===`ALB-P${p.id}`);
 if(format==="QR_CODE"&&legacy)return {product:legacy,ambiguous:false};
 const alternate=(format==="EAN_13"||format==="UPC_A")?(/^0\d{12}$/.test(code)?code.slice(1):/^\d{12}$/.test(code)?"0"+code:undefined):undefined;
 const exact=products.filter(p=>p.barcode===code||p.sku===code||(alternate!==undefined&&(p.barcode===alternate||p.sku===alternate)));
 if(exact.length>1)return {product:undefined,ambiguous:true};
 return {product:exact[0]||(!format?legacy:undefined),ambiguous:false};
}
