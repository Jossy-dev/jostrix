import { z } from 'zod';
declare const ControlWorkerEnvSchema: z.ZodEffects<z.ZodEffects<z.ZodObject<{
    NODE_ENV: z.ZodDefault<z.ZodEnum<["development", "test", "production"]>>;
    DATABASE_URL: z.ZodString;
    QUEUE_REDIS_URL: z.ZodString;
    ENCRYPTION_KEY: z.ZodString;
    CONTROL_API_URL: z.ZodOptional<z.ZodString>;
    RUNTIME_AGENT_URL: z.ZodDefault<z.ZodString>;
    RUNTIME_AGENT_TOKEN: z.ZodOptional<z.ZodString>;
    INTERNAL_API_TOKEN: z.ZodOptional<z.ZodString>;
    PROVISIONING_PROVIDER: z.ZodDefault<z.ZodEnum<["agent", "mock"]>>;
    USAGE_SAMPLE_INTERVAL_SECONDS: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    NODE_ENV: "production" | "development" | "test";
    DATABASE_URL: string;
    QUEUE_REDIS_URL: string;
    ENCRYPTION_KEY: string;
    RUNTIME_AGENT_URL: string;
    PROVISIONING_PROVIDER: "agent" | "mock";
    USAGE_SAMPLE_INTERVAL_SECONDS: number;
    RUNTIME_AGENT_TOKEN?: string | undefined;
    INTERNAL_API_TOKEN?: string | undefined;
    CONTROL_API_URL?: string | undefined;
}, {
    DATABASE_URL: string;
    QUEUE_REDIS_URL: string;
    ENCRYPTION_KEY: string;
    RUNTIME_AGENT_TOKEN?: string | undefined;
    INTERNAL_API_TOKEN?: string | undefined;
    NODE_ENV?: "production" | "development" | "test" | undefined;
    CONTROL_API_URL?: string | undefined;
    RUNTIME_AGENT_URL?: string | undefined;
    PROVISIONING_PROVIDER?: "agent" | "mock" | undefined;
    USAGE_SAMPLE_INTERVAL_SECONDS?: number | undefined;
}>, {
    NODE_ENV: "production" | "development" | "test";
    DATABASE_URL: string;
    QUEUE_REDIS_URL: string;
    ENCRYPTION_KEY: string;
    RUNTIME_AGENT_URL: string;
    PROVISIONING_PROVIDER: "agent" | "mock";
    USAGE_SAMPLE_INTERVAL_SECONDS: number;
    RUNTIME_AGENT_TOKEN?: string | undefined;
    INTERNAL_API_TOKEN?: string | undefined;
    CONTROL_API_URL?: string | undefined;
}, {
    DATABASE_URL: string;
    QUEUE_REDIS_URL: string;
    ENCRYPTION_KEY: string;
    RUNTIME_AGENT_TOKEN?: string | undefined;
    INTERNAL_API_TOKEN?: string | undefined;
    NODE_ENV?: "production" | "development" | "test" | undefined;
    CONTROL_API_URL?: string | undefined;
    RUNTIME_AGENT_URL?: string | undefined;
    PROVISIONING_PROVIDER?: "agent" | "mock" | undefined;
    USAGE_SAMPLE_INTERVAL_SECONDS?: number | undefined;
}>, {
    CONTROL_API_URL: string | undefined;
    RUNTIME_AGENT_URL: string;
    RUNTIME_AGENT_TOKEN: string;
    NODE_ENV: "production" | "development" | "test";
    DATABASE_URL: string;
    QUEUE_REDIS_URL: string;
    ENCRYPTION_KEY: string;
    PROVISIONING_PROVIDER: "agent" | "mock";
    USAGE_SAMPLE_INTERVAL_SECONDS: number;
    INTERNAL_API_TOKEN?: string | undefined;
}, {
    DATABASE_URL: string;
    QUEUE_REDIS_URL: string;
    ENCRYPTION_KEY: string;
    RUNTIME_AGENT_TOKEN?: string | undefined;
    INTERNAL_API_TOKEN?: string | undefined;
    NODE_ENV?: "production" | "development" | "test" | undefined;
    CONTROL_API_URL?: string | undefined;
    RUNTIME_AGENT_URL?: string | undefined;
    PROVISIONING_PROVIDER?: "agent" | "mock" | undefined;
    USAGE_SAMPLE_INTERVAL_SECONDS?: number | undefined;
}>;
export type ControlWorkerEnv = z.infer<typeof ControlWorkerEnvSchema>;
export declare function parseControlWorkerEnv(input: NodeJS.ProcessEnv): ControlWorkerEnv;
export {};
//# sourceMappingURL=control-worker.d.ts.map