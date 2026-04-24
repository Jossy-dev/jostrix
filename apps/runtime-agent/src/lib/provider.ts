import { DockerProvisioningProvider, MockProvisioningProvider } from '@jostrix/runtime';
import { env } from '../env.js';

export const provider =
  env.RUNTIME_HOST_PROVIDER === 'docker'
    ? new DockerProvisioningProvider({
        dockerBinary: env.DOCKER_BINARY,
        runtimeImage: env.DOCKER_RUNTIME_IMAGE,
        tlsGatewayImage: env.DOCKER_TLS_PROXY_IMAGE,
        runtimeStateDir: env.RUNTIME_STATE_DIR,
        defaultTcpBindHost: env.REDIS_TCP_BIND_HOST,
        defaultTlsBindHost: env.REDIS_TLS_BIND_HOST,
      })
    : new MockProvisioningProvider();
