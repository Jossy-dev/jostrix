'use client';

import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { hasPermission, type Permission, type PlanPolicy, type RoleKey } from '@jostrix/config';
import { apiRequest } from './api';
import type { AuditLogEntry, AuditLogFilters } from './audit';
import type { UsageRange, UsageReport, UsageScope } from './usage';

export interface MeResponse {
  user: {
    id?: string;
    name: string;
    email: string;
    organizationName: string;
    role: RoleKey;
    isAdmin?: boolean;
  };
}

export interface ProjectSummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  createdAt: string;
  databaseCount: number;
}

export interface DatabaseSummary {
  id: string;
  projectId: string;
  regionCode: string;
  regionName?: string | null;
  name: string;
  slug: string;
  status: string;
  suspensionReason?: 'QUOTA' | 'ADMIN' | null;
  memoryMb: number;
  engine: string;
  endpointHost?: string | null;
  endpointPort?: number | null;
  tlsEndpointHost?: string | null;
  tlsEndpointPort?: number | null;
  restBaseUrl: string;
  connectionStringPreview?: string | null;
  createdAt: string;
  commandCountMonth?: number | null;
  storageUsageMb?: number | null;
  bandwidthUsageMb?: number | null;
  p95LatencyMs?: number | null;
  p99LatencyMs?: number | null;
  project?: {
    id: string;
    name: string;
    slug: string;
  };
}

export interface RedisEndpointDetail {
  host: string;
  port: number;
  connectionStringPreview: string;
}

export interface DatabaseDetail extends DatabaseSummary {
  restUrl: string;
  hasStarted: boolean;
  connections: {
    rest: { url: string };
    rediss: RedisEndpointDetail | null;
    redis: RedisEndpointDetail | null;
    preferredConnectionStringPreview: string;
  };
  lastHealthCheckAt?: string | null;
  lastMeteredAt?: string | null;
  tokenPreview?: string | null;
  redisPasswordPreview?: string | null;
  recentTasks: {
    id: string;
    type: string;
    status: string;
    createdAt: string;
    finishedAt?: string | null;
  }[];
}

export interface BillingSummary {
  currentPlan: PlanPolicy;
  canChangePlanOnline: boolean;
  hasSubscription: boolean;
  estimate: { subtotalUsd: number; lineItems: { description: string; amountUsd: number }[] };
  usage: { totalCommands: number; totalStorageMb: number };
  invoices: {
    id: string;
    status: string;
    totalUsd: number;
    periodStart: string;
    periodEnd: string;
    createdAt: string;
  }[];
}

export interface ApiKeySummary {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt?: string | null;
}

const provisioningPollMs = 1_500;
const idlePollMs = 15_000;
/** The worker measures usage about once a minute. */
const usagePollMs = 60_000;

/** Polls quickly while something is being set up, and slowly afterwards to keep usage fresh. */
function pollInterval(statuses: (string | undefined)[]) {
  return statuses.some((status) => status === 'PROVISIONING' || status === 'DELETING')
    ? provisioningPollMs
    : idlePollMs;
}

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => apiRequest<MeResponse>('/me'),
    retry: false,
  });
}

/** Whether the signed-in member may do something. False until the member is known. */
export function useCan(permission: Permission) {
  const role = useMe().data?.user.role;
  return role ? hasPermission(role, permission) : false;
}

export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: () =>
      apiRequest<{
        items: ProjectSummary[];
      }>('/projects'),
  });
}

export function useDatabases() {
  return useQuery({
    queryKey: ['databases'],
    queryFn: () =>
      apiRequest<{
        items: DatabaseSummary[];
      }>('/databases'),
    refetchInterval: (query) => pollInterval(query.state.data?.items.map((item) => item.status) ?? []),
  });
}

export function useDatabase(databaseId: string | null | undefined) {
  return useQuery({
    queryKey: ['database', databaseId],
    queryFn: () => apiRequest<{ database: DatabaseDetail }>(`/databases/${databaseId}`),
    enabled: Boolean(databaseId),
    refetchInterval: (query) => pollInterval([query.state.data?.database.status]),
  });
}

export function useBillingSummary() {
  return useQuery({
    queryKey: ['billing-summary'],
    queryFn: () => apiRequest<BillingSummary>('/billing/summary'),
  });
}

export function useApiKeys() {
  return useQuery({
    queryKey: ['api-keys'],
    queryFn: () =>
      apiRequest<{
        items: ApiKeySummary[];
      }>('/api-keys'),
  });
}

export function useUsage(range: UsageRange, scope: UsageScope) {
  const params = new URLSearchParams({ range, ...scope });
  return useQuery({
    queryKey: ['usage', range, scope],
    queryFn: () => apiRequest<UsageReport>(`/usage?${params}`),
    // Keeps the current charts on screen while another range or filter loads.
    placeholderData: keepPreviousData,
    refetchInterval: usagePollMs,
  });
}

export function useAuditLogs(filters: AuditLogFilters = {}, limit = 50) {
  return useInfiniteQuery({
    enabled: useCan('audit:read'),
    queryKey: ['audit-logs', filters, limit],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({
        limit: String(limit),
        ...filters,
        ...(pageParam ? { cursor: pageParam } : {}),
      });
      return apiRequest<{ items: AuditLogEntry[]; nextCursor: string | null }>(`/audit-logs?${params}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    placeholderData: keepPreviousData,
  });
}
