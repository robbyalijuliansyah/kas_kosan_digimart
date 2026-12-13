import type {
  DuesStatus,
  Member,
  MemberMonthSummary,
  MemberType,
  Transaction,
} from '../types/kas';

export const CORE_MEMBERS = [
  'Robby',
  'Denis',
  'Zaini',
  'Faisal',
  'Raihan',
  'Yudha',
  'Iqbal',
] as const;

const CORE_MEMBER_ALIASES: Record<string, (typeof CORE_MEMBERS)[number]> = {
  robby: 'Robby',
  denis: 'Denis',
  zaini: 'Zaini',
  faisal: 'Faisal',
  raihan: 'Raihan',
  rehan: 'Raihan',
  yudha: 'Yudha',
  iqbal: 'Iqbal',
};

export const EXPENSE_CATEGORIES = [
  'Sewa Kosan',
  'Listrik & Token',
  'WiFi',
  'Air Galon',
  'Kebersihan',
  'Perlengkapan & Perbaikan',
  'Lainnya',
] as const;

export const INCOME_CATEGORIES = [
  'Iuran Anggota',
  'Jual Barang Bekas',
  'Donasi / Tambahan',
  'Lainnya',
] as const;

/**
 * Mencocokkan nama pembayar ke daftar 7 anggota inti (case-insensitive / alias / substring nama depan).
 */
export function resolveCoreMemberName(
  rawName: string
): (typeof CORE_MEMBERS)[number] | null {
  const normalized = rawName.trim().toLowerCase();
  if (!normalized) return null;

  if (CORE_MEMBER_ALIASES[normalized]) {
    return CORE_MEMBER_ALIASES[normalized];
  }

  for (const [alias, canonical] of Object.entries(CORE_MEMBER_ALIASES)) {
    if (normalized.startsWith(alias) || normalized.includes(` ${alias}`)) {
      return canonical;
    }
  }

  return null;
}

export function classifyMemberType(rawName: string): MemberType {
  return resolveCoreMemberName(rawName) ? 'INTI' : 'NON_INTI';
}

/**
 * Aturan tarif wajib iuran:
 * - INTI Bulan 1 -> Rp 110.000
 * - INTI Bulan 2+ -> Rp 100.000
 * - NON_INTI -> customAmount (bebas/fleksibel, misal Rp 50.000)
 */
export function getRequiredDues(
  memberType: MemberType,
  monthIndex: number,
  customAmount = 0
): number {
  if (memberType === 'INTI') {
    return monthIndex === 1 ? 110_000 : 100_000;
  }
  return Math.max(0, customAmount);
}

/**
 * Evaluasi status bayar anggota pada bulan tertentu:
 * - INTI: paid >= required -> LUNAS; paid > 0 -> CICIL; 0 -> BELUM_BAYAR
 * - NON_INTI: paid > 0 -> KONTRIBUSI_LUNAS; 0 -> BELUM_BAYAR
 */
export function evaluateDuesStatus(
  memberType: MemberType,
  monthIndex: number,
  paidAmount: number,
  customAmount = 0
): DuesStatus {
  if (memberType === 'NON_INTI') {
    return paidAmount > 0 ? 'KONTRIBUSI_LUNAS' : 'BELUM_BAYAR';
  }

  const required = getRequiredDues('INTI', monthIndex, customAmount);
  if (paidAmount >= required) return 'LUNAS';
  if (paidAmount > 0) return 'CICIL';
  return 'BELUM_BAYAR';
}

export function inferExpenseCategory(description: string): string {
  const d = description.toLowerCase();
  if (d.includes('kosan') || d.includes('sewa') || d.includes('kontrak')) {
    return 'Sewa Kosan';
  }
  if (d.includes('token') || d.includes('listrik') || d.includes('pln')) {
    return 'Listrik & Token';
  }
  if (d.includes('wifi') || d.includes('internet') || d.includes('indihome')) {
    return 'WiFi';
  }
  if (d.includes('galon') || d.includes('air') || d.includes('aqua')) {
    return 'Air Galon';
  }
  if (d.includes('sabun') || d.includes('sapu') || d.includes('pel') || d.includes('bersih') || d.includes('sampah')) {
    return 'Kebersihan';
  }
  if (
    d.includes('kipas') ||
    d.includes('ember') ||
    d.includes('gayung') ||
    d.includes('mangkok') ||
    d.includes('sendok') ||
    d.includes('piring') ||
    d.includes('perbaikan')
  ) {
    return 'Perlengkapan & Perbaikan';
  }
  return 'Lainnya';
}

export function getMemberPaidInMonth(
  transactions: Transaction[],
  member: Member,
  monthIndex: number
): number {
  const canonicalMember = member.name.trim().toLowerCase();
  const aliases = (member.aliases ?? []).map((a) => a.toLowerCase());

  return transactions.reduce((sum, tx) => {
    if (tx.kind !== 'IURAN' || tx.monthIndex !== monthIndex) return sum;
    if (tx.memberId && tx.memberId === member.id) {
      return sum + tx.amount;
    }
    const txName = (tx.memberName ?? '').trim().toLowerCase();
    if (
      txName &&
      (txName === canonicalMember || aliases.includes(txName))
    ) {
      return sum + tx.amount;
    }
    return sum;
  }, 0);
}

export function buildMemberMonthSummary(
  member: Member,
  monthIndex: number,
  transactions: Transaction[]
): MemberMonthSummary {
  const paidAmount = getMemberPaidInMonth(transactions, member, monthIndex);
  const requiredAmount = getRequiredDues(
    member.memberType,
    monthIndex,
    member.memberType === 'NON_INTI'
      ? Math.max(paidAmount, member.customNominal ?? 0)
      : 0
  );
  const status = evaluateDuesStatus(
    member.memberType,
    monthIndex,
    paidAmount,
    requiredAmount
  );
  const remainingAmount =
    member.memberType === 'INTI' ? Math.max(0, requiredAmount - paidAmount) : 0;

  return {
    member,
    monthIndex,
    requiredAmount,
    paidAmount,
    remainingAmount,
    status,
  };
}

export interface MonthlyCashflowPoint {
  monthIndex: number;
  label: string;
  pemasukan: number;
  pengeluaran: number;
  iuranInti: number;
  kontribusiNonInti: number;
  pemasukanLain: number;
  saldoBulan: number;
}

export function computeMonthlySeries(
  transactions: Transaction[],
  totalMonths: number
): MonthlyCashflowPoint[] {
  const maxTxMonth = transactions.reduce(
    (max, tx) => Math.max(max, tx.monthIndex),
    0
  );
  const count = Math.max(totalMonths, maxTxMonth, 1);

  const series: MonthlyCashflowPoint[] = [];
  for (let m = 1; m <= count; m++) {
    let iuranInti = 0;
    let kontribusiNonInti = 0;
    let pemasukanLain = 0;
    let pengeluaran = 0;

    for (const tx of transactions) {
      if (tx.monthIndex !== m) continue;
      if (tx.kind === 'IURAN') {
        if (tx.memberType === 'NON_INTI') {
          kontribusiNonInti += tx.amount;
        } else {
          iuranInti += tx.amount;
        }
      } else if (tx.kind === 'PEMASUKAN_LAIN') {
        pemasukanLain += tx.amount;
      } else if (tx.kind === 'PENGELUARAN') {
        pengeluaran += tx.amount;
      }
    }

    const pemasukan = iuranInti + kontribusiNonInti + pemasukanLain;
    series.push({
      monthIndex: m,
      label: `Bln ${m}`,
      pemasukan,
      pengeluaran,
      iuranInti,
      kontribusiNonInti,
      pemasukanLain,
      saldoBulan: pemasukan - pengeluaran,
    });
  }

  return series;
}

export function computeFinancialTotals(
  transactions: Transaction[],
  members: Member[],
  selectedMonth: number | 'ALL',
  totalMonths: number
) {
  const scoped =
    selectedMonth === 'ALL'
      ? transactions
      : transactions.filter((t) => t.monthIndex === selectedMonth);

  let totalIncome = 0;
  let totalExpense = 0;
  let totalCoreCollected = 0;
  let totalNonCoreCollected = 0;
  let totalOtherIncome = 0;

  for (const tx of scoped) {
    if (tx.kind === 'PENGELUARAN') {
      totalExpense += tx.amount;
    } else if (tx.kind === 'PEMASUKAN_LAIN') {
      totalIncome += tx.amount;
      totalOtherIncome += tx.amount;
    } else {
      totalIncome += tx.amount;
      if (tx.memberType === 'NON_INTI') {
        totalNonCoreCollected += tx.amount;
      } else {
        totalCoreCollected += tx.amount;
      }
    }
  }

  // Hitung target & sisa tagihan anggota inti untuk bulan terpilih (atau total bulan aktif jika ALL)
  const coreMembers = members.filter((m) => m.memberType === 'INTI' && m.isActive);
  let targetCoreDues = 0;
  let unpaidCoreAmount = 0;
  let lunasCount = 0;
  let totalSlots = 0;

  const activeMonths =
    selectedMonth === 'ALL'
      ? Array.from({ length: totalMonths }, (_, i) => i + 1).filter((m) =>
          transactions.some((tx) => tx.monthIndex === m)
        )
      : [selectedMonth];

  const monthsToCheck = activeMonths.length > 0 ? activeMonths : [1];

  for (const m of monthsToCheck) {
    for (const member of coreMembers) {
      totalSlots += 1;
      const summary = buildMemberMonthSummary(member, m, transactions);
      targetCoreDues += summary.requiredAmount;
      unpaidCoreAmount += summary.remainingAmount;
      if (summary.status === 'LUNAS') lunasCount += 1;
    }
  }

  const completionPct =
    targetCoreDues > 0
      ? Math.min(100, Math.round((totalCoreCollected / targetCoreDues) * 100))
      : 0;

  // Hitung total saldo kas keseluruhan (selalu all-time agar akurat)
  const allTimeIncome = transactions
    .filter((t) => t.kind !== 'PENGELUARAN')
    .reduce((acc, t) => acc + t.amount, 0);
  const allTimeExpense = transactions
    .filter((t) => t.kind === 'PENGELUARAN')
    .reduce((acc, t) => acc + t.amount, 0);

  return {
    netBalanceAllTime: allTimeIncome - allTimeExpense,
    allTimeIncome,
    allTimeExpense,
    totalIncome,
    totalExpense,
    netPeriod: totalIncome - totalExpense,
    totalCoreCollected,
    totalNonCoreCollected,
    totalOtherIncome,
    targetCoreDues,
    unpaidCoreAmount,
    completionPct,
    lunasCount,
    totalSlots,
  };
}

export interface ExpenseSlice {
  category: string;
  amount: number;
  percentage: number;
}

export function computeExpenseDistribution(
  transactions: Transaction[],
  selectedMonth: number | 'ALL'
): ExpenseSlice[] {
  const expenses = transactions.filter(
    (tx) =>
      tx.kind === 'PENGELUARAN' &&
      (selectedMonth === 'ALL' || tx.monthIndex === selectedMonth)
  );

  const map = new Map<string, number>();
  let grandTotal = 0;
  for (const tx of expenses) {
    const cat = tx.category || 'Lainnya';
    map.set(cat, (map.get(cat) ?? 0) + tx.amount);
    grandTotal += tx.amount;
  }

  if (grandTotal === 0) return [];

  return Array.from(map.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: Math.round((amount / grandTotal) * 1000) / 10,
    }))
    .sort((a, b) => b.amount - a.amount);
}
