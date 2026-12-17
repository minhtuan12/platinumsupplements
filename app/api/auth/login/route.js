import { channelFor, loadState } from '../../../../lib/state';
import { OWNER_EMAILS,ownerAuth,verifyPassword,setSession,identity,userRole,requireOrigin,bodyJson,json,failure,rateLimit,accountFor,saveAccount } from '../../../../lib/auth';
import {configured} from '../../../../lib/supabase';
export const runtime='nodejs';
export async function POST(request) {try {
 requireOrigin(request);await rateLimit(request,'login');const {email,password}=await bodyJson(request,5000);
 if(typeof email!=='string'||typeof password!=='string'||password.length>256)return json({error:'Thông tin đăng nhập không hợp lệ'},400);
 const {state}=await loadState(channelFor(request));const member=state.members.find(m=>m.email?.toLowerCase()===email.trim().toLowerCase());
 if(member?.active===false)return json({error:'Tài khoản đã bị vô hiệu hóa.'},403);
 const isOwner=OWNER_EMAILS.includes(email.trim().toLowerCase());
 const owner=await ownerAuth();
 const account=configured()?await accountFor(email.trim().toLowerCase()):null;
 if(account?.active===false)return json({error:'Tài khoản đã bị vô hiệu hóa.'},403);
 const hash=account?.password_hash || (isOwner?owner.passwordHash:member?.passwordHash);
 if(!verifyPassword(password,hash))return json({error:'Email hoặc mật khẩu không chính xác.'},401);
 const user=account?{email:account.email,name:account.name,phone:account.phone,role:userRole(account)}:isOwner?{email:email.trim().toLowerCase(),name:member?.name||'Chủ sở hữu',phone:member?.phone||'',role:'owner'}:identity(member);
 if(configured()&&(!account||!account.password_hash||user.role!==account.role))await saveAccount({email:user.email,name:user.name,phone:user.phone,role:user.role,password_hash:hash,auth_version:account?.auth_version||1,active:true});
 await setSession({...user,authVersion:account?.auth_version||1});return json({user});
 }catch(e){return failure(e);}}
