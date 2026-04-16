import { DockerProvisioningProvider, MockProvisioningProvider } from '@jostrix/runtime';
import { env } from '../env.js';

export const provider =
  env.RUNTIME_HOST_PROVIDER === 'docker'
    ? new DockerProvisioningProvider(env.DOCKER_BINARY, env.DOCKER_RUNTIME_IMAGE)
    : new MockProvisioningProvider();
