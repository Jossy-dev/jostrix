'use client';

import { useQuery } from '@tanstack/react-query';
import { apiRequest } from './api';

export interface MeResponse {
  user: {
    id?: string;
    name: string;
    email: string;
    organizationName: string;
    role: string;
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

export interface ApiKeySummary {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt?: string | null;
}

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => apiRequest<MeResponse>('/me'),
    retry: false,
  });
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
  });
}

export function useBillingSummary() {
  return useQuery({
    queryKey: ['billing-summary'],
    queryFn: () => apiRequest<Record<string, unknown>>('/billing/summary'),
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

export function useAuditLogs() {
  return useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => apiRequest<{ items: Record<string, unknown>[] }>('/audit-logs'),
  });
}
