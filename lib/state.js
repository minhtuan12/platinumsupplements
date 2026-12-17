import {normalizeCatalog,stripCostPrice} from './catalog-model';
import 'server-only';
import seed from '../content/public-seed.json';
import { readRecord, readCollection } from './storage';
export function channelFor() {return 'store';}
export async function loadPublicState(channel) {const record=await readRecord(`${channel}/config.json`);return publicState(record?.data||structuredClone(seed));}
export async function loadState(channel) {
 const record=await readRecord(`${channel}/config.json`);
 const config=normalizeCatalog(record?.data || seed);
 const [orders,messages,users]=await Promise.all(['orders','messages','users'].map(type=>readCollection(`${channel}/${type}/`)));
 const merge=(initial,extra)=>[...new Map([...extra,...initial].map(x=>[x.id,x])).values()];
 return {state:{...config,orders:merge(config.orders||[],orders).sort((a,b)=>b.id.localeCompare(a.id)),messages:merge(config.messages||[],messages),members:merge(config.members||[],users)},etag:record?.etag};
}
const SECTION_FIELDS={products:'products',orders:'orders',members:'members',promos:'promos',messages:'messages',settings:'paymentSettings',media:'media',categories:'categories'};
export async function loadAdminSection(channel,section) {
 const field=SECTION_FIELDS[section];
 if(!field)throw Object.assign(Error('Mục quản trị không tồn tại.'),{status:404});
 const type=section==='members'?'users':section;
 const hasCollection=['orders','messages','members'].includes(section);
 const [record,extra]=await Promise.all([
  readRecord(`${channel}/config.json`),
  hasCollection?readCollection(`${channel}/${type}/`):Promise.resolve([]),
 ]);
 const config=normalizeCatalog(record?.data||seed);
 let data=config[field]??(section==='settings'?{}:[]);
 if(hasCollection){
  data=[...new Map([...extra,...(data||[])].map(item=>[item.id,item])).values()];
  if(section==='orders')data.sort((a,b)=>b.id.localeCompare(a.id));
 }
 return {data,etag:record?.etag,config};
}
export function publicState(state) {
 return {
  products:stripCostPrice(normalizeCatalog(state).products.filter(p=>!p.deletedAt&&p.active!==false)),
  promos:state.promos.filter(p=>!p.deletedAt&&(p.promoType||'shop')==='shop').map(p=>({...p,ownerName:p.promoType==='shop'?p.ownerName:'Đối tác'})), addresses:state.addresses.map(a=>({...a,address:'Đăng nhập để xem địa chỉ',phone:''})),paymentSettings:{},
  members:state.members.filter(m=>m.role!=='Khách hàng').map(({password,passwordHash,...m})=>({...m,email:'',phone:'',name:String(m.role).includes('Owner')?'Chủ sở hữu':m.role})),
  usdRate:state.usdRate,lastRateUpdate:state.lastRateUpdate,lastSyncedAt:state.lastSyncedAt,
  orders:[],messages:[],cart:[],codeAuditLog:[]
 };
}
export function adminState(state,user) {
 const {ownerPasswordHash,authVersion,...safeState}=state;
 const result={...safeState,members:state.members.map(({password,passwordHash,...m})=>m)};
 if(user.role==='staff')return {...publicState(state),messages:state.messages};
 return result;
}
