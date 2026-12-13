import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { useKas } from '../../context/KasContext';
import { formatCompactRupiah, formatRupiah } from '../../lib/formatters';
import { computeMonthlySeries } from '../../lib/kasRules';

export const MonthlyBarCard: React.FC = () => {
  const { dataset } = useKas();
  const series = computeMonthlySeries(
    dataset.transactions,
    dataset.settings.totalMonths
  );

  return (
    <section className="bento-card p-5 sm:p-[22px] flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#181926]">
            Perbandingan Bulanan
          </h2>
          <p className="text-xs text-[#6E7187]">
            Masuk vs Keluar dari Bulan 1 s/d {dataset.settings.totalMonths}
          </p>
        </div>
        <div className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187] shrink-0">
          <BarChart3 className="w-4 h-4" strokeWidth={2} />
        </div>
      </div>

      <div className="mt-3 h-[165px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={series}
            margin={{ top: 8, right: 6, left: -14, bottom: 0 }}
            barGap={4}
          >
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
              cursor={{ fill: '#F5F6FA', radius: 10 }}
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                return (
                  <div className="rounded-2xl bg-[#1A1B25] text-white px-3.5 py-2.5 text-xs shadow-xl space-y-1">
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
            <Bar
              dataKey="pemasukan"
              fill="#5B46E8"
              radius={[8, 8, 8, 8]}
              maxBarSize={18}
            />
            <Bar
              dataKey="pengeluaran"
              fill="#F6A68D"
              radius={[8, 8, 8, 8]}
              maxBarSize={18}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
