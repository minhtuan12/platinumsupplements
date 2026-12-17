import {channelFor,loadState} from '../../../../lib/state';
import {writeRecord,readRecord} from '../../../../lib/storage';
import {sessionUser,ownerAuth,requireOrigin,bodyJson,json,failure,hashPassword,verifyPassword,setSession,rateLimit,saveAccount,accountFor} from '../../../../lib/auth';
import {configured} from '../../../../lib/supabase';
export async function POST(request){try{
 requireOrigin(request);await rateLimit(request,'password',5);const channel=channelFor(request),{state,etag}=await loadState(channel);const user=await sessionUser(state);
 if(user?.role!=='owner')return json({error:'Chỉ chủ sở hữu được đổi mật khẩu quản trị.'},403);
 const {currentPassword,password}=await bodyJson(request,5000);
 const authRecord=await readRecord('auth/owner.json');const owner=await ownerAuth();
 if(typeof currentPassword!=='string'||!verifyPassword(currentPassword,owner.passwordHash))return json({error:'Mật khẩu hiện tại không chính xác.'},401);
 if(typeof password!=='string'||password.length<12||password.length>128||password===currentPassword)return json({error:'Hãy chọn mật khẩu mới khác mật khẩu cũ, dài 12–128 ký tự.'},400);
 const authVersion=(owner.authVersion||0)+1;
 if(configured()){const account=await accountFor(user.email);await saveAccount({...account,email:user.email,password_hash:hashPassword(password),auth_version:authVersion});}
 else await writeRecord('auth/owner.json',{passwordHash:hashPassword(password),authVersion},authRecord?.etag);
 await setSession({...user,authVersion});return json({ok:true});
 }catch(e){return failure(e);}}
