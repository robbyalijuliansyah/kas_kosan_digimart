import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { AuthGateModal } from './components/auth/AuthGateModal';
import { ChangePinModal } from './components/auth/ChangePinModal';
import { CashflowAreaChart } from './components/dashboard/CashflowAreaChart';
import { DuesMatrixCard } from './components/dashboard/DuesMatrixCard';
import { ExpenseDonutCard } from './components/dashboard/ExpenseDonutCard';
import { FacilitiesCard } from './components/dashboard/FacilitiesCard';
import { HeroBalanceCard } from './components/dashboard/HeroBalanceCard';
import { MonthlyBarCard } from './components/dashboard/MonthlyBarCard';
import { QuickSummaryCard } from './components/dashboard/QuickSummaryCard';
import { TopNavbar } from './components/layout/TopNavbar';
import { ExcelSyncModal } from './components/modals/ExcelSyncModal';
import { ToastContainer } from './components/modals/Toast';
import {
  TransactionModal,
  type DuesPreset,
} from './components/transactions/TransactionModal';
import { TransactionSection } from './components/transactions/TransactionSection';
import { KasProvider, useKas } from './context/KasContext';
import type { Transaction } from './types/kas';

const DashboardContent: React.FC = () => {
  const { role, dataset } = useKas();
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [presetDues, setPresetDues] = useState<DuesPreset | null>(null);

  const handleOpenNewTransaction = () => {
    setEditingTx(null);
    setPresetDues(null);
    setIsTxModalOpen(true);
  };

  const handleEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setPresetDues(null);
    setIsTxModalOpen(true);
  };

  const handleQuickRecordDues = (
    memberName: string,
    monthIndex: number,
    suggestedAmount: number
  ) => {
    setEditingTx(null);
    setPresetDues({ memberName, monthIndex, suggestedAmount });
    setIsTxModalOpen(true);
  };

  const handleCloseTxModal = () => {
    setIsTxModalOpen(false);
    setEditingTx(null);
    setPresetDues(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6FA] text-[#181926]">
      <TopNavbar onOpenNewTransaction={handleOpenNewTransaction} />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
        {/* Baris 1: Hero Saldo, Tren Arus Kas, & Ringkasan Iuran */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 xl:gap-5 items-stretch">
          <div className="xl:col-span-4">
            <HeroBalanceCard />
          </div>
          <div className="xl:col-span-4">
            <CashflowAreaChart />
          </div>
          <div className="md:col-span-2 xl:col-span-4">
            <QuickSummaryCard
              onOpenNewTransaction={handleOpenNewTransaction}
            />
          </div>
        </div>

        {/* Baris 2: Matriks Iuran (Kiri) + Distribusi Pengeluaran, Bar Bulanan, Fasilitas (Kanan) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 xl:gap-5 items-start">
          <div className="xl:col-span-7">
            <DuesMatrixCard onQuickRecordDues={handleQuickRecordDues} />
          </div>
          <div className="xl:col-span-5 flex flex-col gap-4 xl:gap-5">
            <ExpenseDonutCard />
            <MonthlyBarCard />
            <FacilitiesCard />
          </div>
        </div>

        {/* Baris 3: Jurnal Transaksi Lengkap */}
        <div>
          <TransactionSection
            onOpenNewTransaction={handleOpenNewTransaction}
            onEditTransaction={handleEditTransaction}
          />
        </div>
      </main>

      <footer className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-8 pt-2">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#9CA0B5] border-t border-[#ECEEF5] pt-4">
          <p>
            KasKosan • {dataset.settings.kosName} • Data tersimpan lokal &
            kompatibel Kosan.xlsx
          </p>
          <p>
            Akses aktif:{' '}
            <span className="font-semibold text-[#6E7187]">
              {role === 'ADMIN'
                ? 'Bendahara (CRUD Penuh)'
                : 'Penghuni / Mode Pantau'}
            </span>
          </p>
        </div>
      </footer>

      {/* Mobile Floating Action Button (Khusus Bendahara) */}
      {role === 'ADMIN' && (
        <button
          type="button"
          onClick={handleOpenNewTransaction}
          className="sm:hidden fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-[#5B46E8] hover:bg-[#4935D4] text-white shadow-xl shadow-[#5B46E8]/35 flex items-center justify-center transition-transform active:scale-95"
          aria-label="Catat transaksi baru"
          title="Catat Transaksi"
        >
          <Plus className="w-6 h-6" strokeWidth={2.4} />
        </button>
      )}

      {/* Global Modals & Toast */}
      <AuthGateModal />
      <ChangePinModal />
      <ExcelSyncModal />
      <TransactionModal
        isOpen={isTxModalOpen}
        onClose={handleCloseTxModal}
        editingTransaction={editingTx}
        presetDues={presetDues}
      />
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <KasProvider>
      <DashboardContent />
    </KasProvider>
  );
}

export default App;
