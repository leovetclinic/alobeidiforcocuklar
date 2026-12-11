import {env} from 'cloudflare:workers';
import {requireAdmin} from '@/lib/auth';
const types:Record<string,string>={'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov','video/x-m4v':'mp4'};
function videoType(type:string,name:string){type=(type||'').split(';')[0].trim().toLowerCase();if(type==='video/x-m4v')return 'video/mp4';if(types[type])return type;if(!type||type==='application/octet-stream')return /\.(mp4|m4v)$/i.test(name)?'video/mp4':/\.mov$/i.test(name)?'video/quicktime':/\.webm$/i.test(name)?'video/webm':'';return '';}
export async function POST(req:Request){
 if(!await requireAdmin())return Response.json({error:'غير مخول'},{status:401});
 try{
  const url=new URL(req.url||'https://local/api/banners/video'),action=url.searchParams.get('action');
  if(action==='init'){
   const x=await req.json(),type=videoType(x.type,x.name);if(!type)return Response.json({error:'هذا الفيديو يحتاج تحويل صيغة أولاً'},{status:400});
   const key=`banners/videos/${crypto.randomUUID()}.${types[type]}`,upload=await env.BUCKET.createMultipartUpload(key,{httpMetadata:{contentType:type}});
   return Response.json({key,uploadId:upload.uploadId});
  }
  if(action){
   const key=url.searchParams.get('key')||'',uploadId=url.searchParams.get('uploadId')||'';
   if(!/^banners\/videos\/[a-f0-9-]+\.(mp4|mov|webm)$/.test(key)||!uploadId)return Response.json({error:'جلسة رفع غير صالحة'},{status:400});
   const upload=env.BUCKET.resumeMultipartUpload(key,uploadId);
   if(action==='abort'){await upload.abort();return Response.json({ok:true});}
   if(action==='part'){
    const number=Number(url.searchParams.get('partNumber'));if(!Number.isInteger(number)||number<1||number>10000)return Response.json({error:'رقم جزء غير صالح'},{status:400});
    const bytes=await req.arrayBuffer();if(!bytes.byteLength||bytes.byteLength>16*1024*1024)return Response.json({error:'حجم جزء الرفع غير صالح'},{status:400});
    const part=await upload.uploadPart(number,bytes);return Response.json({partNumber:number,etag:part.etag});
   }
   if(action==='complete'){
    const {parts}=await req.json();if(!Array.isArray(parts)||!parts.length||parts.length>10000||parts.some((p:any,i:number)=>p.partNumber!==i+1||typeof p.etag!=='string'||!p.etag))return Response.json({error:'أجزاء الفيديو غير مكتملة'},{status:400});
    await upload.complete(parts);return Response.json({key,url:`/api/images/${key}`,mediaType:'video'});
   }
   return Response.json({error:'طلب رفع غير صالح'},{status:400});
  }
  let bytes:ArrayBuffer,type='',name='';const header=req.headers?.get('content-type')||'';
  if(!req.headers||header.includes('multipart/form-data')){const form=await req.formData(),file=form.get('file');if(!(file instanceof File))return Response.json({error:'لم يصل ملف الفيديو'},{status:400});type=file.type;name=file.name;bytes=await file.arrayBuffer();}
  else{type=header;name=decodeURIComponent(req.headers.get('x-video-name')||'');bytes=await req.arrayBuffer();}
  type=videoType(type,name);if(!type||!bytes.byteLength||bytes.byteLength>30*1024*1024)return Response.json({error:'لم يصل فيديو صالح. أعد اختيار الملف.'},{status:400});
  const key=`banners/videos/${crypto.randomUUID()}.${types[type]}`;await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:type}});
  return Response.json({key,url:`/api/images/${key}`,mediaType:'video',size:bytes.byteLength});
 }catch{return Response.json({error:'تعذر استلام أو تخزين الفيديو. أعد المحاولة؛ لم يتم حفظ بنر فارغ.'},{status:500});}
}
