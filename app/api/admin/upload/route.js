import {createHash} from 'node:crypto';
import {channelFor,loadState} from '../../../../lib/state';
import {sessionUser,requireOrigin,json,failure} from '../../../../lib/auth';

export const runtime='nodejs';
export async function POST(request){try{
 requireOrigin(request);
 const {state}=await loadState(channelFor(request));
 const user=await sessionUser(state);
 if(!user||!['owner','admin'].includes(user.role))return json({error:'Bạn không có quyền tải ảnh.'},403);
 const cloud=process.env.CLOUDINARY_CLOUD_NAME,key=process.env.CLOUDINARY_API_KEY,secret=process.env.CLOUDINARY_API_SECRET;
 if(!cloud||!key||!secret)return json({error:'Cloudinary chưa được cấu hình.'},503);
 const form=await request.formData(),file=form.get('file');
 if(!(file instanceof File)||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8_000_000)return json({error:'Chỉ nhận JPG, PNG, WebP dưới 8 MB.'},400);
 const timestamp=Math.floor(Date.now()/1000),folder='platinumsupplements';
 const signature=createHash('sha1').update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest('hex');
 const upload=new FormData();upload.set('file',file);upload.set('api_key',key);upload.set('timestamp',String(timestamp));upload.set('folder',folder);upload.set('signature',signature);
 const response=await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`,{method:'POST',body:upload});
 if(!response.ok)throw Object.assign(Error('Không thể tải ảnh lên Cloudinary.'),{status:502});
 const result=await response.json();return json({url:result.secure_url,publicId:result.public_id});
 }catch(e){return failure(e);}}
