import React, { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildCumulativeXpSeries,
  formatLocalDate,
  type XpChartPoint,
  type XpChartRange,
} from '../utils/gamification';

interface XpProgressChartProps {
  xpByDate: Record<string, number>;
  totalXp: number;
}

const RANGE_OPTIONS: Array<{ id: XpChartRange; label: string }> = [
  { id: '7d', label: '7 dias' },
  { id: '30d', label: '30 dias' },
  { id: '1y', label: '1 ano' },
  { id: 'all', label: 'Todo tempo' },
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: XpChartPoint }>;
}

const XpTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] px-3.5 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
        {pt.dayShort} · {pt.fullDateLabel}
      </p>
      <p className="mt-1 font-mono font-bold tabular-nums text-[#8B5D8E] dark:text-[#DFAFE4]">
        {pt.cumulativeXp} XP acumulados
      </p>
      <p className="mt-0.5 font-mono tabular-nums text-[#6E4B35] dark:text-[#C4BAC9]">
        {pt.dailyXp > 0 ? `+${pt.dailyXp} XP ganhos no dia` : 'Sem ganho de XP neste dia'}
      </p>
    </div>
  );
};

export const XpProgressChart: React.FC<XpProgressChartProps> = ({
  xpByDate,
  totalXp,
}) => {
  const [selectedRange, setSelectedRange] = useState<XpChartRange>('7d');
  const todayStr = formatLocalDate(new Date());

  const chartData = useMemo(
    () => buildCumulativeXpSeries(xpByDate, totalXp, selectedRange, todayStr),
    [xpByDate, totalXp, selectedRange, todayStr]
  );

  const todayXp = chartData[chartData.length - 1]?.dailyXp ?? 0;
  const showAllDots = chartData.length <= 20;

  return (
    <div
      data-testid="xp-progress-chart"
      className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-5"
    >
      <div className="flex flex-col gap-3 desktop:flex-row desktop:items-center desktop:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#8B5D8E] dark:text-[#DFAFE4] flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5" />
            Evolução de Aprendizado
          </p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-3">
            <h2 className="text-lg font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">
              XP diário acumulado
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#6E4B35] dark:text-[#C4BAC9]">
              {totalXp} XP totais · {todayXp > 0 ? `+${todayXp} XP hoje` : '0 XP hoje'}
            </span>
          </div>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#EFE4D2] dark:bg-[#323232] p-1 self-start desktop:self-auto"
          role="group"
          aria-label="Período do gráfico de XP"
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = selectedRange === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                data-testid={`xp-range-${opt.id}`}
                onClick={() => setSelectedRange(opt.id)}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FFFDF9] text-[#3B1E0E] shadow-xs ring-1 ring-[#E2D2BA] dark:bg-[#292929] dark:text-[#F3EFF5] dark:ring-[#4A4A4A]'
                    : 'text-[#6E4B35] hover:text-[#3B1E0E] dark:text-[#C4BAC9] dark:hover:text-[#F3EFF5]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 h-60 w-full min-w-0">
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
          >
            <defs>
              <linearGradient id="xpAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--brand-accent)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--brand-accent)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--brand-border)" />
            <XAxis
              dataKey="label"
              tick={{ fill: 'var(--brand-muted)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              interval={selectedRange === '7d' ? 0 : 'preserveStartEnd'}
              minTickGap={selectedRange === '7d' ? 8 : 34}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: 'var(--brand-muted)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={48}
            />
            <Tooltip content={<XpTooltip />} />
            <Area
              type="monotone"
              dataKey="cumulativeXp"
              name="XP acumulado"
              stroke="var(--brand-violet)"
              strokeWidth={2.5}
              fill="url(#xpAreaGradient)"
              dot={
                showAllDots
                  ? { r: 3.5, fill: 'var(--brand-accent)', stroke: 'var(--brand-violet)', strokeWidth: 1.5 }
                  : false
              }
              activeDot={{ r: 5, fill: 'var(--brand-accent)', stroke: 'var(--brand-violet)', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
