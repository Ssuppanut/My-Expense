import {
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CategoryTotal, PacePoint } from '@/lib/aggregate';
import { formatTHB, formatTHBCompact } from '@/lib/money';
import { useTranslation } from 'react-i18next';

export function DonutChart({ data, total }: { data: CategoryTotal[]; total: number }) {
  const { t } = useTranslation();
  return (
    <div className="relative mx-auto size-44" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart accessibilityLayer={false}>
          <Pie
            data={data}
            dataKey="amount"
            nameKey="categoryId"
            innerRadius="68%"
            outerRadius="100%"
            paddingAngle={data.length > 1 ? 1.5 : 0}
            stroke="none"
            rootTabIndex={-1}
            isAnimationActive={false}
          >
            {data.map((d) => (
              <Cell key={d.categoryId} fill={d.category?.color ?? '#64748B'} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xs text-muted-foreground">{t('dashboard.totalSpent')}</span>
        <span className="text-base font-bold tabular">
          {formatTHB(total, { hideZeroDecimals: true })}
        </span>
      </div>
    </div>
  );
}

export function PaceChart({ data }: { data: PacePoint[] }) {
  const { t } = useTranslation();
  return (
    <div className="h-48 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          accessibilityLayer={false}
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        >
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            ticks={[1, 8, 15, 22, 29]}
            tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
          />
          <YAxis
            width={52}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => formatTHBCompact(v)}
            tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
          />
          <Tooltip
            formatter={(v, name) => [
              formatTHB(Number(v), { hideZeroDecimals: true }),
              name === 'current' ? t('dashboard.thisMonthLabel') : t('dashboard.lastMonthLabel'),
            ]}
            labelFormatter={(l) => `${t('dashboard.day')} ${l}`}
            contentStyle={{
              background: 'var(--popover)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              color: 'var(--popover-foreground)',
            }}
          />
          <Line
            type="monotone"
            dataKey="previous"
            stroke="var(--muted-foreground)"
            strokeDasharray="5 4"
            strokeWidth={1.5}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="current"
            stroke="var(--primary)"
            strokeWidth={2.5}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
