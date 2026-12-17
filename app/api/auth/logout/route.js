import {cookies} from 'next/headers';
import {requireOrigin,json,failure} from '../../../../lib/auth';
import {query} from '../../../../lib/supabase';
import {createHash} from 'node:crypto';
export async function POST(request){try{requireOrigin(request);const jar=await cookies(),token=jar.get('platinum_session')?.value;if(token&&!token.includes('.'))await query('platinum_sessions',`?token_hash=eq.${createHash('sha256').update(token).digest('hex')}`,{method:'DELETE'});jar.delete('platinum_session');return json({ok:true});}catch(e){return failure(e);}}
