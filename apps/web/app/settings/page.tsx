import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@jostrix/ui';

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Workspace settings</CardTitle>
          <CardDescription>Security and operational defaults currently active for this workspace.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {[
            'Secure cookie sessions with CSRF tokens',
            'Audit log coverage for project, database, and API key mutations',
            'IP allowlist schema support for org and database scope',
            'Provisioning adapters that keep runtime providers swappable',
          ].map((item) => (
            <div key={item} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
              {item}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
