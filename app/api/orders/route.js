import {promotionDiscount} from '../../../lib/promotions';
import {randomUUID} from 'node:crypto';
import {channelFor,loadState} from '../../../lib/state';
import {writeRecord} from '../../../lib/storage';
import {receiptToken,requireOrigin,bodyJson,json,failure,rateLimit} from '../../../lib/auth';
export async function POST(request){try{
 requireOrigin(request);await rateLimit(request,'order',10);const b=await bodyJson(request,24000);const channel=channelFor(request),{state}=await loadState(channel);
 if(!Array.isArray(b.items)||!b.items.length||b.items.length>50)return json({error:'Giỏ hàng không hợp lệ.'},400);
 const items=b.items.map(i=>{const p=state.products.find(p=>p.id===i.productId),v=p?.variants.find(v=>v.id===i.variantId),f=p?.flavors.find(f=>f.id===i.flavorId);const qty=Number(i.qty);
 if(!p||p.deletedAt||p.active===false||!v||!f||!Number.isInteger(qty)||qty<1||qty>100)throw Object.assign(Error('Sản phẩm hoặc số lượng không hợp lệ.'),{status:400});
 const override=v.flavorPrices?.[f.id];const price=Number(override!==undefined&&override!==null&&override!==''?override:v.sellingPrice);
 if(!Number.isFinite(price)||price<0)throw Object.assign(Error('Giá sản phẩm không hợp lệ.'),{status:400});
 const attributes=(p.attributeGroups||[]).map(group=>{const selected=(i.attributes||[]).find(a=>a.groupId===group.id);const value=group.values.find(value=>value.id===selected?.valueId);if(!value)throw Object.assign(Error('Vui lòng chọn đầy đủ thuộc tính sản phẩm.'),{status:400});return {groupId:group.id,groupName:group.name,valueId:value.id,valueName:value.name};});
 return {productId:p.id,productName:p.name,size:v.size,flavor:f.name,attributes,qty,price};});
 const buyerName=String(b.buyerName||'').trim(),buyerEmail=String(b.buyerEmail||'').trim(),buyerPhone=String(b.buyerPhone||'').trim(),shippingAddress=String(b.shippingAddress||'').trim();
 if(!buyerName||!/^\S+@\S+\.\S+$/.test(buyerEmail)||!buyerPhone||!shippingAddress||[buyerName,buyerEmail,buyerPhone,shippingAddress].some(x=>x.length>500))return json({error:'Vui lòng nhập đủ thông tin nhận hàng.'},400);
 const subtotal=items.reduce((sum,i)=>sum+i.price*i.qty,0);
 const promo=state.promos.find(p=>p.active&&!p.deletedAt&&p.code.toUpperCase()===String(b.promoCode||'').toUpperCase());
 const discount=promotionDiscount(promo,items);
 const date=new Date().toISOString().slice(0,10);const id='ORD-'+randomUUID();
 const order={id,date,month:date.slice(0,7),year:date.slice(0,4),buyerName,buyerEmail,buyerPhone,shippingAddress,deliveryType:String(b.deliveryType||'').slice(0,100),paymentMethod:String(b.paymentMethod||'').slice(0,100),promoCode:promo?.code||'',promoOwner:promo?.ownerName||'',promoType:promo?.promoType||'',subtotal,discount,total:subtotal-discount,status:'Chờ xác nhận',items};
 await writeRecord(`${channel}/orders/${id}.json`,order);return json({order:{...order,receiptToken:receiptToken(id)}},201);
 }catch(e){return failure(e);}}
