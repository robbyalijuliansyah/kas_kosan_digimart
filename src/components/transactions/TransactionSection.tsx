import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useKas } from '../../context/KasContext';
import { formatDateId, formatRupiah, getMonthLabel } from '../../lib/formatters';
import type { Transaction, TransactionKind } from '../../types/kas';
import { ConfirmDeleteModal } from '../modals/ConfirmDeleteModal';

interface TransactionSectionProps {
  onOpenNewTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
}

type KindFilter = 'ALL' | TransactionKind;

function getKindBadge(tx: Transaction) {
  if (tx.kind === 'PENGELUARAN') {
    return {
      label: 'Pengeluaran',
      className: 'bg-[#FDECE6] text-[#C94A32]',
      icon: ArrowUpRight,
      iconBg: 'bg-[#FDECE6] text-[#C94A32]',
    };
  }
  if (tx.kind === 'PEMASUKAN_LAIN') {
    return {
      label: 'Pemasukan Lain',
      className: 'bg-[#ECE9FE] text-[#5B46E8]',
      icon: ArrowDownLeft,
      iconBg: 'bg-[#ECE9FE] text-[#5B46E8]',
    };
  }
  return {
    label: tx.memberType === 'NON_INTI' ? 'Iuran Non-Inti' : 'Iuran Inti',
    className:
      tx.memberType === 'NON_INTI'
        ? 'bg-[#ECE9FE] text-[#5B46E8]'
        : 'bg-[#5B46E8] text-white',
    icon: Users,
    iconBg: 'bg-[#ECE9FE] text-[#5B46E8]',
  };
}

export const TransactionSection: React.FC<TransactionSectionProps> = ({
  onOpenNewTransaction,
  onEditTransaction,
}) => {
  const { dataset, role, selectedMonth, deleteTransaction } = useKas();
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<KindFilter>('ALL');
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return dataset.transactions
      .filter((tx) => {
        if (selectedMonth !== 'ALL' && tx.monthIndex !== selectedMonth) {
          return false;
        }
        if (kindFilter !== 'ALL' && tx.kind !== kindFilter) {
          return false;
        }
        if (!q) return true;
        const haystack = [
          tx.title,
          tx.category,
          tx.memberName ?? '',
          tx.paymentMethod,
          tx.note ?? '',
          `bulan ${tx.monthIndex}`,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.monthIndex - a.monthIndex;
      });
  }, [dataset.transactions, kindFilter, searchQuery, selectedMonth]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.kind === 'PENGELUARAN') {
        expense += tx.amount;
      } else {
        income += tx.amount;
      }
    }
    return { income, expense };
  }, [filteredTransactions]);

  return (
    <>
      <section className="bento-card p-5 sm:p-[22px]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#F5F6FA] flex items-center justify-center text-[#5B46E8] shrink-0">
              <ReceiptText className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#181926]">
                Jurnal Transaksi Kas Kosan
              </h2>
              <p className="text-xs text-[#6E7187] tabular-nums">
                {filteredTransactions.length} transaksi • Periode{' '}
                {getMonthLabel(selectedMonth)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="hidden sm:flex items-center gap-2 text-xs tabular-nums">
              <span className="px-2.5 py-1 rounded-full bg-[#F7F8FC] border border-[#ECEEF5] text-[#5B46E8] font-semibold">
                Masuk: {formatRupiah(filteredTotals.income)}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#FFF7F5] border border-[#FDECE6] text-[#C94A32] font-semibold">
                Keluar: {formatRupiah(filteredTotals.expense)}
              </span>
            </div>

            {role === 'ADMIN' && (
              <button
                type="button"
                onClick={onOpenNewTransaction}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B46E8] hover:bg-[#4935D4] text-white text-xs font-semibold transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                <span>Tambah Transaksi</span>
              </button>
            )}
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#9CA0B5] absolute left-3.5 top-1/2 -translate-y-1/2"
              strokeWidth={2}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama anggota, token, galon, metode..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-xs sm:text-sm text-[#181926] placeholder:text-[#9CA0B5] focus:outline-none focus:border-[#5B46E8]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: 'ALL', label: 'Semua' },
                { id: 'IURAN', label: 'Iuran' },
                { id: 'PEMASUKAN_LAIN', label: 'Pemasukan Lain' },
                { id: 'PENGELUARAN', label: 'Pengeluaran' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  kindFilter === tab.id
                    ? 'bg-[#1A1B25] text-white'
                    : 'bg-[#F5F6FA] text-[#6E7187] hover:text-[#181926]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Empty State */}
        {filteredTransactions.length === 0 ? (
          <div className="mt-4 bento-subcard p-8 text-center">
            <p className="text-sm font-semibold text-[#181926]">
              Tidak ada transaksi yang cocok
            </p>
            <p className="mt-1 text-xs text-[#6E7187]">
              Ubah kata kunci pencarian atau pilih filter bulan lainnya.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table View (>= 768px) */}
            <div className="mt-4 hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#ECEEF5] text-[11px] font-semibold uppercase tracking-wider text-[#9CA0B5]">
                    <th className="py-3 px-3">Tanggal & Bulan</th>
                    <th className="py-3 px-3">Keterangan</th>
                    <th className="py-3 px-3">Kategori / Jenis</th>
                    <th className="py-3 px-3">Metode</th>
                    <th className="py-3 px-3 text-right">Nominal</th>
                    {role === 'ADMIN' && (
                      <th className="py-3 px-3 text-right">Aksi</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEEF5] text-sm">
                  {filteredTransactions.map((tx) => {
                    const badge = getKindBadge(tx);
                    const Icon = badge.icon;
                    const isExpense = tx.kind === 'PENGELUARAN';

                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-[#F7F8FC]/80 transition-colors"
                      >
                        <td className="py-3 px-3 whitespace-nowrap">
                          <p className="text-xs font-semibold text-[#181926] tabular-nums">
                            {formatDateId(tx.date)}
                          </p>
                          <span className="inline-block mt-0.5 text-[11px] font-medium text-[#6E7187] tabular-nums">
                            Bulan {tx.monthIndex}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${badge.iconBg}`}
                            >
                              <Icon className="w-4 h-4" strokeWidth={2} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#181926] truncate max-w-[300px]">
                                {tx.title}
                              </p>
                              {tx.note && (
                                <p className="text-[11px] text-[#6E7187] truncate max-w-[300px]">
                                  {tx.note}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                            {tx.kind !== 'IURAN' && (
                              <span className="text-xs text-[#6E7187]">
                                {tx.category}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span className="px-2.5 py-1 rounded-lg bg-[#F5F6FA] text-xs font-medium text-[#6E7187]">
                            {tx.paymentMethod}
                          </span>
                        </td>

                        <td
                          className={`py-3 px-3 text-right font-bold whitespace-nowrap tabular-nums ${
                            isExpense ? 'text-[#C94A32]' : 'text-[#5B46E8]'
                          }`}
                        >
                          {isExpense ? '−' : '+'}
                          {formatRupiah(tx.amount)}
                        </td>

                        {role === 'ADMIN' && (
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEditTransaction(tx)}
                                className="w-8 h-8 rounded-lg bg-[#F5F6FA] hover:bg-[#ECE9FE] text-[#6E7187] hover:text-[#5B46E8] inline-flex items-center justify-center transition-colors"
                                title="Edit transaksi"
                                aria-label={`Edit ${tx.title}`}
                              >
                                <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setTxToDelete(tx)}
                                className="w-8 h-8 rounded-lg bg-[#F5F6FA] hover:bg-[#FDECE6] text-[#6E7187] hover:text-[#C94A32] inline-flex items-center justify-center transition-colors"
                                title="Hapus transaksi"
                                aria-label={`Hapus ${tx.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View (< 768px) */}
            <div className="mt-4 space-y-2.5 md:hidden">
              {filteredTransactions.map((tx) => {
                const badge = getKindBadge(tx);
                const Icon = badge.icon;
                const isExpense = tx.kind === 'PENGELUARAN';

                return (
                  <div
                    key={tx.id}
                    className="bento-subcard p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${badge.iconBg}`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={2} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#181926] leading-snug">
                          {tx.title}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap text-[11px] text-[#6E7187]">
                          <span className="tabular-nums">
                            {formatDateId(tx.date)}
                          </span>
                          <span>•</span>
                          <span className="tabular-nums">
                            Bln {tx.monthIndex}
                          </span>
                          <span>•</span>
                          <span>{tx.paymentMethod}</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          {tx.note && (
                            <span className="text-[11px] text-[#6E7187] truncate max-w-[180px]">
                              {tx.note}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span
                        className={`text-sm font-bold tabular-nums ${
                          isExpense ? 'text-[#E05A47]' : 'text-[#5B46E8]'
                        }`}
                      >
                        {isExpense ? '−' : '+'}
                        {formatRupiah(tx.amount)}
                      </span>

                      {role === 'ADMIN' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            className="w-7 h-7 rounded-lg bg-white border border-[#ECEEF5] text-[#6E7187] hover:text-[#5B46E8] flex items-center justify-center"
                            aria-label={`Edit ${tx.title}`}
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setTxToDelete(tx)}
                            className="w-7 h-7 rounded-lg bg-white border border-[#ECEEF5] text-[#6E7187] hover:text-[#C94A32] flex items-center justify-center"
                            aria-label={`Hapus ${tx.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <ConfirmDeleteModal
        isOpen={Boolean(txToDelete)}
        title="Hapus Transaksi?"
        description={
          txToDelete
            ? `Transaksi "${txToDelete.title}" sebesar ${formatRupiah(
                txToDelete.amount
              )} akan dihapus permanen dari catatan kas lokal.`
            : ''
        }
        onCancel={() => setTxToDelete(null)}
        onConfirm={() => {
          if (txToDelete) {
            deleteTransaction(txToDelete.id);
            setTxToDelete(null);
          }
        }}
      />
    </>
  );
};
