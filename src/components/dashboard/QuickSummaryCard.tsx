import React from 'react';
import { CalendarClock, Layers, Plus, ShieldCheck } from 'lucide-react';
import { useKas } from '../../context/KasContext';
import { formatRupiah, getMonthLabel } from '../../lib/formatters';
import { computeFinancialTotals } from '../../lib/kasRules';

interface QuickSummaryCardProps {
  onOpenNewTransaction: () => void;
}

export const QuickSummaryCard: React.FC<QuickSummaryCardProps> = ({
  onOpenNewTransaction,
}) => {
  const { dataset, role, selectedMonth, setIsAuthModalOpen } = useKas();
  const totals = computeFinancialTotals(
    dataset.transactions,
    dataset.members,
    selectedMonth,
    dataset.settings.totalMonths
  );

  const nonCorePlusOther = totals.totalNonCoreCollected + totals.totalOtherIncome;

  return (
    <section className="bento-card p-5 sm:p-[22px] flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#181926]">
            Ringkasan Iuran
          </h2>
          <p className="text-xs text-[#6E7187]">
            Periode {getMonthLabel(selectedMonth)}
          </p>
        </div>
        <div className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187] shrink-0">
          <Layers className="w-4 h-4" strokeWidth={2} />
        </div>
      </div>

      {/* Grid 2x2 Sub-Cards */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="bento-subcard p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#6E7187]">
              Target Inti
            </span>
            <span className="w-2 h-2 rounded-full bg-[#1A1B25]" />
          </div>
          <p className="mt-1.5 text-base sm:text-[17px] font-bold text-[#181926] tabular-nums">
            {formatRupiah(totals.targetCoreDues)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CA0B5]">
            Bln 1: 110rb • Bln 2+: 100rb
          </p>
        </div>

        <div className="bento-subcard p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#6E7187]">
              Terkumpul Inti
            </span>
            <span className="w-2 h-2 rounded-full bg-[#5B46E8]" />
          </div>
          <p className="mt-1.5 text-base sm:text-[17px] font-bold text-[#5B46E8] tabular-nums">
            {formatRupiah(totals.totalCoreCollected)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CA0B5] tabular-nums">
            {totals.completionPct}% dari target
          </p>
        </div>

        <div className="bento-subcard p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#6E7187]">
              Non-Inti & Lain
            </span>
            <span className="w-2 h-2 rounded-full bg-[#9B8CF2]" />
          </div>
          <p className="mt-1.5 text-base sm:text-[17px] font-bold text-[#181926] tabular-nums">
            {formatRupiah(nonCorePlusOther)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CA0B5]">
            Nominal bebas tanpa tunggakan
          </p>
        </div>

        <div className="bento-subcard p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#6E7187]">
              Sisa Tagihan
            </span>
            <span className="w-2 h-2 rounded-full bg-[#F6A68D]" />
          </div>
          <p className="mt-1.5 text-base sm:text-[17px] font-bold text-[#C94A32] tabular-nums">
            {formatRupiah(totals.unpaidCoreAmount)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CA0B5]">
            Kekurangan anggota inti
          </p>
        </div>
      </div>

      {/* Bottom Action or Routine Reminder */}
      <div className="mt-4">
        {role === 'ADMIN' ? (
          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="w-full py-3 px-4 rounded-2xl bg-[#5B46E8] hover:bg-[#4935D4] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" strokeWidth={2.2} />
            <span>Catat Transaksi / Iuran</span>
          </button>
        ) : (
          <div className="rounded-2xl bg-[#F7F8FC] border border-[#ECEEF5] p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CalendarClock
                className="w-4 h-4 text-[#5B46E8] shrink-0"
                strokeWidth={2}
              />
              <span className="text-xs font-medium text-[#6E7187] truncate">
                {dataset.settings.dueDayNote}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#5B46E8] hover:underline"
            >
              <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Bendahara</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
