import {env} from 'cloudflare:workers';
import {cookies} from 'next/headers';
import {requireAdmin} from '@/lib/auth';
import {revokeToken,event,sameOrigin} from '@/lib/leo-security';
export async function POST(request:Request){if(!sameOrigin(request))return Response.json({error:'طلب غير مسموح'},{status:403});const user=await requireAdmin(),jar=await cookies(),token=jar.get('admin_session')?.value;if(token)await revokeToken(env.DB,token);jar.set('admin_session','',{httpOnly:true,secure:true,sameSite:'strict',path:'/',maxAge:0});if(user)await event(env.DB,'logout',String(user.adminId),request.headers);return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}})}
