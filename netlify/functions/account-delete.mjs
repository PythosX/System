import handler from '../../api/account/delete.ts';
import { createNetlifyHandler } from '../_lib/legacy-adapter.mjs';

export default createNetlifyHandler(handler);
