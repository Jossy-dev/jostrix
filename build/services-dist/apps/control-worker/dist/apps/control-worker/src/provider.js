import { AgentProvisioningProvider, MockProvisioningProvider, } from '@jostrix/runtime';
import { env } from './env.js';
export const provider = env.PROVISIONING_PROVIDER === 'agent'
    ? new AgentProvisioningProvider(env.RUNTIME_AGENT_URL, env.RUNTIME_AGENT_TOKEN)
    : new MockProvisioningProvider();
//# sourceMappingURL=provider.js.map