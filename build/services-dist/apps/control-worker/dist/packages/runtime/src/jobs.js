export const queueNames = {
    provisioning: 'jostrix.provisioning',
    maintenance: 'jostrix.maintenance',
};
/** Retries cover short outages. The task id doubles as job id so a task is never queued twice. */
export function provisioningJobOptions(taskId) {
    return {
        jobId: taskId,
        attempts: 4,
        backoff: { type: 'exponential', delay: 3_000 },
        removeOnComplete: true,
        removeOnFail: true,
    };
}
//# sourceMappingURL=jobs.js.map