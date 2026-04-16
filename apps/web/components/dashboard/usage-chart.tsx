'use client';

import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@jostrix/ui';
import { formatCompactNumber, formatTimeLabel } from '@/lib/utils';

interface UsageChartSeries {
  key: string;
  label: string;
  color: string;
}

interface UsageChartProps {
  title: string;
  description: string;
  data: Record<string, string | number>[];
  series?: UsageChartSeries[];
}

const defaultSeries: UsageChartSeries[] = [
  {
    key: 'commands',
    label: 'Commands',
    color: '#ffffff',
  },
];

export function UsageChart({ title, description, data, series = defaultSeries }: UsageChartProps) {
  return (
    <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
      <CardHeader className="border-b border-white/10 pb-5">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="p-6">
        <div className="h-[340px]">
          {data.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ left: -18, right: 8, top: 6, bottom: 0 }}>
                <defs>
                  {series.map((item, index) => (
                    <linearGradient key={item.key} id={`usage-fill-${item.key}`} x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor={item.color} stopOpacity={index === 0 ? 0.24 : 0.14} />
                      <stop offset="100%" stopColor={item.color} stopOpacity={0.02} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="bucketStart"
                  tickFormatter={(value: string) => formatTimeLabel(value)}
                  stroke="#64748b"
                  tickLine={false}
                  axisLine={false}
                  dy={8}
                />
                <YAxis
                  stroke="#64748b"
                  tickFormatter={(value: number) => formatCompactNumber(Number(value))}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [`${formatCompactNumber(Number(value))} commands`, name]}
                  labelFormatter={(value: string) => formatTimeLabel(value)}
                  contentStyle={{
                    backgroundColor: '#0a1118',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '18px',
                    boxShadow: '0 20px 45px rgba(0,0,0,0.28)',
                  }}
                />
                {series.map((item, index) =>
                  index === 0 ? (
                    <Area
                      key={item.key}
                      type="monotone"
                      dataKey={item.key}
                      name={item.label}
                      stroke={item.color}
                      strokeWidth={2.4}
                      fill={`url(#usage-fill-${item.key})`}
                      dot={false}
                      activeDot={{ r: 4, fill: item.color, stroke: '#081019', strokeWidth: 2 }}
                    />
                  ) : (
                    <Line
                      key={item.key}
                      type="monotone"
                      dataKey={item.key}
                      name={item.label}
                      stroke={item.color}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, fill: item.color, stroke: '#081019', strokeWidth: 2 }}
                    />
                  ),
                )}
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="relative h-full overflow-hidden rounded-[28px] border border-white/10 bg-[#101925]">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:14.285%_20%,100%_20%] opacity-35" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
