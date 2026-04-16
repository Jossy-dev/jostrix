export const queueNames = {
  provisioning: 'jostrix.provisioning',
  metering: 'jostrix.metering',
} as const;

export type ProvisioningJobPayload = {
  taskId: string;
  databaseId: string;
  type: 'CREATE_DATABASE' | 'DELETE_DATABASE' | 'ROTATE_CREDENTIALS';
};

export type MeteringJobPayload = {
  databaseId: string;
  usageEventId: string;
  bucketStart: string;
};
