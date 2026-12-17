import {randomUUID} from 'node:crypto';
import {channelFor} from '../../../lib/state';
import {writeRecord} from '../../../lib/storage';
import {requireOrigin,bodyJson,json,failure,rateLimit} from '../../../lib/auth';
export async function POST(request){try{
 requireOrigin(request);await rateLimit(request,'contact',5);const b=await bodyJson(request,10000);
 if(!b.senderName||!b.senderContact||!b.content)return json({error:'Vui lòng nhập đủ thông tin.'},400);
 const message={id:'msg-'+randomUUID(),senderName:String(b.senderName).slice(0,120),senderContact:String(b.senderContact).slice(0,200),content:String(b.content).slice(0,5000),time:new Date().toLocaleString('vi-VN'),reply:''};
 await writeRecord(`${channelFor(request)}/messages/${message.id}.json`,message);return json({ok:true},201);
 }catch(e){return failure(e);}}
