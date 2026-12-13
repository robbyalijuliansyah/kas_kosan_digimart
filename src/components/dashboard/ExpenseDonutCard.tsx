import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';
import { useKas } from '../../context/KasContext';
import { formatRupiah, getMonthLabel } from '../../lib/formatters';
import { computeExpenseDistribution } from '../../lib/kasRules';

const DONUT_COLORS = [
  '#1A1B25', // Obsidian
  '#5B46E8', // Royal Violet
  '#9B8CF2', // Lavender
  '#F6A68D', // Peach Coral
  '#C4B5FD',
  '#FCD34D',
];

export const ExpenseDonutCard: React.FC = () => {
  const { dataset, selectedMonth } = useKas();
  const slices = computeExpenseDistribution(dataset.transactions, selectedMonth);
  const totalExpense = slices.reduce((sum, s) => sum + s.amount, 0);

  return (
    <section className="bento-card p-5 sm:p-[22px] flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#181926]">
            Distribusi Pengeluaran
          </h2>
          <p className="text-xs text-[#6E7187]">
            Proporsi kategori ({getMonthLabel(selectedMonth)})
          </p>
        </div>
        <div className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187] shrink-0">
          <PieIcon className="w-4 h-4" strokeWidth={2} />
        </div>
      </div>

      {slices.length === 0 ? (
        <div className="my-8 bento-subcard p-6 text-center text-xs text-[#6E7187]">
          Belum ada catatan pengeluaran pada periode {getMonthLabel(selectedMonth)}.
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          {/* Donut Chart */}
          <div className="sm:col-span-5 relative h-[165px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={44}
                  outerRadius={70}
                  paddingAngle={3}
                  stroke="none"
                >
                  {slices.map((slice, idx) => (
                    <Cell
                      key={slice.category}
                      fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const item = payload[0].payload as {
                      category: string;
                      amount: number;
                      percentage: number;
                    };
                    return (
                      <div className="rounded-xl bg-[#1A1B25] text-white px-3 py-2 text-xs shadow-lg">
                        <p className="font-semibold">{item.category}</p>
                        <p className="tabular-nums text-white/90">
                          {formatRupiah(item.amount)} ({item.percentage}%)
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-medium text-[#9CA0B5]">
                Total Keluar
              </span>
              <span className="text-xs font-bold text-[#181926] tabular-nums">
                {formatRupiah(totalExpense)}
              </span>
            </div>
          </div>

          {/* Breakdown List */}
          <div className="sm:col-span-7 space-y-2">
            {slices.map((slice, idx) => (
              <div
                key={slice.category}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        DONUT_COLORS[idx % DONUT_COLORS.length],
                    }}
                  />
                  <span className="font-medium text-[#181926] truncate">
                    {slice.category}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="text-[#6E7187] font-semibold">
                    {formatRupiah(slice.amount)}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#F5F6FA] text-[10px] font-semibold text-[#181926]">
                    {slice.percentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
