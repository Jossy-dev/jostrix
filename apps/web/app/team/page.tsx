'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@jostrix/ui';
import { useMe } from '@/lib/queries';

export default function TeamPage() {
  const { data } = useMe();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Team and roles</CardTitle>
          <CardDescription>Current organization members and access roles.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="font-medium text-white">{data?.user.name ?? 'Workspace member'}</div>
            <div className="mt-1 text-sm text-slate-400">
              {data?.user.email} · {data?.user.role}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-400">
            This workspace currently shows the active member record. Additional members will appear here as
            soon as they are added.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
