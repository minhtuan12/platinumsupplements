import 'server-only';
import {configured,query} from './supabase';
const valid=key=>{if(!/^[a-zA-Z0-9_./-]+$/.test(key)||key.includes('..'))throw Error('Invalid key');return key;};
function ready(){if(!configured())throw Object.assign(Error('Supabase chưa được cấu hình.'),{status:503});}
export async function readRecord(key){ready();valid(key);const rows=await query('platinum_records',`?key=eq.${encodeURIComponent(key)}&select=data,revision`);return rows[0]?{data:rows[0].data,etag:String(rows[0].revision)}:null;}
export async function writeRecord(key,data,etag){ready();valid(key);if(etag){const rows=await query('platinum_records',`?key=eq.${encodeURIComponent(key)}&revision=eq.${encodeURIComponent(etag)}`,{method:'PATCH',body:JSON.stringify({data,revision:Number(etag)+1})});if(!rows.length)throw Object.assign(Error('Dữ liệu đã thay đổi.'),{status:409});}else{const rows=await query('platinum_records','',{method:'POST',headers:{Prefer:'return=representation,resolution=ignore-duplicates'},body:JSON.stringify({key,data,revision:1})});if(!rows.length)throw Object.assign(Error('Dữ liệu đã tồn tại.'),{status:409});}}
export async function readCollection(prefix){ready();valid(prefix);const rows=await query('platinum_records',`?key=like.${encodeURIComponent(prefix+'*')}&select=data&limit=1000`);return rows.map(row=>row.data);}
