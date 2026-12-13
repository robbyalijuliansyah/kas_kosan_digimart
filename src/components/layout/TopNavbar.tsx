import React from 'react';
import {
  Cloud,
  CloudOff,
  Eye,
  FileSpreadsheet,
  KeyRound,
  LockOpen,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Wallet,
} from 'lucide-react';
import { useKas } from '../../context/KasContext';

interface TopNavbarProps {
  onOpenNewTransaction: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  onOpenNewTransaction,
}) => {
  const {
    dataset,
    role,
    syncStatus,
    refreshFromCloud,
    selectedMonth,
    setSelectedMonth,
    setIsAuthModalOpen,
    setIsChangePinModalOpen,
    setIsExcelModalOpen,
    logoutToViewer,
  } = useKas();

  const months = Array.from(
    { length: dataset.settings.totalMonths },
    (_, idx) => idx + 1
  );

  return (
    <header className="sticky top-0 z-40 bg-[#F5F6FA]/90 backdrop-blur-md border-b border-[#ECEEF5]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Role Indicator */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#4E38D6] to-[#7C65F0] flex items-center justify-center text-white shadow-sm shrink-0">
              <Wallet className="w-5 h-5" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold text-[#181926] tracking-tight truncate">
                  KasKosan
                </h1>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    role === 'ADMIN'
                      ? 'bg-[#5B46E8] text-white'
                      : 'bg-[#ECE9FE] text-[#5B46E8]'
                  }`}
                >
                  {role === 'ADMIN' ? (
                    <>
                      <LockOpen className="w-3 h-3" strokeWidth={2} />
                      <span>Mode Bendahara</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3" strokeWidth={2} />
                      <span>Mode Pantau</span>
                    </>
                  )}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-[#6E7187] truncate">
                {dataset.settings.kosName} • {dataset.settings.dueDayNote}
              </p>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void refreshFromCloud(false)}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white border border-[#ECEEF5] hover:border-[#5B46E8]/40 text-xs font-semibold text-[#6E7187] hover:text-[#181926] transition-colors"
              title="Segarkan data dari cloud"
            >
              {syncStatus === 'syncing' ? (
                <RefreshCw
                  className="w-3.5 h-3.5 text-[#5B46E8] animate-spin"
                  strokeWidth={2}
                />
              ) : syncStatus === 'offline' ? (
                <CloudOff className="w-3.5 h-3.5 text-[#C94A32]" strokeWidth={2} />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-[#5B46E8]" strokeWidth={2} />
              )}
              <span className="hidden lg:inline">
                {syncStatus === 'syncing'
                  ? 'Sinkron...'
                  : syncStatus === 'offline'
                    ? 'Offline'
                    : 'Cloud Sync'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsExcelModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#ECEEF5] hover:border-[#5B46E8]/40 text-xs font-semibold text-[#181926] transition-colors"
              title="Import / Export Excel"
            >
              <FileSpreadsheet
                className="w-4 h-4 text-[#5B46E8]"
                strokeWidth={2}
              />
              <span className="hidden sm:inline">Excel & Backup</span>
            </button>

            {role === 'ADMIN' ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsChangePinModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#ECEEF5] hover:border-[#5B46E8]/40 text-xs font-semibold text-[#6E7187] hover:text-[#181926] transition-colors"
                  title="Ubah PIN Bendahara"
                >
                  <KeyRound className="w-4 h-4" strokeWidth={2} />
                  <span className="hidden md:inline">Ubah PIN</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenNewTransaction}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B46E8] hover:bg-[#4935D4] text-white text-xs font-semibold transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  <span>Catat Transaksi</span>
                </button>

                <button
                  type="button"
                  onClick={logoutToViewer}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FDECE6] hover:bg-[#F6A68D]/40 text-xs font-semibold text-[#C94A32] transition-colors"
                  title="Keluar ke Mode Pantau"
                >
                  <LogOut className="w-4 h-4" strokeWidth={2} />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B46E8] hover:bg-[#4935D4] text-white text-xs font-semibold transition-colors shadow-sm"
              >
                <Shield className="w-4 h-4" strokeWidth={2} />
                <span>Login Bendahara</span>
              </button>
            )}
          </div>
        </div>

        {/* Global Month Filter Bar (Scrollable on Mobile) */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedMonth('ALL')}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              selectedMonth === 'ALL'
                ? 'bg-[#1A1B25] text-white'
                : 'bg-white border border-[#ECEEF5] text-[#6E7187] hover:text-[#181926]'
            }`}
          >
            Semua Bulan
          </button>
          {months.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedMonth(m)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors tabular-nums ${
                selectedMonth === m
                  ? 'bg-[#5B46E8] text-white'
                  : 'bg-white border border-[#ECEEF5] text-[#6E7187] hover:text-[#181926]'
              }`}
            >
              Bulan {m}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
};
