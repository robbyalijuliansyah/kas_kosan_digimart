import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useKas } from '../../context/KasContext';
import { formatCompactRupiah, formatRupiah, getMonthLabel } from '../../lib/formatters';
import { computeFinancialTotals, computeMonthlySeries } from '../../lib/kasRules';

export const CashflowAreaChart: React.FC = () => {
  const { dataset, selectedMonth } = useKas();
  const series = computeMonthlySeries(
    dataset.transactions,
    dataset.settings.totalMonths
  );
  const totals = computeFinancialTotals(
    dataset.transactions,
    dataset.members,
    selectedMonth,
    dataset.settings.totalMonths
  );

  return (
    <section className="bento-card p-5 sm:p-[22px] flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#181926]">
            Tren Arus Kas Bulanan
          </h2>
          <p className="text-xs text-[#6E7187]">
            Perbandingan pemasukan & pengeluaran per bulan
          </p>
        </div>
        <div
          className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187] shrink-0"
          title="Grafik Arus Kas"
        >
          <TrendingUp className="w-4 h-4" strokeWidth={2} />
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center gap-4 text-xs font-medium text-[#6E7187]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#5B46E8]" />
          Pemasukan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F6A68D]" />
          Pengeluaran
        </span>
      </div>

      {/* Chart */}
      <div className="mt-2 h-[175px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={series}
            margin={{ top: 8, right: 6, left: -14, bottom: 0 }}
          >
            <defs>
              <linearGradient id="kasIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#5B46E8" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#5B46E8" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="kasExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#F6A68D" stopOpacity={0.38} />
                <stop offset="95%" stopColor="#F6A68D" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#ECEEF5"
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#9CA0B5', fontSize: 11 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tickFormatter={(val: number) =>
                val === 0 ? '0' : formatCompactRupiah(val).replace('Rp ', '')
              }
              tick={{ fill: '#9CA0B5', fontSize: 11 }}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                return (
                  <div className="rounded-2xl bg-[#1A1B25] text-white px-3.5 py-2.5 shadow-xl text-xs space-y-1">
                    <p className="font-semibold text-white/90">{label}</p>
                    {payload.map((entry) => (
                      <div
                        key={String(entry.dataKey)}
                        className="flex items-center justify-between gap-4 tabular-nums"
                      >
                        <span className="text-white/75">
                          {entry.dataKey === 'pemasukan'
                            ? 'Pemasukan'
                            : 'Pengeluaran'}
                        </span>
                        <span className="font-bold">
                          {formatRupiah(Number(entry.value ?? 0))}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="pemasukan"
              stroke="#5B46E8"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#kasIncomeGrad)"
            />
            <Area
              type="monotone"
              dataKey="pengeluaran"
              stroke="#F6A68D"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#kasExpenseGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom Metric Sub-cards */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="bento-subcard px-3.5 py-3">
          <p className="text-[11px] font-medium text-[#6E7187]">
            Masuk ({getMonthLabel(selectedMonth)})
          </p>
          <p className="mt-0.5 text-sm sm:text-base font-bold text-[#5B46E8] tabular-nums">
            {formatRupiah(totals.totalIncome)}
          </p>
        </div>
        <div className="bento-subcard px-3.5 py-3">
          <p className="text-[11px] font-medium text-[#6E7187]">
            Keluar ({getMonthLabel(selectedMonth)})
          </p>
          <p className="mt-0.5 text-sm sm:text-base font-bold text-[#C94A32] tabular-nums">
            {formatRupiah(totals.totalExpense)}
          </p>
        </div>
      </div>
    </section>
  );
};
