import handler from '../../api/ai/chat.ts';
import { createNetlifyHandler } from '../_lib/legacy-adapter.mjs';

export default createNetlifyHandler(handler);
