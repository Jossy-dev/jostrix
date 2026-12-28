import { DockerProvisioningProvider, MockProvisioningProvider } from '@jostrix/runtime';
import { env } from '../env.js';
export const dockerProvider = env.RUNTIME_HOST_PROVIDER === 'docker'
    ? new DockerProvisioningProvider({
        dockerBinary: env.DOCKER_BINARY,
        image: env.DOCKER_RUNTIME_IMAGE,
        network: env.DOCKER_NETWORK,
        cgroupParent: env.DOCKER_CGROUP_PARENT,
        connectVia: env.DOCKER_CONNECT_VIA,
        adminSecret: env.RUNTIME_ADMIN_SECRET,
        publicHost: env.DATABASE_PUBLIC_HOST,
        bindHost: env.REDIS_BIND_HOST,
        portRange: { start: env.REDIS_PORT_START, end: env.REDIS_PORT_END },
        tlsCertDir: env.REDIS_TLS_ENABLED ? env.REDIS_TLS_CERT_DIR : undefined,
    })
    : null;
export const provider = dockerProvider ?? new MockProvisioningProvider();
//# sourceMappingURL=provider.js.map