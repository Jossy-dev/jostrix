import { ArrowUpRight } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card.js';

type StatsCardProps = {
  label: string;
  value: string;
  delta?: string;
  hint?: string;
};

export function StatsCard({ label, value, delta, hint }: StatsCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl">{value}</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-between pt-0 text-sm text-slate-400">
        <span>{hint ?? ''}</span>
        {delta ? (
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <ArrowUpRight className="h-4 w-4" />
            {delta}
          </span>
        ) : null}
      </CardContent>
    </Card>
  );
}
