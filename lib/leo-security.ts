// Server-only: never export database rows, credential material or bearer tokens to clients.
export interface Statement { bind(...values:unknown[]):Statement; first<T=Record<string,unknown>>():Promise<T|null>; all<T=Record<string,unknown>>():Promise<{results?:T[]}>; run():Promise<unknown> }
export interface SecurityDB {prepare(sql:string):Statement;batch(statements:Statement[]):Promise<unknown>}
const initialized=new WeakMap<object,Promise<void>>();
export const LOCK_MS=15*60*1000;
export const CONTACT_PHONE='9647905068803';
export async function shopSecurityContact(db:SecurityDB){
 try{
  const row=await db.prepare("SELECT value FROM settings WHERE key='whatsapp'").first<{value:string}>();
  let phone=String(row?.value||'').trim().replace(/[\s()+.-]/g,'');
  if(phone.startsWith('00'))phone=phone.slice(2);
  if(/^07\d{9}$/.test(phone))phone='964'+phone.slice(1);
  if(/^7\d{9}$/.test(phone))phone='964'+phone;
  return /^9647\d{9}$/.test(phone)?phone:CONTACT_PHONE;
 }catch{return CONTACT_PHONE}
}
export function setup(db:SecurityDB){let p=initialized.get(db);if(!p){p=db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS leo_security_sessions(id TEXT PRIMARY KEY,token_hash TEXT UNIQUE NOT NULL,user_id TEXT NOT NULL,username TEXT NOT NULL,role TEXT NOT NULL,device TEXT NOT NULL,ip TEXT NOT NULL,created_at INTEGER NOT NULL,last_seen INTEGER NOT NULL,expires_at INTEGER NOT NULL,revoked_at INTEGER)'),
 db.prepare('CREATE INDEX IF NOT EXISTS leo_security_active ON leo_security_sessions(expires_at,revoked_at)'),
 db.prepare('CREATE TABLE IF NOT EXISTS leo_security_attempts(id TEXT PRIMARY KEY,attempts INTEGER NOT NULL,until_at INTEGER NOT NULL)'),
 db.prepare('CREATE TABLE IF NOT EXISTS leo_security_events(id TEXT PRIMARY KEY,at INTEGER NOT NULL,action TEXT NOT NULL,username TEXT NOT NULL,device TEXT NOT NULL,ip TEXT NOT NULL,target TEXT NOT NULL)'),
 db.prepare('CREATE INDEX IF NOT EXISTS leo_security_events_time ON leo_security_events(at)'),
 ]).then(()=>{}).catch(e=>{initialized.delete(db);throw e});initialized.set(db,p)}return p}
export async function tokenHash(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('')}
export function sameOrigin(request:Request){return request.headers.get('Origin')===new URL(request.url).origin&&request.headers.get('Sec-Fetch-Site')!=='cross-site'}
export function deviceInfo(headers:Headers){const ua=headers.get('User-Agent')||'',os=/iPhone|iPad/.test(ua)?'iOS':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Macintosh/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'غير معروف',browser=/Edg\//.test(ua)?'Edge':/Firefox\//.test(ua)?'Firefox':/Chrome\//.test(ua)?'Chrome':/Safari\//.test(ua)?'Safari':'متصفح';return{device:`${browser} · ${os}`,ip:(headers.get('CF-Connecting-IP')||'غير متوفر').slice(0,64)}}
export async function event(db:SecurityDB,action:string,username:string,headers:Headers,target=''){await setup(db);const {device,ip}=deviceInfo(headers);await db.prepare('INSERT INTO leo_security_events(id,at,action,username,device,ip,target) VALUES(?,?,?,?,?,?,?)').bind(crypto.randomUUID(),Date.now(),action,username.slice(0,80),device,ip,target.slice(0,100)).run()}
export async function reserveLogin(db:SecurityDB,username:string,headers:Headers){
 await setup(db);const now=Date.now(),until=now+LOCK_MS;
 const keys=await Promise.all([`account:${username.trim().normalize('NFKC').toLowerCase()}`].map(tokenHash));
 const reserved=await Promise.all(keys.map(k=>db.prepare('INSERT INTO leo_security_attempts(id,attempts,until_at) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET attempts=CASE WHEN until_at<=? THEN 1 ELSE attempts+1 END,until_at=CASE WHEN until_at<=? OR attempts=2 THEN excluded.until_at ELSE until_at END WHERE until_at<=? OR attempts<3 RETURNING attempts,until_at').bind(k,until,now,now,now).first<{attempts:number;until_at:number}>()));
 const rows=await Promise.all(keys.map(k=>db.prepare('SELECT attempts,until_at FROM leo_security_attempts WHERE id=?').bind(k).first<{attempts:number;until_at:number}>()));
 return{keys,allowed:reserved.every(Boolean),attempts:Math.max(...rows.map(r=>r?.attempts||0)),retryAfter:Math.max(1,Math.ceil((Math.max(...rows.map(r=>r?.until_at||until))-now)/1000))};
}
export async function resetLogin(db:SecurityDB,keys:string[]){await db.batch(keys.map(k=>db.prepare('DELETE FROM leo_security_attempts WHERE id=?').bind(k)))}
export function blocked(retryAfter:number,contactPhone=CONTACT_PHONE){return Response.json({error:`تم إيقاف محاولات الدخول بعد 3 محاولات. تتجدد المحاولات بعد ${Math.ceil(retryAfter/60)} دقيقة. دز رسالة للمدير على الرقم +${contactPhone}.`,retryAfter,contactPhone,whatsapp:`https://wa.me/${contactPhone}`},{status:429,headers:{'Retry-After':String(retryAfter),'Cache-Control':'no-store'}})}
export async function registerSession(db:SecurityDB,token:string,user:{id:string;username:string;role:string},headers:Headers,expiresAt:number){await setup(db);const {device,ip}=deviceInfo(headers);await db.prepare('INSERT OR IGNORE INTO leo_security_sessions(id,token_hash,user_id,username,role,device,ip,created_at,last_seen,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),await tokenHash(token),user.id,user.username,user.role,device,ip,Date.now(),Date.now(),expiresAt).run()}
export async function validSession(db:SecurityDB,token:string){await setup(db);const row=await db.prepare('SELECT id,last_seen FROM leo_security_sessions WHERE token_hash=? AND revoked_at IS NULL AND expires_at>?').bind(await tokenHash(token),Date.now()).first<{id:string;last_seen:number}>();if(!row)return false;if(Date.now()-row.last_seen>60000)await db.prepare('UPDATE leo_security_sessions SET last_seen=? WHERE id=? AND revoked_at IS NULL').bind(Date.now(),row.id).run();return true}
export async function revokeToken(db:SecurityDB,token:string){await setup(db);await db.prepare('UPDATE leo_security_sessions SET revoked_at=? WHERE token_hash=?').bind(Date.now(),await tokenHash(token)).run()}
export async function revokeDevice(db:SecurityDB,id:string){await setup(db);await db.prepare('UPDATE leo_security_sessions SET revoked_at=? WHERE id=? AND revoked_at IS NULL').bind(Date.now(),id).run()}
export async function revokeUser(db:SecurityDB,id:string){await setup(db);await db.prepare('UPDATE leo_security_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL').bind(Date.now(),id).run()}
export async function snapshot(db:SecurityDB,currentToken='',before=Number.MAX_SAFE_INTEGER){await setup(db);const current=currentToken?await tokenHash(currentToken):'';const rows=await db.prepare('SELECT id,token_hash,username,role,device,ip,created_at,last_seen,expires_at FROM leo_security_sessions WHERE revoked_at IS NULL AND expires_at>? ORDER BY last_seen DESC LIMIT 1000').bind(Date.now()).all<{id:string;token_hash:string;username:string;role:string;device:string;ip:string;created_at:number;last_seen:number;expires_at:number}>();const count=await db.prepare('SELECT COUNT(*) AS count FROM leo_security_sessions WHERE revoked_at IS NULL AND expires_at>?').bind(Date.now()).first<{count:number}>();const events=await db.prepare('SELECT rowid AS seq,id,at,action,username,device,ip,target FROM leo_security_events WHERE rowid<? ORDER BY rowid DESC LIMIT 200').bind(before).all();return{count:count?.count||0,sessions:(rows.results||[]).map(({token_hash,...r})=>({...r,current:token_hash===current})),events:events.results||[],contactPhone:CONTACT_PHONE}}
export async function bridgeAuthorized(secret:string,supplied:string){if(secret.length<32||supplied.length>256)return false;const a=await tokenHash(`Bearer ${secret}`),b=await tokenHash(supplied);let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}

