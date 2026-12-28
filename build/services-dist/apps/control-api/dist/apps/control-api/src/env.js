import { parseControlPlaneEnv } from '@jostrix/config';
import { loadLocalEnv } from './load-local-env.js';
loadLocalEnv();
export const env = parseControlPlaneEnv(process.env);
//# sourceMappingURL=env.js.map