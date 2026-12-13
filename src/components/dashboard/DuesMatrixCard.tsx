import React, { useMemo, useState } from 'react';
import { Grid3X3, Plus, UserCheck, Users } from 'lucide-react';
import { useKas } from '../../context/KasContext';
import { formatRupiah } from '../../lib/formatters';
import { buildMemberMonthSummary } from '../../lib/kasRules';
import type { DuesStatus } from '../../types/kas';

interface DuesMatrixCardProps {
  onQuickRecordDues: (memberName: string, monthIndex: number, suggestedAmount: number) => void;
}

type MemberFilter = 'ALL' | 'INTI' | 'NON_INTI' | 'BELUM_LUNAS';

function getStatusPill(status: DuesStatus) {
  switch (status) {
    case 'LUNAS':
      return {
        label: 'Lunas',
        className: 'bg-[#5B46E8] text-white',
      };
    case 'KONTRIBUSI_LUNAS':
      return {
        label: 'Non-Inti (Custom)',
        className: 'bg-[#ECE9FE] text-[#5B46E8]',
      };
    case 'CICIL':
      return {
        label: 'Cicil',
        className: 'bg-[#FEF3C7] text-[#B45309]',
      };
    default:
      return {
        label: 'Belum Bayar',
        className: 'bg-[#FDECE6] text-[#C94A32]',
      };
  }
}

export const DuesMatrixCard: React.FC<DuesMatrixCardProps> = ({
  onQuickRecordDues,
}) => {
  const { dataset, role, selectedMonth, setSelectedMonth } = useKas();
  const [filter, setFilter] = useState<MemberFilter>('ALL');

  const months = useMemo(
    () =>
      Array.from(
        { length: dataset.settings.totalMonths },
        (_, idx) => idx + 1
      ),
    [dataset.settings.totalMonths]
  );

  // Bulan yang digunakan untuk daftar status anggota di bawah matriks
  const activeInspectMonth = selectedMonth === 'ALL' ? 1 : selectedMonth;

  const coreMembers = useMemo(
    () => dataset.members.filter((m) => m.memberType === 'INTI' && m.isActive),
    [dataset.members]
  );

  const memberSummaries = useMemo(() => {
    return dataset.members
      .filter((m) => m.isActive)
      .map((member) => {
        if (selectedMonth === 'ALL') {
          // Saat Semua Bulan dipilih, tampilkan total pembayaran seluruh bulan aktif
          const totalPaid = dataset.transactions
            .filter(
              (tx) =>
                tx.kind === 'IURAN' &&
                (tx.memberId === member.id ||
                  tx.memberName?.toLowerCase() === member.name.toLowerCase())
            )
            .reduce((acc, tx) => acc + tx.amount, 0);

          // Hitung bulan berjalan (bulan 1..3/4 yang sudah ada transaksi)
          const activeMonths = months.filter((m) =>
            dataset.transactions.some((tx) => tx.monthIndex === m)
          );
          const checkMonths = activeMonths.length > 0 ? activeMonths : [1];
          const totalRequired =
            member.memberType === 'INTI'
              ? checkMonths.reduce(
                  (sum, m) => sum + (m === 1 ? 110_000 : 100_000),
                  0
                )
              : totalPaid;

          const status: DuesStatus =
            member.memberType === 'NON_INTI'
              ? totalPaid > 0
                ? 'KONTRIBUSI_LUNAS'
                : 'BELUM_BAYAR'
              : totalPaid >= totalRequired
                ? 'LUNAS'
                : totalPaid > 0
                  ? 'CICIL'
                  : 'BELUM_BAYAR';

          return {
            member,
            monthIndex: checkMonths[checkMonths.length - 1],
            requiredAmount: totalRequired,
            paidAmount: totalPaid,
            remainingAmount:
              member.memberType === 'INTI'
                ? Math.max(0, totalRequired - totalPaid)
                : 0,
            status,
          };
        }

        return buildMemberMonthSummary(
          member,
          selectedMonth,
          dataset.transactions
        );
      })
      .filter((item) => {
        if (filter === 'INTI') return item.member.memberType === 'INTI';
        if (filter === 'NON_INTI') return item.member.memberType === 'NON_INTI';
        if (filter === 'BELUM_LUNAS') {
          return (
            item.member.memberType === 'INTI' &&
            (item.status === 'CICIL' || item.status === 'BELUM_BAYAR')
          );
        }
        return true;
      });
  }, [dataset.members, dataset.transactions, filter, months, selectedMonth]);

  return (
    <section className="bento-card p-5 sm:p-[22px] h-full flex flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#181926]">
            Matriks & Status Iuran Penghuni
          </h2>
          <p className="text-xs text-[#6E7187]">
            7 anggota inti (Rp 110rb Bln 1, Rp 100rb Bln 2+) & kontributor non-inti
          </p>
        </div>
        <div className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187] shrink-0">
          <Grid3X3 className="w-4 h-4" strokeWidth={2} />
        </div>
      </div>

      {/* Legend Matriks */}
      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#6E7187]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#5B46E8]" />
          Lunas
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#9B8CF2]" />
          Cicil
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#FDECE6] border border-[#F6A68D]" />
          Belum Bayar
        </span>
      </div>

      {/* Matriks Kotak Warna (Design Kas Overview Widget Style) */}
      <div className="mt-3 overflow-x-auto pb-1">
        <div className="min-w-[460px]">
          <div
            className="grid gap-1.5 items-center text-[11px] font-semibold text-[#9CA0B5] mb-1.5"
            style={{
              gridTemplateColumns: `110px repeat(${months.length}, minmax(42px, 1fr))`,
            }}
          >
            <span>Anggota Inti</span>
            {months.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedMonth(m)}
                className={`text-center py-1 rounded-lg transition-colors tabular-nums ${
                  selectedMonth === m
                    ? 'bg-[#ECE9FE] text-[#5B46E8]'
                    : 'hover:bg-[#F5F6FA]'
                }`}
              >
                Bln {m}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            {coreMembers.map((member) => (
              <div
                key={member.id}
                className="grid gap-1.5 items-center"
                style={{
                  gridTemplateColumns: `110px repeat(${months.length}, minmax(42px, 1fr))`,
                }}
              >
                <span className="text-xs font-semibold text-[#181926] truncate pr-2">
                  {member.name}
                </span>
                {months.map((m) => {
                  const summary = buildMemberMonthSummary(
                    member,
                    m,
                    dataset.transactions
                  );
                  const cellClass =
                    summary.status === 'LUNAS'
                      ? 'bg-[#5B46E8] text-white'
                      : summary.status === 'CICIL'
                        ? 'bg-[#9B8CF2] text-white'
                        : 'bg-[#FDECE6] text-[#C94A32] border border-[#F6A68D]/60';

                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        if (
                          role === 'ADMIN' &&
                          summary.status !== 'LUNAS'
                        ) {
                          onQuickRecordDues(
                            member.name,
                            m,
                            summary.remainingAmount
                          );
                        } else {
                          setSelectedMonth(m);
                        }
                      }}
                      title={`${member.name} • Bulan ${m}: ${formatRupiah(
                        summary.paidAmount
                      )} / ${formatRupiah(summary.requiredAmount)}`}
                      className={`h-8 rounded-[10px] text-[10px] font-bold flex items-center justify-center transition-transform hover:scale-[1.04] tabular-nums ${cellClass}`}
                    >
                      {summary.paidAmount > 0
                        ? `${Math.round(summary.paidAmount / 1000)}k`
                        : '—'}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filter Daftar Anggota */}
      <div className="mt-5 pt-4 border-t border-[#ECEEF5] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#181926]">
          <Users className="w-4 h-4 text-[#5B46E8]" strokeWidth={2} />
          <span>
            Daftar Status (
            {selectedMonth === 'ALL'
              ? 'Akumulasi Periode Aktif'
              : `Bulan ${activeInspectMonth}`}
            )
          </span>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {(
            [
              { id: 'ALL', label: 'Semua' },
              { id: 'INTI', label: 'Inti' },
              { id: 'NON_INTI', label: 'Non-Inti' },
              { id: 'BELUM_LUNAS', label: 'Belum Lunas' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                filter === tab.id
                  ? 'bg-[#1A1B25] text-white'
                  : 'bg-[#F5F6FA] text-[#6E7187] hover:text-[#181926]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Status Member */}
      <div className="mt-3 space-y-2">
        {memberSummaries.length === 0 ? (
          <div className="bento-subcard p-4 text-center text-xs text-[#6E7187]">
            Tidak ada anggota yang cocok dengan filter ini.
          </div>
        ) : (
          memberSummaries.map((item) => {
            const pill = getStatusPill(item.status);
            return (
              <div
                key={item.member.id}
                className="bento-subcard px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                      item.member.memberType === 'INTI'
                        ? 'bg-[#ECE9FE] text-[#5B46E8]'
                        : 'bg-white border border-[#ECEEF5] text-[#6E7187]'
                    }`}
                  >
                    {item.member.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-semibold text-[#181926] truncate">
                        {item.member.name}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-white text-[#6E7187] border border-[#ECEEF5]">
                        {item.member.memberType === 'INTI'
                          ? 'Inti'
                          : 'Non-Inti'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6E7187] tabular-nums">
                      Terbayar {formatRupiah(item.paidAmount)}
                      {item.member.memberType === 'INTI' &&
                        ` / ${formatRupiah(item.requiredAmount)}`}
                      {item.remainingAmount > 0 &&
                        ` • Kurang ${formatRupiah(item.remainingAmount)}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${pill.className}`}
                  >
                    {pill.label}
                  </span>

                  {role === 'ADMIN' &&
                    item.member.memberType === 'INTI' &&
                    item.status !== 'LUNAS' && (
                      <button
                        type="button"
                        onClick={() =>
                          onQuickRecordDues(
                            item.member.name,
                            selectedMonth === 'ALL'
                              ? item.monthIndex
                              : selectedMonth,
                            item.remainingAmount > 0
                              ? item.remainingAmount
                              : selectedMonth === 1
                                ? 110_000
                                : 100_000
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-[#5B46E8] hover:bg-[#4935D4] text-white flex items-center justify-center transition-colors"
                        title={`Catat bayar ${item.member.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
                      </button>
                    )}

                  {role === 'ADMIN' && item.member.memberType === 'NON_INTI' && (
                    <button
                      type="button"
                      onClick={() =>
                        onQuickRecordDues(
                          item.member.name,
                          selectedMonth === 'ALL' ? 1 : selectedMonth,
                          item.member.customNominal ?? 50_000
                        )
                      }
                      className="w-7 h-7 rounded-lg bg-white border border-[#ECEEF5] hover:border-[#5B46E8] text-[#5B46E8] flex items-center justify-center transition-colors"
                      title={`Tambah kontribusi ${item.member.name}`}
                    >
                      <UserCheck className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
