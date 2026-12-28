import { parseControlWorkerEnv } from '@jostrix/config';
import { loadLocalEnv } from './load-local-env.js';
loadLocalEnv();
export const env = parseControlWorkerEnv(process.env);
//# sourceMappingURL=env.js.map