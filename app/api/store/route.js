import {channelFor,loadPublicState} from '../../../lib/state';
import {json,failure} from '../../../lib/auth';
export async function GET(request){try{return json({state:await loadPublicState(channelFor(request))});}catch(e){return failure(e);}}
