import {channelFor,loadState} from '../../../../lib/state';
import {sessionUser,json,failure} from '../../../../lib/auth';
export async function GET(request){try{const {state}=await loadState(channelFor(request));return json({user:await sessionUser(state)});}catch(e){return failure(e);}}
