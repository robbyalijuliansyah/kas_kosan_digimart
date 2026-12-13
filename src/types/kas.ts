export type UserRole = 'VIEWER' | 'ADMIN';

export type MemberType = 'INTI' | 'NON_INTI';

export type DuesStatus =
  | 'LUNAS'
  | 'CICIL'
  | 'BELUM_BAYAR'
  | 'KONTRIBUSI_LUNAS';

export type TransactionKind = 'IURAN' | 'PEMASUKAN_LAIN' | 'PENGELUARAN';

export type ExpenseCategory =
  | 'Sewa Kosan'
  | 'Listrik & Token'
  | 'WiFi'
  | 'Air Galon'
  | 'Kebersihan'
  | 'Perlengkapan & Perbaikan'
  | 'Lainnya';

export type PaymentMethod = 'Tunai' | 'Transfer' | 'QRIS';

export interface Member {
  id: string;
  name: string;
  aliases?: string[];
  memberType: MemberType;
  isActive: boolean;
  customNominal?: number;
}

export interface Transaction {
  id: string;
  kind: TransactionKind;
  monthIndex: number; // 1..7+
  date: string; // ISO YYYY-MM-DD
  title: string;
  category: string;
  amount: number;
  memberId?: string;
  memberName?: string;
  memberType?: MemberType;
  paymentMethod: PaymentMethod;
  note?: string;
}

export interface FacilityItem {
  id: string;
  name: string;
  quantity?: number;
  note?: string;
}

export interface KosSettings {
  kosName: string;
  totalMonths: number;
  dueDayNote: string;
}

export interface KosDataset {
  settings: KosSettings;
  members: Member[];
  transactions: Transaction[];
  facilities: FacilityItem[];
  notes: string[];
  lastSyncedAt?: string;
}

export interface MemberMonthSummary {
  member: Member;
  monthIndex: number;
  requiredAmount: number;
  paidAmount: number;
  remainingAmount: number;
  status: DuesStatus;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
