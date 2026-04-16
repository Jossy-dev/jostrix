import { Card, CardHeader, CardTitle, CardDescription } from '@jostrix/ui';
import { PublicShell } from '@/components/layout/public-shell';

export default function SecurityPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-semibold text-white">Security by default, not as an afterthought.</h1>
          <p className="mt-4 text-lg text-slate-400">
            The MVP prioritizes isolation, authentication, secret handling, and safe interfaces so JoStrix
            can grow into a serious infrastructure business on a solid base.
          </p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {[
            ['Secure cookie sessions', 'Dashboard auth uses revocable secure cookies and CSRF tokens.'],
            ['Secret handling', 'Passwords are hashed with Argon2 and runtime secrets are encrypted at rest.'],
            ['Safe command proxy', 'The REST layer only exposes an allowlisted command subset with validation.'],
            ['Auditability', 'Destructive control-plane actions are logged with actor and target metadata.'],
          ].map(([title, description]) => (
            <Card key={title}>
              <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
