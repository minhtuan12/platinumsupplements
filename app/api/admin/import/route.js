import {channelFor,loadState} from '../../../../lib/state';
import {readRecord,writeRecord} from '../../../../lib/storage';
import {sessionUser,requireOrigin,bodyJson,json,failure,hashPassword} from '../../../../lib/auth';
export async function POST(request){try{
 requireOrigin(request);const channel=channelFor(request),{state}=await loadState(channel);const user=await sessionUser(state);
 if(user?.role!=='owner')return json({error:'Chỉ chủ sở hữu được nhập dữ liệu.'},403);
 if(await readRecord(`${channel}/config.json`))return json({error:'Dữ liệu đã được khởi tạo. Hãy dùng bảng quản trị để cập nhật.'},409);
 const incoming=await bodyJson(request);
 if(!Array.isArray(incoming.products)||!Array.isArray(incoming.members)||!Array.isArray(incoming.orders)||!Array.isArray(incoming.messages))return json({error:'Dữ liệu không hợp lệ.'},400);
 const clean={...incoming,cart:[],lastSyncedAt:new Date().toISOString()};
 clean.members=clean.members.map(({password,passwordHash,...member})=>({...member,...(password?{passwordHash:hashPassword(password)}:{})}));
 delete clean.ownerPasswordHash;delete clean.authVersion;
 await writeRecord(`${channel}/config.json`,clean);return json({ok:true});
 }catch(e){return failure(e);}}
