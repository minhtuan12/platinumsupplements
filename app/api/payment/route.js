import {channelFor,loadState} from '../../../lib/state';
import {sessionUser,json,failure} from '../../../lib/auth';
export async function GET(request){try{const {state}=await loadState(channelFor(request));if(!await sessionUser(state))return json({error:'Đăng nhập để xem thông tin thanh toán.'},401);return json({paymentSettings:state.paymentSettings});}catch(e){return failure(e);}}
