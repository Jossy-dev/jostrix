/**
 * Hands a saved task to the worker. The task row is the source of truth: if the queue is
 * briefly unavailable the worker picks the task up later, so the request still succeeds.
 */
export declare function enqueueProvisioningTask(taskId: string): Promise<void>;
export declare function closeQueue(): Promise<void>;
//# sourceMappingURL=queue.d.ts.map