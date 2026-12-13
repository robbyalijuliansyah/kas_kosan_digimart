import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { SEED_DATA } from '../data/seedData';
import {
  getInitialSessionRole,
  getSessionAdminPinHash,
  hasSeenAuthGate,
  markAuthGateSeen,
  saveSessionRole,
  verifyAdminPin,
} from '../lib/auth';
import { classifyMemberType, resolveCoreMemberName } from '../lib/kasRules';
import type {
  FacilityItem,
  KosDataset,
  Member,
  PaymentMethod,
  ToastMessage,
  Transaction,
  TransactionKind,
  UserRole,
} from '../types/kas';

const DATASET_STORAGE_KEY = 'kaskosan_dataset_v1';
const CLOUD_POLL_INTERVAL_MS = 15_000;

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline';

interface MutationResult {
  ok: boolean;
  error?: string;
}

export interface NewTransactionInput {
  kind: TransactionKind;
  monthIndex: number;
  date: string;
  title: string;
  category: string;
  amount: number;
  memberName?: string;
  paymentMethod: PaymentMethod;
  note?: string;
}

interface KasContextValue {
  dataset: KosDataset;
  role: UserRole;
  syncStatus: SyncStatus;
  refreshFromCloud: (silent?: boolean) => Promise<void>;
  selectedMonth: number | 'ALL';
  setSelectedMonth: (month: number | 'ALL') => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  isChangePinModalOpen: boolean;
  setIsChangePinModalOpen: (open: boolean) => void;
  isExcelModalOpen: boolean;
  setIsExcelModalOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  enterViewerMode: () => void;
  loginAsAdmin: (pin: string) => Promise<MutationResult>;
  logoutToViewer: () => void;
  addTransaction: (input: NewTransactionInput) => MutationResult;
  updateTransaction: (
    id: string,
    patch: Partial<NewTransactionInput>
  ) => MutationResult;
  deleteTransaction: (id: string) => MutationResult;
  recordDues: (params: {
    memberName: string;
    monthIndex: number;
    amount: number;
    paymentMethod: PaymentMethod;
    date: string;
    note?: string;
  }) => MutationResult;
  addFacility: (name: string, quantity?: number) => MutationResult;
  deleteFacility: (id: string) => MutationResult;
  importExcelData: (imported: KosDataset) => MutationResult;
  importJsonBackup: (jsonText: string) => MutationResult;
  resetData: () => MutationResult;
}

const KasContext = createContext<KasContextValue | null>(null);

function cloneSeed(): KosDataset {
  return JSON.parse(JSON.stringify(SEED_DATA)) as KosDataset;
}

function loadDataset(): KosDataset {
  try {
    const raw = localStorage.getItem(DATASET_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KosDataset;
      if (
        parsed &&
        Array.isArray(parsed.members) &&
        Array.isArray(parsed.transactions)
      ) {
        return parsed;
      }
    }
  } catch {
    // fallback ke seedData jika corrupt
  }
  return cloneSeed();
}

export const KasProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [dataset, setDataset] = useState<KosDataset>(() => loadDataset());
  const [role, setRole] = useState<UserRole>(() => getInitialSessionRole());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [selectedMonth, setSelectedMonth] = useState<number | 'ALL'>('ALL');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(
    () => !hasSeenAuthGate()
  );
  const [isChangePinModalOpen, setIsChangePinModalOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isWritingCloudRef = useRef(false);
  const lastVersionRef = useRef<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(DATASET_STORAGE_KEY, JSON.stringify(dataset));
    } catch {
      // abaikan jika kuota penuh
    }
  }, [dataset]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const refreshFromCloud = useCallback(
    async (silent = false) => {
      if (isWritingCloudRef.current) return;
      try {
        if (!silent) setSyncStatus('syncing');
        const res = await fetch('/api/kas', { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as {
          dataset?: KosDataset;
          version?: number;
        };
        if (
          data?.dataset &&
          Array.isArray(data.dataset.members) &&
          Array.isArray(data.dataset.transactions)
        ) {
          if (!isWritingCloudRef.current) {
            setDataset(data.dataset);
            if (typeof data.version === 'number') {
              lastVersionRef.current = data.version;
            }
          }
          setSyncStatus('synced');
          if (!silent) {
            showToast('Data kas terbaru dimuat dari cloud.', 'success');
          }
        }
      } catch {
        setSyncStatus('offline');
        if (!silent) {
          showToast(
            'Gagal menyegarkan data dari cloud. Menampilkan cache lokal.',
            'error'
          );
        }
      }
    },
    [showToast]
  );

  // Sinkronisasi otomatis saat buka halaman, fokus kembali, & interval berkala
  useEffect(() => {
    void refreshFromCloud(true);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshFromCloud(true);
      }
    }, CLOUD_POLL_INTERVAL_MS);

    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        void refreshFromCloud(true);
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [refreshFromCloud]);

  const pushDatasetToCloud = useCallback(
    async (nextDataset: KosDataset) => {
      const pinHash = getSessionAdminPinHash();
      if (!pinHash) return;

      isWritingCloudRef.current = true;
      setSyncStatus('syncing');

      try {
        const res = await fetch('/api/kas', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-pin-hash': pinHash,
          },
          body: JSON.stringify({ dataset: nextDataset }),
        });

        if (res.status === 401) {
          setRole('VIEWER');
          saveSessionRole('VIEWER');
          setSyncStatus('offline');
          showToast(
            'Sesi PIN Bendahara kedaluwarsa atau berubah. Silakan login ulang.',
            'error'
          );
          return;
        }

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const saved = (await res.json()) as {
          dataset?: KosDataset;
          version?: number;
        };
        if (typeof saved.version === 'number') {
          lastVersionRef.current = saved.version;
        }
        if (saved.dataset) {
          setDataset(saved.dataset);
        }
        setSyncStatus('synced');
      } catch {
        setSyncStatus('offline');
        showToast(
          'Perubahan tersimpan lokal, namun gagal sinkron ke server cloud.',
          'error'
        );
      } finally {
        isWritingCloudRef.current = false;
      }
    },
    [showToast]
  );

  const commitDatasetChange = useCallback(
    (updater: (prev: KosDataset) => KosDataset) => {
      setDataset((prev) => {
        const next = updater(prev);
        void pushDatasetToCloud(next);
        return next;
      });
    },
    [pushDatasetToCloud]
  );

  const ensureAdminGuard = useCallback((): MutationResult | null => {
    if (role !== 'ADMIN') {
      const error =
        'Akses terkunci: Masuk sebagai Bendahara (ADMIN) untuk mengubah data.';
      showToast(error, 'error');
      return { ok: false, error };
    }
    return null;
  }, [role, showToast]);

  const enterViewerMode = useCallback(() => {
    setRole('VIEWER');
    saveSessionRole('VIEWER');
    markAuthGateSeen();
    setIsAuthModalOpen(false);
    showToast('Masuk dalam Mode Pantau (Read-Only).', 'info');
  }, [showToast]);

  const loginAsAdmin = useCallback(
    async (pin: string): Promise<MutationResult> => {
      const valid = await verifyAdminPin(pin);
      if (!valid) {
        return { ok: false, error: 'PIN Bendahara salah. Silakan coba lagi.' };
      }
      setRole('ADMIN');
      saveSessionRole('ADMIN');
      markAuthGateSeen();
      setIsAuthModalOpen(false);
      showToast('Berhasil masuk sebagai Bendahara (Akses Penuh).', 'success');
      return { ok: true };
    },
    [showToast]
  );

  const logoutToViewer = useCallback(() => {
    setRole('VIEWER');
    saveSessionRole('VIEWER');
    showToast('Beralih ke Mode Pantau (Read-Only).', 'info');
  }, [showToast]);

  const resolveOrAddMember = (
    members: Member[],
    rawName: string,
    nominalForNonInti?: number
  ): { updatedMembers: Member[]; member: Member } => {
    const trimmed = rawName.trim();
    const canonical = resolveCoreMemberName(trimmed);
    const finalName = canonical ?? trimmed;
    const lower = finalName.toLowerCase();

    const existing = members.find(
      (m) =>
        m.name.toLowerCase() === lower ||
        (m.aliases ?? []).some((a) => a.toLowerCase() === trimmed.toLowerCase())
    );

    if (existing) {
      return { updatedMembers: members, member: existing };
    }

    const memberType = classifyMemberType(finalName);
    const created: Member = {
      id: `mem-${finalName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`,
      name: finalName,
      aliases: [trimmed.toLowerCase()],
      memberType,
      isActive: true,
      customNominal:
        memberType === 'NON_INTI' ? nominalForNonInti : undefined,
    };

    return {
      updatedMembers: [...members, created],
      member: created,
    };
  };

  const addTransaction = useCallback(
    (input: NewTransactionInput): MutationResult => {
      const blocked = ensureAdminGuard();
      if (blocked) return blocked;

      if (!input.title.trim() || input.amount <= 0) {
        return {
          ok: false,
          error: 'Judul dan nominal lebih dari Rp 0 wajib diisi.',
        };
      }

      commitDatasetChange((prev) => {
        let updatedMembers = prev.members;
        let memberId: string | undefined;
        let memberName: string | undefined;
        let memberType: 'INTI' | 'NON_INTI' | undefined;

        if (input.kind === 'IURAN' && input.memberName?.trim()) {
          const res = resolveOrAddMember(
            prev.members,
            input.memberName,
            input.amount
          );
          updatedMembers = res.updatedMembers;
          memberId = res.member.id;
          memberName = res.member.name;
          memberType = res.member.memberType;
        }

        const newTx: Transaction = {
          id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: input.kind,
          monthIndex: Math.max(1, input.monthIndex),
          date: input.date,
          title: input.title.trim(),
          category: input.category,
          amount: Math.round(input.amount),
          memberId,
          memberName,
          memberType,
          paymentMethod: input.paymentMethod,
          note: input.note?.trim() || undefined,
        };

        return {
          ...prev,
          settings: {
            ...prev.settings,
            totalMonths: Math.max(prev.settings.totalMonths, newTx.monthIndex),
          },
          members: updatedMembers,
          transactions: [newTx, ...prev.transactions],
        };
      });

      showToast('Transaksi ditambahkan & disinkronkan ke cloud.', 'success');
      return { ok: true };
    },
    [commitDatasetChange, ensureAdminGuard, showToast]
  );

  const updateTransaction = useCallback(
    (id: string, patch: Partial<NewTransactionInput>): MutationResult => {
      const blocked = ensureAdminGuard();
      if (blocked) return blocked;

      commitDatasetChange((prev) => {
        let updatedMembers = prev.members;
        const nextTransactions = prev.transactions.map((tx) => {
          if (tx.id !== id) return tx;
          const nextKind = patch.kind ?? tx.kind;
          const nextAmount =
            patch.amount !== undefined ? Math.round(patch.amount) : tx.amount;

          let memberId = tx.memberId;
          let memberName = tx.memberName;
          let memberType = tx.memberType;

          if (nextKind === 'IURAN' && patch.memberName?.trim()) {
            const res = resolveOrAddMember(
              updatedMembers,
              patch.memberName,
              nextAmount
            );
            updatedMembers = res.updatedMembers;
            memberId = res.member.id;
            memberName = res.member.name;
            memberType = res.member.memberType;
          } else if (nextKind !== 'IURAN') {
            memberId = undefined;
            memberName = undefined;
            memberType = undefined;
          }

          return {
            ...tx,
            kind: nextKind,
            monthIndex: patch.monthIndex ?? tx.monthIndex,
            date: patch.date ?? tx.date,
            title: patch.title !== undefined ? patch.title.trim() : tx.title,
            category: patch.category ?? tx.category,
            amount: nextAmount,
            memberId,
            memberName,
            memberType,
            paymentMethod: patch.paymentMethod ?? tx.paymentMethod,
            note: patch.note !== undefined ? patch.note.trim() || undefined : tx.note,
          };
        });

        const maxMonth = nextTransactions.reduce(
          (max, t) => Math.max(max, t.monthIndex),
          prev.settings.totalMonths
        );

        return {
          ...prev,
          settings: { ...prev.settings, totalMonths: maxMonth },
          members: updatedMembers,
          transactions: nextTransactions,
        };
      });

      showToast('Transaksi diperbarui & disinkronkan ke cloud.', 'success');
      return { ok: true };
    },
    [commitDatasetChange, ensureAdminGuard, showToast]
  );

  const deleteTransaction = useCallback(
    (id: string): MutationResult => {
      const blocked = ensureAdminGuard();
      if (blocked) return blocked;

      commitDatasetChange((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((tx) => tx.id !== id),
      }));

      showToast('Transaksi dihapus & disinkronkan ke cloud.', 'info');
      return { ok: true };
    },
    [commitDatasetChange, ensureAdminGuard, showToast]
  );

  const recordDues = useCallback(
    (params: {
      memberName: string;
      monthIndex: number;
      amount: number;
      paymentMethod: PaymentMethod;
      date: string;
      note?: string;
    }): MutationResult => {
      const blocked = ensureAdminGuard();
      if (blocked) return blocked;

      const trimmedName = params.memberName.trim();
      if (!trimmedName || params.amount <= 0) {
        return {
          ok: false,
          error: 'Nama anggota dan nominal valid wajib diisi.',
        };
      }

      const memberType = classifyMemberType(trimmedName);
      const canonical = resolveCoreMemberName(trimmedName) ?? trimmedName;
      const title =
        memberType === 'INTI'
          ? `Iuran Bulan ${params.monthIndex} - ${canonical}`
          : `Kontribusi Non-Inti - ${canonical}`;

      return addTransaction({
        kind: 'IURAN',
        monthIndex: params.monthIndex,
        date: params.date,
        title,
        category: 'Iuran Anggota',
        amount: params.amount,
        memberName: canonical,
        paymentMethod: params.paymentMethod,
        note: params.note,
      });
    },
    [addTransaction, ensureAdminGuard]
  );

  const addFacility = useCallback(
    (name: string, quantity?: number): MutationResult => {
      const blocked = ensureAdminGuard();
      if (blocked) return blocked;

      const trimmed = name.trim();
      if (!trimmed) {
        return { ok: false, error: 'Nama fasilitas wajib diisi.' };
      }

      const item: FacilityItem = {
        id: `fac-${Date.now()}`,
        name: trimmed,
        quantity: quantity && quantity > 0 ? quantity : undefined,
      };

      commitDatasetChange((prev) => ({
        ...prev,
        facilities: [...prev.facilities, item],
      }));
      showToast('Fasilitas kosan ditambahkan.', 'success');
      return { ok: true };
    },
    [commitDatasetChange, ensureAdminGuard, showToast]
  );

  const deleteFacility = useCallback(
    (id: string): MutationResult => {
      const blocked = ensureAdminGuard();
      if (blocked) return blocked;

      commitDatasetChange((prev) => ({
        ...prev,
        facilities: prev.facilities.filter((f) => f.id !== id),
      }));
      showToast('Item fasilitas dihapus.', 'info');
      return { ok: true };
    },
    [commitDatasetChange, ensureAdminGuard, showToast]
  );

  const importExcelData = useCallback(
    (imported: KosDataset): MutationResult => {
      const blocked = ensureAdminGuard();
      if (blocked) return blocked;

      commitDatasetChange((prev) => ({
        ...imported,
        facilities:
          imported.facilities.length > 0
            ? imported.facilities
            : prev.facilities,
        notes: imported.notes.length > 0 ? imported.notes : prev.notes,
        lastSyncedAt: new Date().toISOString(),
      }));
      showToast(
        `Berhasil sinkron ${imported.transactions.length} transaksi ke cloud.`,
        'success'
      );
      return { ok: true };
    },
    [commitDatasetChange, ensureAdminGuard, showToast]
  );

  const importJsonBackup = useCallback(
    (jsonText: string): MutationResult => {
      const blocked = ensureAdminGuard();
      if (blocked) return blocked;

      try {
        const parsed = JSON.parse(jsonText) as KosDataset;
        if (
          !parsed ||
          !Array.isArray(parsed.members) ||
          !Array.isArray(parsed.transactions)
        ) {
          return {
            ok: false,
            error: 'Format JSON backup tidak valid.',
          };
        }
        commitDatasetChange(() => ({
          ...parsed,
          lastSyncedAt: new Date().toISOString(),
        }));
        showToast('Backup JSON berhasil dipulihkan ke cloud.', 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Gagal membaca file JSON backup.' };
      }
    },
    [commitDatasetChange, ensureAdminGuard, showToast]
  );

  const resetData = useCallback((): MutationResult => {
    const blocked = ensureAdminGuard();
    if (blocked) return blocked;

    commitDatasetChange(() => cloneSeed());
    setSelectedMonth('ALL');
    showToast('Data dikembalikan ke seed awal Kosan.xlsx.', 'info');
    return { ok: true };
  }, [commitDatasetChange, ensureAdminGuard, showToast]);

  const value = useMemo<KasContextValue>(
    () => ({
      dataset,
      role,
      syncStatus,
      refreshFromCloud,
      selectedMonth,
      setSelectedMonth,
      isAuthModalOpen,
      setIsAuthModalOpen,
      isChangePinModalOpen,
      setIsChangePinModalOpen,
      isExcelModalOpen,
      setIsExcelModalOpen,
      toasts,
      showToast,
      dismissToast,
      enterViewerMode,
      loginAsAdmin,
      logoutToViewer,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      recordDues,
      addFacility,
      deleteFacility,
      importExcelData,
      importJsonBackup,
      resetData,
    }),
    [
      dataset,
      role,
      syncStatus,
      refreshFromCloud,
      selectedMonth,
      isAuthModalOpen,
      isChangePinModalOpen,
      isExcelModalOpen,
      toasts,
      showToast,
      dismissToast,
      enterViewerMode,
      loginAsAdmin,
      logoutToViewer,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      recordDues,
      addFacility,
      deleteFacility,
      importExcelData,
      importJsonBackup,
      resetData,
    ]
  );

  return <KasContext.Provider value={value}>{children}</KasContext.Provider>;
};

export function useKas(): KasContextValue {
  const ctx = useContext(KasContext);
  if (!ctx) {
    throw new Error('useKas must be used within KasProvider');
  }
  return ctx;
}
