'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PlanKey } from '@jostrix/config';
import { toast } from 'sonner';
import { apiRequest } from './api';
import type { DatabaseSummary } from './queries';

export interface AdminOverview {
  users: number;
  organizations: number;
  openMessages: number;
  databases: { total: number; byStatus: Partial<Record<string, number>> };
  usage: { commands: number; bandwidthMb: number };
  hosts: {
    id: string;
    name: string;
    capacityMb: number;
    allocatedMb: number;
    usedMb: number;
    databases: number;
  }[];
  failedTasks: {
    id: string;
    type: string;
    databaseName: string;
    organizationName: string;
    errorMessage: string | null;
    createdAt: string;
  }[];
}

export interface AdminOrganization {
  id: string;
  name: string;
  ownerEmail: string | null;
  planKey: PlanKey;
  commandLimit: number;
  databaseCount: number;
  commands: number;
  bandwidthMb: number;
  storageMb: number;
  createdAt: string;
}

export interface AdminDatabase extends DatabaseSummary {
  organizationId: string;
  organizationName: string;
  hostName: string | null;
  planKey: PlanKey;
  lastMeteredAt: string | null;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  isAdmin: boolean;
  disabled: boolean;
  organizationName: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminContactMessage {
  id: string;
  name: string;
  email: string;
  company: string | null;
  message: string;
  resolvedAt: string | null;
  createdAt: string;
}

const refreshMs = 15_000;

export function useAdminOverview() {
  return useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => apiRequest<AdminOverview>('/admin/overview'),
    refetchInterval: refreshMs,
    retry: false,
  });
}

export function useAdminList<Item>(
  resource: 'organizations' | 'databases' | 'users' | 'messages',
  search: string,
) {
  return useQuery({
    queryKey: ['admin', resource, search],
    queryFn: () =>
      apiRequest<{ items: Item[] }>(`/admin/${resource}?${new URLSearchParams({ search }).toString()}`),
    refetchInterval: refreshMs,
    placeholderData: (previous) => previous,
  });
}

export interface AdminAction {
  path: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  successMessage: string;
}

/** Runs one admin change, reports the outcome, and refreshes everything the change can affect. */
export function useAdminAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method, body }: AdminAction) =>
      apiRequest(`/admin${path}`, { method, body: JSON.stringify(body ?? {}) }),
    onSuccess: (_result, action) => toast.success(action.successMessage),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}
