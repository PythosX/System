import handler from '../../api/ai/execute.ts';
import { createNetlifyHandler } from '../_lib/legacy-adapter.mjs';

export default createNetlifyHandler(handler);
