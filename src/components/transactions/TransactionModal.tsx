import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CreditCard,
  FileText,
  Tag,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useKas } from '../../context/KasContext';
import { formatRupiah } from '../../lib/formatters';
import {
  buildMemberMonthSummary,
  classifyMemberType,
  CORE_MEMBERS,
  EXPENSE_CATEGORIES,
  getRequiredDues,
  INCOME_CATEGORIES,
  resolveCoreMemberName,
} from '../../lib/kasRules';
import type {
  PaymentMethod,
  Transaction,
  TransactionKind,
} from '../../types/kas';

export interface DuesPreset {
  memberName: string;
  monthIndex: number;
  suggestedAmount: number;
}

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingTransaction?: Transaction | null;
  presetDues?: DuesPreset | null;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Transfer', 'Tunai', 'QRIS'];
const NON_CORE_QUICK_AMOUNTS = [25_000, 50_000, 75_000, 100_000];

function getTodayIso(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  editingTransaction,
  presetDues,
}) => {
  const {
    dataset,
    role,
    selectedMonth,
    addTransaction,
    updateTransaction,
  } = useKas();

  const [kind, setKind] = useState<TransactionKind>('IURAN');
  const [monthIndex, setMonthIndex] = useState<number>(1);
  const [date, setDate] = useState<string>(getTodayIso());
  const [memberInput, setMemberInput] = useState<string>('Robby');
  const [title, setTitle] = useState<string>('');
  const [titleEditedManually, setTitleEditedManually] = useState<boolean>(false);
  const [category, setCategory] = useState<string>('Iuran Anggota');
  const [amountStr, setAmountStr] = useState<string>('110000');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Transfer');
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const nonCoreMembers = useMemo(
    () => dataset.members.filter((m) => m.memberType === 'NON_INTI' && m.isActive),
    [dataset.members]
  );

  const monthOptions = useMemo(() => {
    const max = Math.max(dataset.settings.totalMonths + 1, monthIndex, 7);
    return Array.from({ length: max }, (_, idx) => idx + 1);
  }, [dataset.settings.totalMonths, monthIndex]);

  // Reset form state whenever modal opens or target transaction/preset changes
  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (editingTransaction) {
      setKind(editingTransaction.kind);
      setMonthIndex(editingTransaction.monthIndex);
      setDate(editingTransaction.date || getTodayIso());
      setMemberInput(editingTransaction.memberName ?? '');
      setTitle(editingTransaction.title);
      setTitleEditedManually(true);
      setCategory(editingTransaction.category);
      setAmountStr(String(editingTransaction.amount));
      setPaymentMethod(editingTransaction.paymentMethod);
      setNote(editingTransaction.note ?? '');
      return;
    }

    const defaultMonth = selectedMonth === 'ALL' ? 1 : selectedMonth;

    if (presetDues) {
      setKind('IURAN');
      setMonthIndex(presetDues.monthIndex);
      setDate(getTodayIso());
      setMemberInput(presetDues.memberName);
      setTitleEditedManually(false);
      setCategory('Iuran Anggota');
      setAmountStr(
        presetDues.suggestedAmount > 0 ? String(presetDues.suggestedAmount) : ''
      );
      setPaymentMethod('Transfer');
      setNote('');
      return;
    }

    const initialMember = 'Robby';
    const initialMemberObj = dataset.members.find(
      (m) => m.name.toLowerCase() === initialMember.toLowerCase()
    );
    const summary = initialMemberObj
      ? buildMemberMonthSummary(initialMemberObj, defaultMonth, dataset.transactions)
      : null;
    const suggested =
      summary && summary.remainingAmount > 0
        ? summary.remainingAmount
        : getRequiredDues('INTI', defaultMonth);

    setKind('IURAN');
    setMonthIndex(defaultMonth);
    setDate(getTodayIso());
    setMemberInput(initialMember);
    setTitleEditedManually(false);
    setCategory('Iuran Anggota');
    setAmountStr(String(suggested));
    setPaymentMethod('Transfer');
    setNote('');
  }, [isOpen, editingTransaction, presetDues, selectedMonth, dataset.members, dataset.transactions]);

  const detectedMemberType = useMemo(
    () => classifyMemberType(memberInput),
    [memberInput]
  );
  const canonicalCoreName = useMemo(
    () => resolveCoreMemberName(memberInput),
    [memberInput]
  );

  // Auto-generate judul transaksi iuran jika belum diubah manual
  useEffect(() => {
    if (!isOpen || editingTransaction || titleEditedManually) return;
    if (kind === 'IURAN') {
      const cleanName = (canonicalCoreName ?? memberInput).trim();
      if (!cleanName) {
        setTitle(`Iuran Bulan ${monthIndex}`);
      } else if (detectedMemberType === 'INTI') {
        setTitle(`Iuran Bulan ${monthIndex} - ${cleanName}`);
      } else {
        setTitle(`Kontribusi Non-Inti - ${cleanName}`);
      }
    }
  }, [
    isOpen,
    editingTransaction,
    titleEditedManually,
    kind,
    monthIndex,
    memberInput,
    canonicalCoreName,
    detectedMemberType,
  ]);

  if (!isOpen || role !== 'ADMIN') return null;

  const applySuggestedAmountForMember = (
    nextMemberName: string,
    nextMonth: number
  ) => {
    if (editingTransaction) return;
    const mType = classifyMemberType(nextMemberName);
    const canonical = resolveCoreMemberName(nextMemberName) ?? nextMemberName.trim();
    const existingMember = dataset.members.find(
      (m) => m.name.toLowerCase() === canonical.toLowerCase()
    );

    if (mType === 'INTI') {
      if (existingMember) {
        const summary = buildMemberMonthSummary(
          existingMember,
          nextMonth,
          dataset.transactions
        );
        if (summary.remainingAmount > 0) {
          setAmountStr(String(summary.remainingAmount));
          return;
        }
      }
      setAmountStr(String(getRequiredDues('INTI', nextMonth)));
    } else if (existingMember?.customNominal) {
      setAmountStr(String(existingMember.customNominal));
    } else {
      setAmountStr('50000');
    }
  };

  const handleKindChange = (nextKind: TransactionKind) => {
    setKind(nextKind);
    setError(null);
    if (nextKind === 'IURAN') {
      setCategory('Iuran Anggota');
      if (!memberInput.trim()) setMemberInput('Robby');
      setTitleEditedManually(false);
      applySuggestedAmountForMember(memberInput || 'Robby', monthIndex);
    } else if (nextKind === 'PENGELUARAN') {
      setCategory(EXPENSE_CATEGORIES[0]);
      if (!editingTransaction && !titleEditedManually) {
        setTitle('');
      }
    } else {
      setCategory(INCOME_CATEGORIES[1]);
      if (!editingTransaction && !titleEditedManually) {
        setTitle('');
      }
    }
  };

  const handleSelectMemberChip = (name: string) => {
    setMemberInput(name);
    setError(null);
    applySuggestedAmountForMember(name, monthIndex);
  };

  const handleMonthChange = (nextMonth: number) => {
    setMonthIndex(nextMonth);
    if (kind === 'IURAN' && !editingTransaction) {
      applySuggestedAmountForMember(memberInput, nextMonth);
    }
  };

  const numericAmount = Number(amountStr.replace(/[^\d]/g, '')) || 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (kind === 'IURAN' && !memberInput.trim()) {
      setError('Nama pembayar iuran wajib diisi.');
      return;
    }

    const finalTitle =
      title.trim() ||
      (kind === 'IURAN'
        ? detectedMemberType === 'INTI'
          ? `Iuran Bulan ${monthIndex} - ${canonicalCoreName ?? memberInput.trim()}`
          : `Kontribusi Non-Inti - ${memberInput.trim()}`
        : '');

    if (!finalTitle) {
      setError('Keterangan / judul transaksi wajib diisi.');
      return;
    }

    if (numericAmount <= 0) {
      setError('Nominal transaksi harus lebih dari Rp 0.');
      return;
    }

    const payload = {
      kind,
      monthIndex,
      date,
      title: finalTitle,
      category: kind === 'IURAN' ? 'Iuran Anggota' : category,
      amount: numericAmount,
      memberName:
        kind === 'IURAN'
          ? canonicalCoreName ?? memberInput.trim()
          : undefined,
      paymentMethod,
      note: note.trim() || undefined,
    };

    const res = editingTransaction
      ? updateTransaction(editingTransaction.id, payload)
      : addTransaction(payload);

    if (!res.ok) {
      setError(res.error ?? 'Gagal menyimpan transaksi.');
      return;
    }

    onClose();
  };

  const requiredIntiForMonth = getRequiredDues('INTI', monthIndex);

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-3 sm:p-4 bg-[#181926]/40 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-[24px] border border-[#ECEEF5] p-5 sm:p-6 shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3
              id="tx-modal-title"
              className="text-base sm:text-lg font-bold text-[#181926]"
            >
              {editingTransaction ? 'Edit Transaksi Kas' : 'Catat Transaksi Kas'}
            </h3>
            <p className="text-xs text-[#6E7187]">
              {kind === 'IURAN'
                ? 'Otomatis membedakan tarif anggota inti & non-inti'
                : 'Catat arus kas masuk/keluar kosan secara akurat'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187] hover:text-[#181926]"
            aria-label="Tutup modal transaksi"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        {/* Selector Jenis Transaksi */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#F5F6FA] border border-[#ECEEF5]">
          {(
            [
              {
                id: 'IURAN',
                label: 'Iuran',
                icon: Users,
              },
              {
                id: 'PENGELUARAN',
                label: 'Pengeluaran',
                icon: ArrowUpRight,
              },
              {
                id: 'PEMASUKAN_LAIN',
                label: 'Masuk Lain',
                icon: ArrowDownLeft,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = kind === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleKindChange(tab.id)}
                className={`py-2 px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? tab.id === 'PENGELUARAN'
                      ? 'bg-[#E05A47] text-white shadow-sm'
                      : 'bg-[#5B46E8] text-white shadow-sm'
                    : 'text-[#6E7187] hover:text-[#181926]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {/* Blok Khusus IURAN: Pilih / Ketik Anggota */}
          {kind === 'IURAN' && (
            <div className="p-3.5 rounded-2xl bg-[#F7F8FC] border border-[#ECEEF5] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#181926] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#5B46E8]" strokeWidth={2} />
                  <span>Nama Pembayar</span>
                </label>
                {memberInput.trim() && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      detectedMemberType === 'INTI'
                        ? 'bg-[#5B46E8] text-white'
                        : 'bg-[#ECE9FE] text-[#5B46E8]'
                    }`}
                  >
                    {detectedMemberType === 'INTI'
                      ? `Inti • Wajib ${formatRupiah(requiredIntiForMonth)}`
                      : 'Non-Inti • Nominal Bebas'}
                  </span>
                )}
              </div>

              {/* Quick Chips 7 Anggota Inti + Non-Inti Tersimpan */}
              <div className="flex flex-wrap gap-1.5">
                {CORE_MEMBERS.map((name) => {
                  const selected =
                    canonicalCoreName?.toLowerCase() === name.toLowerCase();
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => handleSelectMemberChip(name)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                        selected
                          ? 'bg-[#5B46E8] text-white'
                          : 'bg-white border border-[#ECEEF5] text-[#6E7187] hover:text-[#181926]'
                      }`}
                    >
                      {name}
                    </button>
                  );
                })}
                {nonCoreMembers.map((m) => {
                  const selected =
                    memberInput.trim().toLowerCase() === m.name.toLowerCase();
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectMemberChip(m.name)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                        selected
                          ? 'bg-[#1A1B25] text-white'
                          : 'bg-[#ECE9FE] text-[#5B46E8] hover:bg-[#5B46E8]/15'
                      }`}
                    >
                      {m.name} (Non-Inti)
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <UserPlus
                  className="w-4 h-4 text-[#9CA0B5] absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={2}
                />
                <input
                  type="text"
                  value={memberInput}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setMemberInput(nextVal);
                    if (!editingTransaction && nextVal.trim().length >= 3) {
                      const resolved = resolveCoreMemberName(nextVal);
                      if (resolved) {
                        applySuggestedAmountForMember(resolved, monthIndex);
                      }
                    }
                  }}
                  placeholder="Pilih di atas atau ketik nama baru (Non-Inti)"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#ECEEF5] text-xs sm:text-sm text-[#181926] placeholder:text-[#9CA0B5] focus:outline-none focus:border-[#5B46E8]"
                />
              </div>
            </div>
          )}

          {/* Periode Bulan & Tanggal */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#6E7187] mb-1">
                Periode Bulan
              </label>
              <select
                value={monthIndex}
                onChange={(e) => handleMonthChange(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-xs sm:text-sm font-semibold text-[#181926] focus:outline-none focus:border-[#5B46E8] tabular-nums"
              >
                {monthOptions.map((m) => (
                  <option key={m} value={m}>
                    Bulan {m} {m === 1 ? '(110rb)' : '(100rb)'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6E7187] mb-1">
                Tanggal Transaksi
              </label>
              <div className="relative">
                <Calendar
                  className="w-4 h-4 text-[#9CA0B5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={2}
                />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-xs sm:text-sm text-[#181926] focus:outline-none focus:border-[#5B46E8] tabular-nums"
                  required
                />
              </div>
            </div>
          </div>

          {/* Nominal */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#6E7187]">
                Nominal (Rp)
              </label>
              {numericAmount > 0 && (
                <span className="text-xs font-bold text-[#5B46E8] tabular-nums">
                  {formatRupiah(numericAmount)}
                </span>
              )}
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={amountStr}
              onChange={(e) =>
                setAmountStr(e.target.value.replace(/[^\d]/g, ''))
              }
              placeholder={
                kind === 'IURAN' && detectedMemberType === 'NON_INTI'
                  ? 'Contoh: 50000 (nominal bebas)'
                  : 'Masukkan nominal Rupiah'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-sm font-bold text-[#181926] focus:outline-none focus:border-[#5B46E8] tabular-nums"
              required
            />

            {/* Quick preset nominal untuk Non-Inti */}
            {kind === 'IURAN' && detectedMemberType === 'NON_INTI' && (
              <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-[#9CA0B5]">Cepat:</span>
                {NON_CORE_QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountStr(String(amt))}
                    className="px-2.5 py-1 rounded-full bg-[#ECE9FE] hover:bg-[#5B46E8] hover:text-white text-[#5B46E8] text-[11px] font-semibold transition-colors tabular-nums"
                  >
                    {formatRupiah(amt)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Kategori (untuk Pengeluaran & Pemasukan Lain) */}
          {kind !== 'IURAN' && (
            <div>
              <label className="block text-xs font-semibold text-[#6E7187] mb-1">
                Kategori
              </label>
              <div className="relative">
                <Tag
                  className="w-4 h-4 text-[#9CA0B5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={2}
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-xs sm:text-sm font-medium text-[#181926] focus:outline-none focus:border-[#5B46E8]"
                >
                  {(kind === 'PENGELUARAN'
                    ? EXPENSE_CATEGORIES
                    : INCOME_CATEGORIES.filter((c) => c !== 'Iuran Anggota')
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Keterangan / Judul */}
          <div>
            <label className="block text-xs font-semibold text-[#6E7187] mb-1">
              Keterangan Transaksi
            </label>
            <div className="relative">
              <FileText
                className="w-4 h-4 text-[#9CA0B5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={2}
              />
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleEditedManually(true);
                }}
                placeholder={
                  kind === 'PENGELUARAN'
                    ? 'Contoh: Isi Token Listrik / Bayar Sewa Kosan'
                    : kind === 'PEMASUKAN_LAIN'
                      ? 'Contoh: Penjualan Botol Bekas'
                      : 'Contoh: Iuran Bulan 1 - Robby'
                }
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-xs sm:text-sm text-[#181926] placeholder:text-[#9CA0B5] focus:outline-none focus:border-[#5B46E8]"
                required
              />
            </div>
          </div>

          {/* Metode Pembayaran & Catatan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#6E7187] mb-1">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 border transition-colors ${
                      paymentMethod === method
                        ? 'bg-[#1A1B25] text-white border-[#1A1B25]'
                        : 'bg-[#F7F8FC] text-[#6E7187] border-[#ECEEF5] hover:text-[#181926]'
                    }`}
                  >
                    <CreditCard className="w-3 h-3 hidden sm:inline" strokeWidth={2} />
                    <span>{method}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6E7187] mb-1">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Mis. Cicilan tahap 1"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-xs sm:text-sm text-[#181926] placeholder:text-[#9CA0B5] focus:outline-none focus:border-[#5B46E8]"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#C94A32] bg-[#FDECE6] px-3 py-2 rounded-xl">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-[#6E7187] bg-[#F5F6FA] hover:bg-[#ECEEF5] transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#5B46E8] hover:bg-[#4935D4] transition-colors shadow-sm"
            >
              {editingTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
