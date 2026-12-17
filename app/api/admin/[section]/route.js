import {normalizeCatalog,validateCatalog,validateCatalogShape,validateMediaNumbers} from '../../../../lib/catalog-model';
import {channelFor,loadAdminSection,loadState} from '../../../../lib/state';
import {writeRecord} from '../../../../lib/storage';
import {sessionUser,requireOrigin,bodyJson,json,failure,hashPassword,OWNER_EMAILS,saveAccount,accountFor,userRole} from '../../../../lib/auth';

export const runtime='nodejs';
const SECTIONS=['overview','products','orders','members','promos','messages','settings','media','categories'];
const FIELD={products:'products',orders:'orders',members:'members',promos:'promos',messages:'messages',settings:'paymentSettings',media:'media',categories:'categories'};
function allowed(user,section){
 if(user.role==='staff')return section==='messages';
 if(user.role==='admin')return section!=='settings'&&SECTIONS.includes(section);
 return user.role==='owner'&&SECTIONS.includes(section);
}
function visibleData(state,user,section){
 if(section==='overview'){
  const orders=state.orders||[];
  if(user.role==='staff')return {orders:[],orderCount:0,revenue:0,productCount:0,memberCount:0,pendingCount:0};
  return {orders:orders.slice(0,5),orderCount:orders.length,revenue:orders.reduce((sum,o)=>sum+Number(o.total||0),0),productCount:(state.products||[]).filter(p=>!p.deletedAt&&p.active!==false).length,memberCount:(state.members||[]).length,pendingCount:orders.filter(o=>o.status!=='Đã giao / Đang giao').length};
 }
 const field=FIELD[section];
 if(user.role==='staff'&&section==='messages')return state.messages||[];
 if(section==='members')return (state.members||[]).map(({password,passwordHash,password_hash,auth_version,token,secret,...member})=>member);
 return state[field]??(section==='settings'?{}:[]);
}
export async function GET(request,{params}){try{
 const {section}=await params;if(!SECTIONS.includes(section))return json({error:'Mục quản trị không tồn tại.'},404);
 const channel=channelFor(request);
 const overviewLoaded=section==='overview'?await loadState(channel):null;
 let loaded=section==='overview'?{data:null,etag:overviewLoaded.etag,config:overviewLoaded.state}:await loadAdminSection(channel,section);
 const user=await sessionUser(loaded.config);
 if(!user||!allowed(user,section))return json({error:'Bạn không có quyền truy cập mục này.'},user?403:401);
 if(user.role==='owner'&&section==='members'){
  const owner=loaded.config.members?.find(m=>OWNER_EMAILS.includes(m.email?.toLowerCase()));
  if(owner&&owner.role!=='Quản trị viên'){
   const members=loaded.data.map(m=>m.id===owner.id?{...m,role:'Quản trị viên'}:m);
   let next={...loaded.config,members,lastSyncedAt:new Date().toISOString()};
   await writeRecord(`${channel}/config.json`,next,loaded.etag);
   loaded=await loadAdminSection(channel,section);
  }
  const account=await accountFor(OWNER_EMAILS[0]);
  if(account&&account.role!=='owner')await saveAccount({email:account.email,name:account.name||owner?.name||'Chủ sở hữu',phone:account.phone||owner?.phone||'',role:'owner',password_hash:account.password_hash,auth_version:account.auth_version||1,active:true});
 }
 let state=section==='overview'?loaded.config:{...loaded.config,[FIELD[section]]:loaded.data};
 return json({data:visibleData(state,user,section),revision:loaded.etag||null});
 }catch(e){return failure(e);}}
export async function POST(request,{params}){try{
 requireOrigin(request);const {section}=await params;
 if(!FIELD[section])return json({error:'Mục này không hỗ trợ lưu dữ liệu.'},404);
 const channel=channelFor(request),loaded=await loadAdminSection(channel,section),user=await sessionUser(loaded.config);
 if(!user||!allowed(user,section))return json({error:'Bạn không có quyền chỉnh sửa mục này.'},user?403:401);
 const {data,revision,media}=await bodyJson(request);
 if((revision||null)!==(loaded.etag||null))return json({error:'Dữ liệu đã thay đổi ở phiên khác. Hãy tải lại trước khi lưu.'},409);
 const field=FIELD[section];
 if(section==='settings'?!data||typeof data!=='object'||Array.isArray(data):!Array.isArray(data))return json({error:'Dữ liệu không hợp lệ.'},400);
 let next={...loaded.config,[field]:data,lastSyncedAt:new Date().toISOString(),lastSyncedBy:user.email};
 if(section==='products'&&media!==undefined){if(!Array.isArray(media)||validateCatalogShape({media}).length||!validateMediaNumbers(loaded.config.media,media)||(loaded.config.media||[]).some(old=>!media.some(item=>item.id===old.id)))return json({error:'Thư viện ảnh không hợp lệ.'},400);next.media=media;}
 if(['products','media','categories'].includes(section)&&validateCatalogShape(next).length)return json({error:'Dữ liệu catalog không hợp lệ.'},400);
 if(section==='products'&&!data.every(p=>typeof p.name==='string'&&Array.isArray(p.variants)&&p.variants.every(v=>Number.isFinite(Number(v.sellingPrice))&&Number(v.sellingPrice)>=0)))return json({error:'Sản phẩm hoặc giá không hợp lệ.'},400);
 if(['products','media','categories'].includes(section)){
  if((loaded.config[field]||[]).some(old=>!data.some(item=>item.id===old.id)))return json({error:'Không được xóa record; hãy dùng xóa mềm.'},400);
  if(section==='media'&&!validateMediaNumbers(loaded.config.media,data))return json({error:'Số ảnh không được thay đổi.'},400);
  next=normalizeCatalog(next);const errors=validateCatalog(next);if(errors.length)return json({error:errors.join(' ')},400);
 }
 if(section==='promos'){
  const codes=new Set(),ids=new Set();
  if(loaded.data.some(old=>!data.some(p=>p.id===old.id)))return json({error:'Hãy xóa mềm mã khuyến mãi để giữ lịch sử.'},400);
  next.promos=data.map(p=>{
   if(!p||typeof p!=='object'||typeof p.id!=='string'||!p.id||ids.has(p.id))throw Object.assign(Error('ID khuyến mãi không hợp lệ.'),{status:400});ids.add(p.id);
   const code=String(p.code||'').trim().toUpperCase(),ownerName=String(p.ownerName||'').trim(),discountPercent=Number(p.discountPercent??10),discountAmount=Number(p.discountAmount??0),promoType=p.promoType||'shop';
   if(!code||codes.has(code)||!ownerName||!['shop','seller'].includes(promoType)||!Number.isFinite(discountPercent)||discountPercent<0||discountPercent>90||!Number.isFinite(discountAmount)||discountAmount<0||!Array.isArray(p.applicableProductIds)||p.applicableProductIds.some(id=>typeof id!=='string'))throw Object.assign(Error('Mã trùng hoặc thông tin khuyến mãi không hợp lệ.'),{status:400});codes.add(code);
   return {...loaded.data.find(old=>old.id===p.id),...p,code,ownerName,discountPercent,discountAmount,promoType,applicableProductIds:[...new Set(p.applicableProductIds)]};
  });
 }
 if(section==='members'){
  const oldMembers=loaded.data,emails=new Set(),ids=new Set();
  if(oldMembers.some(old=>!data.some(m=>m.id===old.id)))return json({error:'Không được xóa tài khoản; hãy vô hiệu hóa.'},400);
  if(user.role==='staff')return json({error:'Bạn không có quyền chỉnh sửa thành viên.'},403);
  next.members=data.map(member=>{
   const old=oldMembers.find(m=>m.id===member.id),email=String(member.email||'').trim().toLowerCase();
   if(!member.id||ids.has(member.id))throw Object.assign(Error('ID tài khoản không hợp lệ.'),{status:400});ids.add(member.id);
   if(!/^\S+@\S+\.\S+$/.test(email)||emails.has(email))throw Object.assign(Error('Email thành viên bị trùng hoặc thiếu.'),{status:400});emails.add(email);
   if(OWNER_EMAILS.includes(email)&&!old)throw Object.assign(Error('Không thể tạo tài khoản chủ sở hữu mới.'),{status:403});
   if(old&&OWNER_EMAILS.includes(old.email?.toLowerCase()))return old;
   if(user.role!=='owner'&&old&&member.active!==old.active)throw Object.assign(Error('Chỉ chủ sở hữu được thay đổi trạng thái tài khoản.'),{status:403});
   if(old&&email!==old.email.toLowerCase())throw Object.assign(Error('Email đăng nhập hiện không thể thay đổi an toàn. Vui lòng giữ email hiện tại.'),{status:400});
   if(user.role!=='owner'&&(!old||member.role!==old.role||member.password))throw Object.assign(Error('Chỉ chủ sở hữu được tạo tài khoản hoặc đổi quyền, mật khẩu.'),{status:403});
   if(!['Khách hàng','Thành viên thường','Quản trị viên','customer','staff','admin'].includes(member.role)||typeof member.name!=='string'||!member.name.trim()||member.name.length>200||typeof member.phone!=='string'||(!old&&!member.phone.trim())||member.phone.length>30||typeof member.region!=='string'||member.region.length>100||!Number.isInteger(Number(member.points??500))||Number(member.points??500)<0||Number(member.points??500)>1200)throw Object.assign(Error('Thông tin thành viên không hợp lệ; điểm phải từ 0 đến 1200.'),{status:400});
   const {password}=member;const updated={...old,id:member.id,name:member.name.trim(),email,phone:member.phone,region:member.region,points:Number(member.points??500),role:member.role,active:member.active!==false,passwordHash:old?.passwordHash};
   if(!old&&!password)throw Object.assign(Error('Tài khoản mới cần mật khẩu.'),{status:400});
   if(password){if(user.role!=='owner')throw Object.assign(Error('Chỉ chủ sở hữu được đặt lại mật khẩu.'),{status:403});if(typeof password!=='string'||password.length<8||password.length>128)throw Object.assign(Error('Mật khẩu phải dài 8–128 ký tự.'),{status:400});updated.passwordHash=hashPassword(password);}
   return updated;
  });
  for(const owner of oldMembers.filter(m=>OWNER_EMAILS.includes(m.email?.toLowerCase())))if(!next.members.some(m=>m.id===owner.id))next.members.push(owner);
 }
 await writeRecord(`${channel}/config.json`,next,loaded.etag);
 if(section==='members')for(const member of next.members){
  const account=await accountFor(member.email),role=userRole(member),password_hash=member.passwordHash||account?.password_hash,active=member.active!==false;
  if(!account&&!password_hash)continue;
  const authChanged=account&&(account.role!==role||account.active!==active||account.password_hash!==password_hash);
  if(account&&account.name===(member.name||'')&&account.phone===(member.phone||'')&&!authChanged)continue;
  await saveAccount({email:member.email,name:member.name||'',phone:member.phone||'',role,password_hash,auth_version:Number(account?.auth_version||1)+(authChanged?1:0),active});
 }
 const latest=await loadAdminSection(channel,section);
 return json({ok:true,data:visibleData({...latest.config,[field]:latest.data},user,section),revision:latest.etag||null});
 }catch(e){return failure(e);}}
