import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Sparkles, Wallet } from 'lucide-react';
import { useKas } from '../../context/KasContext';
import { formatRupiah, getMonthLabel } from '../../lib/formatters';
import { computeFinancialTotals } from '../../lib/kasRules';

export const HeroBalanceCard: React.FC = () => {
  const { dataset, selectedMonth, setSelectedMonth } = useKas();

  const totals = computeFinancialTotals(
    dataset.transactions,
    dataset.members,
    selectedMonth,
    dataset.settings.totalMonths
  );

  // SVG progress ring geometry
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (totals.completionPct / 100) * circumference;

  const quickMonths: Array<number | 'ALL'> = [1, 2, 3, 'ALL'];

  return (
    <section className="hero-gradient-card p-5 sm:p-6 text-white flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/18 backdrop-blur-md text-[11px] font-semibold tracking-wide">
            <Wallet className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Total Saldo Kas Bersih</span>
          </div>
          <p className="mt-3 text-[26px] sm:text-[32px] font-bold tracking-tight leading-tight tabular-nums">
            {formatRupiah(totals.netBalanceAllTime)}
          </p>
          <p className="mt-1 text-xs text-white/80 tabular-nums">
            Akumulasi masuk {formatRupiah(totals.allTimeIncome)} − keluar{' '}
            {formatRupiah(totals.allTimeExpense)}
          </p>
        </div>

        {/* Progress Ring Iuran */}
        <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              r={radius}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="7"
              fill="none"
            />
            <circle
              cx="40"
              cy="40"
              r={radius}
              stroke="#FFFFFF"
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-sm font-bold tabular-nums leading-none">
              {totals.completionPct}%
            </span>
            <span className="text-[9px] font-medium text-white/80 mt-0.5">
              Iuran Inti
            </span>
          </div>
        </div>
      </div>

      {/* Period Info & Glass Metric Pills */}
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-white/16 backdrop-blur-md p-3 border border-white/15">
          <div className="flex items-center gap-1.5 text-[11px] text-white/85 font-medium">
            <ArrowDownLeft className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Masuk ({getMonthLabel(selectedMonth)})</span>
          </div>
          <p className="mt-1 text-sm sm:text-base font-bold tabular-nums">
            {formatRupiah(totals.totalIncome)}
          </p>
        </div>

        <div className="rounded-2xl bg-white/16 backdrop-blur-md p-3 border border-white/15">
          <div className="flex items-center gap-1.5 text-[11px] text-white/85 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Keluar ({getMonthLabel(selectedMonth)})</span>
          </div>
          <p className="mt-1 text-sm sm:text-base font-bold tabular-nums">
            {formatRupiah(totals.totalExpense)}
          </p>
        </div>
      </div>

      {/* Quick Filter Switcher */}
      <div className="mt-4 pt-3.5 border-t border-white/20 flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/90">
          <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
          <span className="tabular-nums">
            {totals.lunasCount}/{totals.totalSlots} slot inti lunas
          </span>
        </div>

        <div className="flex items-center gap-1">
          {quickMonths.map((m) => (
            <button
              key={String(m)}
              type="button"
              onClick={() => setSelectedMonth(m)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                selectedMonth === m
                  ? 'bg-white text-[#4E38D6]'
                  : 'bg-white/18 text-white hover:bg-white/28'
              }`}
            >
              {m === 'ALL' ? 'Semua' : `Bln ${m}`}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
