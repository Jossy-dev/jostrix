export declare const env: {
    RUNTIME_AGENT_URL: string;
    RUNTIME_AGENT_LISTEN_PORT: number;
    RUNTIME_AGENT_TOKEN: string;
    RUNTIME_ADMIN_SECRET: string;
    NODE_ENV: "production" | "development" | "test";
    RUNTIME_AGENT_LISTEN_HOST: string;
    RUNTIME_HOST_PROVIDER: "mock" | "docker";
    DOCKER_BINARY: string;
    DOCKER_NETWORK: string;
    DOCKER_RUNTIME_IMAGE: string;
    DOCKER_CONNECT_VIA: "network" | "published";
    DATABASE_PUBLIC_HOST: string;
    REDIS_BIND_HOST: string;
    REDIS_PORT_START: number;
    REDIS_PORT_END: number;
    REDIS_TLS_ENABLED: boolean;
    INTERNAL_API_TOKEN?: string | undefined;
    PORT?: number | undefined;
    DOCKER_CGROUP_PARENT?: string | undefined;
    REDIS_TLS_CERT_DIR?: string | undefined;
};
//# sourceMappingURL=env.d.ts.map