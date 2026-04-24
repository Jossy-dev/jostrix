import {
  AgentProvisioningProvider,
  DockerProvisioningProvider,
  MockProvisioningProvider,
  type ProvisioningProvider,
} from '@jostrix/runtime';
import { env } from '../env.js';

export const runtimeProvider: ProvisioningProvider =
  env.PROVISIONING_PROVIDER === 'agent'
    ? new AgentProvisioningProvider(env.RUNTIME_AGENT_URL, env.RUNTIME_AGENT_TOKEN)
    : env.PROVISIONING_PROVIDER === 'docker'
      ? new DockerProvisioningProvider({
          dockerBinary: env.DOCKER_BINARY,
          runtimeImage: env.DOCKER_RUNTIME_IMAGE,
          tlsGatewayImage: env.DOCKER_TLS_PROXY_IMAGE,
          runtimeStateDir: env.RUNTIME_STATE_DIR,
          defaultTcpBindHost: env.REDIS_TCP_BIND_HOST,
          defaultTlsBindHost: env.REDIS_TLS_BIND_HOST,
        })
      : new MockProvisioningProvider();
