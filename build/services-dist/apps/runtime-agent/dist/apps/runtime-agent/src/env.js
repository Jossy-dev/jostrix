import { parseRuntimeAgentEnv } from '@jostrix/config';
import { loadLocalEnv } from './load-local-env.js';
loadLocalEnv();
export const env = parseRuntimeAgentEnv(process.env);
//# sourceMappingURL=env.js.map