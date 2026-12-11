import {env} from 'cloudflare:workers';
import {requireAdmin} from '@/lib/auth';
export async function POST(req:Request){
 if(!await requireAdmin())return Response.json({error:'غير مخول'},{status:401});
 const form=await req.formData(),file=form.get('file');
 const types:Record<string,string>={'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'};
 if(!(file instanceof File)||!types[file.type]||file.size<1||file.size>30*1024*1024)return Response.json({error:'اختر فيديو MP4 أو WebM أو MOV بحجم لا يتجاوز 30MB. يفضّل MP4 لأفضل توافق.'},{status:400});
 const key=`banners/videos/${crypto.randomUUID()}.${types[file.type]}`;
 await env.BUCKET.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type}});
 return Response.json({key,url:`/api/images/${key}`,mediaType:'video'});
}
