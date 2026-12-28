import type { Queue } from 'bullmq';
import { type ProvisioningJobPayload } from '@jostrix/runtime';
/** Queues saved tasks that never reached the queue, for example during a Redis outage. */
export declare function recoverTasks(queue: Queue<ProvisioningJobPayload>): Promise<void>;
/** Starts a fresh allowance at the beginning of each month. */
export declare function resetExpiredPeriods(now?: Date): Promise<void>;
/** Applies each workspace's plan: suspends or resumes on quota, and resizes after a plan change. */
export declare function enforcePlans(now?: Date): Promise<void>;
export declare function runMaintenance(queue: Queue<ProvisioningJobPayload>): Promise<void>;
//# sourceMappingURL=maintenance.d.ts.map