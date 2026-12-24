import {verifyLogin} from "@/lib/auth";
import {cookies} from "next/headers";
import {env} from "cloudflare:workers";
import {sameOrigin,reserveLogin,resetLogin,blocked,event,shopSecurityContact} from "@/lib/leo-security";
export async function POST(req:Request){try{
 if(!sameOrigin(req))return Response.json({error:"طلب غير مسموح"},{status:403});
 const body=await req.json();
 if(typeof body.username!=="string"||!body.username.trim()||body.username.length>80||typeof body.password!=="string"||!body.password||body.password.length>200)return Response.json({error:"أدخل اسم المستخدم وكلمة السر"},{status:400});
 const attempt=await reserveLogin(env.DB,body.username,req.headers);
 if(!attempt.allowed){await event(env.DB,"login_blocked",body.username,req.headers);return blocked(attempt.retryAfter,await shopSecurityContact(env.DB))}
 const token=await verifyLogin(body.username,body.password);
 if(!token){await event(env.DB,attempt.attempts>=3?"login_locked":"login_failed",body.username,req.headers);return attempt.attempts>=3?blocked(attempt.retryAfter,await shopSecurityContact(env.DB)):Response.json({error:"اسم المستخدم أو كلمة السر غير صحيحة"},{status:401})}
 await resetLogin(env.DB,attempt.keys);
 (await cookies()).set("admin_session",token,{httpOnly:true,secure:true,sameSite:"strict",path:"/",maxAge:2592000});
 await event(env.DB,"login",body.username,req.headers);
 return Response.json({ok:true},{headers:{"Cache-Control":"no-store"}});
}catch{return Response.json({error:"تعذّر تسجيل الدخول مؤقتاً"},{status:503})}}

