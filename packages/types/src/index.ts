import { z } from 'zod';

export const projectSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const databaseStatusSchema = z.enum([
  'PROVISIONING',
  'READY',
  'FAILED',
  'DELETING',
  'PAUSED',
]);

export const databaseEngineSchema = z.enum(['REDIS', 'VALKEY']);

export const databaseSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  regionCode: z.string(),
  name: z.string(),
  slug: z.string(),
  status: databaseStatusSchema,
  engine: databaseEngineSchema,
  endpointHost: z.string().nullable(),
  endpointPort: z.number().nullable(),
  tlsEndpointHost: z.string().nullable().optional(),
  tlsEndpointPort: z.number().nullable().optional(),
  restBaseUrl: z.string(),
  connectionStringPreview: z.string(),
  createdAt: z.string(),
  commandCountMonth: z.number(),
  storageUsageMb: z.number(),
  bandwidthUsageMb: z.number(),
});

export const authUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  emailVerified: z.boolean(),
  organizationId: z.string(),
  organizationName: z.string(),
  role: z.enum(['owner', 'admin', 'developer', 'billing_viewer']),
});

export const usageSummarySchema = z.object({
  commands: z.number(),
  bandwidthMb: z.number(),
  storageMb: z.number(),
  p95Ms: z.number(),
  p99Ms: z.number(),
});

export const usagePointSchema = z.object({
  bucketStart: z.string(),
  commands: z.number(),
  bandwidthMb: z.number(),
  storageMb: z.number(),
  avgLatencyMs: z.number(),
});

export const apiKeySchema = z.object({
  id: z.string(),
  name: z.string(),
  prefix: z.string(),
  scopes: z.array(z.string()),
  createdAt: z.string(),
  lastUsedAt: z.string().nullable(),
});

export const pricingPlanSchema = z.object({
  key: z.string(),
  name: z.string(),
  tagline: z.string(),
  monthlyPriceUsd: z.number(),
  storageMb: z.number(),
  monthlyCommands: z.number(),
  monthlyBandwidthMb: z.number(),
  maxDatabases: z.number(),
  restRps: z.number(),
  support: z.string(),
});

export type ProjectDto = z.infer<typeof projectSchema>;
export type DatabaseDto = z.infer<typeof databaseSchema>;
export type AuthUserDto = z.infer<typeof authUserSchema>;
export type UsageSummaryDto = z.infer<typeof usageSummarySchema>;
export type UsagePointDto = z.infer<typeof usagePointSchema>;
export type ApiKeyDto = z.infer<typeof apiKeySchema>;
export type PricingPlanDto = z.infer<typeof pricingPlanSchema>;
