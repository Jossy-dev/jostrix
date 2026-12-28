import type { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, cn } from '@jostrix/ui';

export const authLinkClass = 'text-ink underline underline-offset-4';

export function AuthCard({
  title,
  description,
  className,
  children,
}: {
  title: string;
  description?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn('auth-card w-full max-w-md', className)}>
      <CardHeader>
        <CardTitle as="h1">{title}</CardTitle>
        {description ? <CardDescription className="break-words leading-6">{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
