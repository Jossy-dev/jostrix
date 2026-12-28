import {
  AgentProvisioningProvider,
  MockProvisioningProvider,
  type ProvisioningProvider,
} from '@jostrix/runtime';
import { env } from '../env.js';

export const runtimeProvider: ProvisioningProvider =
  env.PROVISIONING_PROVIDER === 'agent'
    ? new AgentProvisioningProvider(env.RUNTIME_AGENT_URL, env.RUNTIME_AGENT_TOKEN)
    : new MockProvisioningProvider();
