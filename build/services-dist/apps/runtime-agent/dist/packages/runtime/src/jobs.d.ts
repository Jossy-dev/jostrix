export declare const queueNames: {
    readonly provisioning: "jostrix.provisioning";
    readonly maintenance: "jostrix.maintenance";
};
export interface ProvisioningJobPayload {
    taskId: string;
}
/** Retries cover short outages. The task id doubles as job id so a task is never queued twice. */
export declare function provisioningJobOptions(taskId: string): {
    jobId: string;
    attempts: number;
    backoff: {
        type: string;
        delay: number;
    };
    removeOnComplete: boolean;
    removeOnFail: boolean;
};
//# sourceMappingURL=jobs.d.ts.map