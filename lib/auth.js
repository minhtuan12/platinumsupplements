import 'server-only';
import { cookies } from 'next/headers';
import { createHmac, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { readRecord,writeRecord } from './storage';
import {configured,query} from './supabase';
export const OWNER_EMAILS=[process.env.OWNER_EMAIL?.toLowerCase()].filter(Boolean);
export function hashPassword(password) {const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(password,salt,64).toString('hex');}
export function verifyPassword(password,encoded) {try {const [salt,hash]=encoded.split(':');const actual=scryptSync(password,salt,64),expected=Buffer.from(hash,'hex');return actual.length===expected.length && timingSafeEqual(actual,expected);}catch{return false;}}
export function userRole(member) {if(OWNER_EMAILS.includes(member.email?.toLowerCase()))return 'owner';return ['admin','Quản trị viên'].includes(member.role)?'admin':['staff','Thành viên thường'].includes(member.role)?'staff':'customer';}
export function identity(member) {return {email:member.email,name:member.name,phone:member.phone||'',role:userRole(member)};}
function signature(payload) {if(!process.env.SESSION_SECRET)throw Error('Session secret missing');return createHmac('sha256',process.env.SESSION_SECRET).update(payload).digest('base64url');}
export async function accountFor(email) {if(!configured())return null;const rows=await query('platinum_admin_accounts',`?email=eq.${encodeURIComponent(email.toLowerCase())}&select=*`);return rows[0]||null;}
export async function saveAccount(account) {if(!configured())return;await query('platinum_admin_accounts','?on_conflict=email',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(account)});}
export async function setSession(user) {const maxAge=30*24*3600,token=randomBytes(32).toString('base64url');await query('platinum_sessions','',{method:'POST',body:JSON.stringify({token_hash:createHash('sha256').update(token).digest('hex'),email:user.email.toLowerCase(),auth_version:Number(user.authVersion||1),expires_at:new Date(Date.now()+maxAge*1000).toISOString()})});(await cookies()).set('platinum_session',token,{httpOnly:true,secure:!!process.env.VERCEL,sameSite:'lax',path:'/',maxAge});}
export async function ownerAuth() {if(configured()){const owner=await accountFor(OWNER_EMAILS[0]);if(owner?.password_hash)return {passwordHash:owner.password_hash,authVersion:Number(owner.auth_version||1)};}return (await readRecord('auth/owner.json'))?.data || {passwordHash:process.env.ADMIN_PASSWORD_HASH,authVersion:1};}
export async function sessionUser(state) {
 try {const token=(await cookies()).get('platinum_session')?.value;if(!token)return null;
 if(!token.includes('.')){const hash=createHash('sha256').update(token).digest('hex'),rows=await query('platinum_sessions',`?token_hash=eq.${hash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=email,auth_version`);const session=rows[0];if(!session)return null;const account=await accountFor(session.email);if(!account?.active||Number(account.auth_version)!==Number(session.auth_version))return null;return {email:account.email,name:account.name,phone:account.phone,role:userRole(account)};}
 const [body,sig]=token.split('.');const wanted=signature(body);if(sig?.length!==wanted.length || !timingSafeEqual(Buffer.from(sig),Buffer.from(wanted)))return null;const payload=JSON.parse(Buffer.from(body,'base64url').toString());if(payload.exp<Date.now())return null;
 if(configured()){const account=await accountFor(payload.email);if(!account?.active||Number(account.auth_version)!==Number(payload.version))return null;return {email:account.email,name:account.name,phone:account.phone,role:userRole(account)};}
 if((payload.version||0)!==((await ownerAuth()).authVersion||0))return null;
 const member=state.members.find(m=>m.email?.toLowerCase()===payload.email.toLowerCase());
 if(OWNER_EMAILS.includes(payload.email.toLowerCase()))return {email:payload.email,name:member?.name||'Nguyễn Thế Dương (Owner)',phone:member?.phone||'',role:'owner'};
 return member?identity(member):null;
 }catch{return null;}
}
export function requireOrigin(request) {const origin=request.headers.get('origin');if(!origin||new URL(origin).host!==request.headers.get('host'))throw Object.assign(Error('Yêu cầu không hợp lệ'),{status:403});}
export async function bodyJson(request,max=3500000) {if(Number(request.headers.get('content-length'))>max)throw Object.assign(Error('Dữ liệu quá lớn'),{status:413});const text=await request.text();if(Buffer.byteLength(text)>max)throw Object.assign(Error('Dữ liệu quá lớn'),{status:413});return JSON.parse(text);}
export function json(data,status=200){return Response.json(data,{status,headers:{'Cache-Control':'no-store'}});}
export function failure(error){console.error('Request failed:',error.status||500,error.name);return json({error:error.status?error.message:'Không thể xử lý yêu cầu lúc này. Vui lòng thử lại.'},error.status||500);}
export async function rateLimit(request,action,limit=10) {
 const ip=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')||'local';
 const key='limits/'+createHash('sha256').update(action+ip).digest('hex')+'.json';
 const old=await readRecord(key),now=Date.now();const data=old?.data?.until>now?old.data:{count:0,until:now+15*60000};
 if(data.count>=limit)throw Object.assign(Error('Quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút.'),{status:429});
 await writeRecord(key,{...data,count:data.count+1},old?.etag);
}
export function receiptToken(id){return signature('order:'+id);}
export function validReceipt(id,token){try{const expected=receiptToken(id);return typeof token==='string'&&expected.length===token.length&&timingSafeEqual(Buffer.from(token),Buffer.from(expected));}catch{return false;}}
