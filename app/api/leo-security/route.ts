import {env} from 'cloudflare:workers';
import {importLegacySessions} from '@/lib/auth';
import {snapshot,revokeDevice,setup,event,bridgeAuthorized} from '@/lib/leo-security';
const json=(x:unknown,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}});
async function authorized(request:Request){return bridgeAuthorized((env as unknown as Record<string,string>).LEO_SECURITY_BRIDGE_SECRET||'',request.headers.get('Authorization')||'')}
export async function GET(request:Request){if(!await authorized(request))return json({error:'غير مخول'},401);await importLegacySessions();const input=Number(new URL(request.url).searchParams.get('before')),before=Number.isSafeInteger(input)&&input>0?input:undefined;return json(await snapshot(env.DB,'',before))}
export async function POST(request:Request){
 if(!await authorized(request))return json({error:'غير مخول'},401);
 try{const body=await request.json();await setup(env.DB);
 if(body.action==='revoke'&&typeof body.id==='string'&&body.id.length<=100)await revokeDevice(env.DB,body.id);
 else if(body.action==='unlock')await env.DB.prepare('DELETE FROM leo_security_attempts').run();
 else return json({error:'طلب غير صحيح'},400);
 await event(env.DB,body.action==='revoke'?'session_revoked':'unlocked','مدير عيادة ليو',request.headers,body.id||'');return json({ok:true});
 }catch{return json({error:'تعذّر تنفيذ الطلب'},400)}
}
