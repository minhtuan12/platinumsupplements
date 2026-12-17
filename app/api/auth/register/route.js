import {createHash,randomUUID} from 'node:crypto';
import {channelFor,loadState} from '../../../../lib/state';
import {writeRecord} from '../../../../lib/storage';
import {OWNER_EMAILS,ownerAuth,requireOrigin,bodyJson,json,failure,hashPassword,identity,setSession,rateLimit,accountFor,saveAccount} from '../../../../lib/auth';
export async function POST(request){try{
 requireOrigin(request);await rateLimit(request,'register',5);const b=await bodyJson(request,8000);const email=String(b.email||'').trim().toLowerCase();
 if(!/^\S+@\S+\.\S+$/.test(email)||typeof b.password!=='string'||b.password.length<8||b.password.length>128||!String(b.name||'').trim())return json({error:'Nhập đầy đủ thông tin và mật khẩu ít nhất 8 ký tự.'},400);
 const channel=channelFor(request),{state,etag}=await loadState(channel);
 if(OWNER_EMAILS.includes(email)||state.members.some(m=>m.email?.toLowerCase()===email)||await accountFor(email))return json({error:'Email đã được đăng ký.'},409);
 const member={id:'cust-'+randomUUID(),name:String(b.name).slice(0,120),email,phone:String(b.phone||'').slice(0,30),region:String(b.region||'').slice(0,100),role:'Khách hàng',points:100,specialty:'Khách hàng Platinum Supplements',passwordHash:hashPassword(b.password)};
 await writeRecord(`${channel}/config.json`,{...state,members:[...state.members,member],lastSyncedAt:new Date().toISOString()},etag);
 const user=identity(member);await saveAccount({email,name:member.name,phone:member.phone,role:'customer',password_hash:member.passwordHash,auth_version:1,active:true});await setSession({...user,authVersion:1});return json({user},201);
 }catch(e){return failure(e);}}
