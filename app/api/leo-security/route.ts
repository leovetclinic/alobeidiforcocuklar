import {env} from 'cloudflare:workers';
import {cookies} from 'next/headers';
import {requireAdmin} from '@/lib/auth';
import {snapshot,revokeDevice,setup,event,sameOrigin,shopSecurityContact} from '@/lib/leo-security';
export const dynamic='force-dynamic';
const json=(x:unknown,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export async function GET(request:Request){
 const admin=await requireAdmin();if(!admin)return json({error:'غير مخول'},401);
 const input=Number(new URL(request.url).searchParams.get('before')),before=Number.isSafeInteger(input)&&input>0?input:undefined;
 const token=(await cookies()).get('admin_session')?.value;
 const shop=await snapshot(env.DB,token,before);
 return json({shop:{...shop,contactPhone:await shopSecurityContact(env.DB)}});
}
export async function POST(request:Request){
 const admin=await requireAdmin();if(!admin)return json({error:'غير مخول'},401);
 if(!sameOrigin(request))return json({error:'طلب غير مسموح'},403);
 try{
  const body=await request.json();
  if(body.site!=='shop'||!['revoke','unlock'].includes(body.action))return json({error:'طلب غير صحيح'},400);
  if(body.action==='revoke'&&(typeof body.id!=='string'||!body.id||body.id.length>100))return json({error:'جلسة غير صحيحة'},400);
  await setup(env.DB);
  const actor=await env.DB.prepare('SELECT username FROM admins WHERE id=?').bind(admin.adminId).first<{username:string}>();
  if(body.action==='revoke')await revokeDevice(env.DB,body.id);
  else await env.DB.prepare('DELETE FROM leo_security_attempts').run();
  await event(env.DB,body.action==='revoke'?'session_revoked':'unlocked',actor?.username||'مدير العبيدي',request.headers,body.id||'');
  return json({ok:true});
 }catch{return json({error:'تعذّر تنفيذ الطلب'},400)}
}

