import * as XLSX from 'xlsx';
import type {
  FacilityItem,
  KosDataset,
  Member,
  PaymentMethod,
  Transaction,
  TransactionKind,
} from '../types/kas';
import {
  buildMemberMonthSummary,
  classifyMemberType,
  computeFinancialTotals,
  computeMonthlySeries,
  CORE_MEMBERS,
  inferExpenseCategory,
  resolveCoreMemberName,
} from './kasRules';

function parseCellNumber(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.round(val);
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^\d-]/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function makeDefaultMonthDate(monthIndex: number): string {
  const base = new Date(2026, 5 + (monthIndex - 1), 22); // Mulai Juni 2026 tgl 22
  const yyyy = base.getFullYear();
  const mm = String(base.getMonth() + 1).padStart(2, '0');
  const dd = String(base.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getCellValue(ws: XLSX.WorkSheet, r: number, c: number): unknown {
  const addr = XLSX.utils.encode_cell({ r, c });
  return ws[addr]?.v;
}

/**
 * Mengurai file Excel `Kosan.xlsx` (format asli Sheet1 atau format export KasKosan 3-sheet).
 */
export async function parseKosanExcelFile(file: File): Promise<KosDataset> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true });

  // Cek apakah file merupakan format export KasKosan (memiliki sheet Jurnal)
  const jurnalSheetName = wb.SheetNames.find((name) =>
    name.toLowerCase().includes('jurnal')
  );
  if (jurnalSheetName) {
    return parseExportedWorkbook(wb, jurnalSheetName);
  }

  // Default: parse format asli Kosan.xlsx (Sheet1)
  const firstSheetName = wb.SheetNames[0];
  const ws = wb.Sheets[firstSheetName];
  if (!ws || !ws['!ref']) {
    throw new Error('File Excel kosong atau tidak terbaca.');
  }

  const range = XLSX.utils.decode_range(ws['!ref']);
  const titleRaw = String(getCellValue(ws, 0, 0) ?? '').trim();
  const kosName = titleRaw || 'Catatan Keuangan Kosan Digimart';

  // Inisialisasi 7 anggota inti baku
  const memberMap = new Map<string, Member>();
  for (const coreName of CORE_MEMBERS) {
    memberMap.set(coreName, {
      id: `mem-${coreName.toLowerCase()}`,
      name: coreName,
      aliases:
        coreName === 'Raihan' ? ['raihan', 'rehan'] : [coreName.toLowerCase()],
      memberType: 'INTI',
      isActive: true,
    });
  }

  const transactions: Transaction[] = [];
  let maxMonth = 7;

  // 1. Cari baris header "Anggota" & kolom "Bulan ke X"
  let headerRow = 1;
  for (let r = 0; r <= Math.min(range.e.r, 10); r++) {
    const val = String(getCellValue(ws, r, 0) ?? '').trim().toLowerCase();
    if (val === 'anggota' || val === 'nama') {
      headerRow = r;
      break;
    }
  }

  const monthColumns: Array<{ col: number; monthIndex: number }> = [];
  for (let c = 1; c <= range.e.c; c++) {
    const h = String(getCellValue(ws, headerRow, c) ?? '').trim();
    const match = h.match(/bulan\s*(?:ke)?\s*(\d+)/i);
    if (match) {
      const mIdx = Number(match[1]);
      monthColumns.push({ col: c, monthIndex: mIdx });
      if (mIdx > maxMonth) maxMonth = mIdx;
    }
  }

  // 2. Baca baris anggota sampai ketemu TOTAL atau bagian Pengeluaran
  let expenseHeaderRow = -1;
  let facilityHeaderRow = -1;

  for (let r = headerRow + 1; r <= range.e.r; r++) {
    const firstCell = String(getCellValue(ws, r, 0) ?? '').trim();
    const lower = firstCell.toLowerCase();

    if (lower.includes('catatan pengeluaran')) {
      expenseHeaderRow = r + 1;
      continue;
    }
    if (lower.includes('fasilitas kosan')) {
      facilityHeaderRow = r + 1;
      continue;
    }
    if (
      expenseHeaderRow === -1 &&
      facilityHeaderRow === -1 &&
      firstCell &&
      lower !== 'total'
    ) {
      const canonical = resolveCoreMemberName(firstCell);
      const memberName = canonical ?? firstCell;
      const memberType = classifyMemberType(firstCell);
      let member = memberMap.get(memberName);
      if (!member) {
        member = {
          id: `mem-${memberName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
          name: memberName,
          aliases: [firstCell.toLowerCase()],
          memberType,
          isActive: true,
        };
        memberMap.set(memberName, member);
      }

      for (const { col, monthIndex } of monthColumns) {
        const amount = parseCellNumber(getCellValue(ws, r, col));
        if (amount > 0) {
          if (member.memberType === 'NON_INTI' && !member.customNominal) {
            member.customNominal = amount;
          }
          transactions.push({
            id: `tx-xlsx-iuran-b${monthIndex}-${member.id}`,
            kind: 'IURAN',
            monthIndex,
            date: makeDefaultMonthDate(monthIndex),
            title: `Iuran Bulan ${monthIndex} - ${member.name}`,
            category: 'Iuran Anggota',
            amount,
            memberId: member.id,
            memberName: member.name,
            memberType: member.memberType,
            paymentMethod: 'Transfer',
            note:
              canonical && firstCell.toLowerCase() !== canonical.toLowerCase()
                ? `Tercatat di Excel sebagai ${firstCell}`
                : undefined,
          });
        }
      }
    }
  }

  // 3. Baca kolom pemasukan tambahan / non-inti (Kolom J & K di baris atas sebelum pengeluaran)
  const scanExtraEnd = expenseHeaderRow > 0 ? expenseHeaderRow - 1 : 12;
  for (let r = headerRow; r < scanExtraEnd; r++) {
    const nominalVal = parseCellNumber(getCellValue(ws, r, 9)); // Kolom J
    const labelVal = String(getCellValue(ws, r, 10) ?? '').trim(); // Kolom K
    if (nominalVal > 0 && labelVal) {
      const lowerLabel = labelVal.toLowerCase();
      const isNonMemberItem =
        lowerLabel.includes('botol') ||
        lowerLabel.includes('jual') ||
        lowerLabel.includes('sisa') ||
        lowerLabel.includes('lain');

      if (isNonMemberItem) {
        transactions.push({
          id: `tx-xlsx-other-${r}`,
          kind: 'PEMASUKAN_LAIN',
          monthIndex: 1,
          date: makeDefaultMonthDate(1),
          title: `Pemasukan - ${labelVal}`,
          category: lowerLabel.includes('botol')
            ? 'Jual Barang Bekas'
            : 'Lainnya',
          amount: nominalVal,
          paymentMethod: 'Tunai',
          note: `Diimpor dari kolom tambahan Excel (${labelVal})`,
        });
      } else {
        const prettyName =
          labelVal.charAt(0).toUpperCase() + labelVal.slice(1);
        const canonical = resolveCoreMemberName(prettyName);
        const finalName = canonical ?? prettyName;
        const memberType = classifyMemberType(finalName);
        let member = memberMap.get(finalName);
        if (!member) {
          member = {
            id: `mem-${finalName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
            name: finalName,
            aliases: [lowerLabel],
            memberType,
            isActive: true,
            customNominal: memberType === 'NON_INTI' ? nominalVal : undefined,
          };
          memberMap.set(finalName, member);
        }
        transactions.push({
          id: `tx-xlsx-extra-iuran-${r}`,
          kind: 'IURAN',
          monthIndex: 1,
          date: makeDefaultMonthDate(1),
          title:
            memberType === 'NON_INTI'
              ? `Kontribusi Non-Inti - ${finalName}`
              : `Iuran Bulan 1 - ${finalName}`,
          category: 'Iuran Anggota',
          amount: nominalVal,
          memberId: member.id,
          memberName: finalName,
          memberType,
          paymentMethod: 'Transfer',
          note: 'Diimpor dari Kosan.xlsx',
        });
      }
    }
  }

  // 4. Baca rincian pengeluaran (pasangan kolom Keterangan & Bulan Ke X)
  if (expenseHeaderRow > 0) {
    const expPairs: Array<{ descCol: number; amtCol: number; monthIndex: number }> = [];
    for (let c = 0; c <= range.e.c - 1; c++) {
      const descH = String(getCellValue(ws, expenseHeaderRow, c) ?? '').trim().toLowerCase();
      const amtH = String(getCellValue(ws, expenseHeaderRow, c + 1) ?? '').trim();
      const match = amtH.match(/bulan\s*(?:ke)?\s*(\d+)/i);
      if (descH.includes('keterangan') && match) {
        expPairs.push({
          descCol: c,
          amtCol: c + 1,
          monthIndex: Number(match[1]),
        });
      }
    }

    const expEndRow =
      facilityHeaderRow > 0 ? facilityHeaderRow - 2 : range.e.r;
    for (let r = expenseHeaderRow + 1; r <= expEndRow; r++) {
      const firstVal = String(getCellValue(ws, r, 0) ?? '').trim().toLowerCase();
      if (firstVal === 'total') break;

      for (const pair of expPairs) {
        const desc = String(getCellValue(ws, r, pair.descCol) ?? '').trim();
        const amt = parseCellNumber(getCellValue(ws, r, pair.amtCol));
        if (desc && amt > 0) {
          transactions.push({
            id: `tx-xlsx-exp-b${pair.monthIndex}-r${r}-c${pair.amtCol}`,
            kind: 'PENGELUARAN',
            monthIndex: pair.monthIndex,
            date: makeDefaultMonthDate(pair.monthIndex),
            title: desc,
            category: inferExpenseCategory(desc),
            amount: amt,
            paymentMethod: desc.toLowerCase().includes('kosan')
              ? 'Transfer'
              : 'Tunai',
          });
        }
      }
    }
  }

  // 5. Baca fasilitas kosan & catatan
  const facilities: FacilityItem[] = [];
  const notes: string[] = [];

  if (facilityHeaderRow > 0) {
    for (let r = facilityHeaderRow + 1; r <= range.e.r; r++) {
      const name = String(getCellValue(ws, r, 0) ?? '').trim();
      const qtyRaw = getCellValue(ws, r, 1);
      const qty = parseCellNumber(qtyRaw);
      if (name) {
        facilities.push({
          id: `fac-xlsx-${r}`,
          name,
          quantity: qty > 0 ? qty : undefined,
        });
      }
      // Cari catatan di kolom C..F (misal "Tanggal 22 bayar kosan")
      for (let c = 2; c <= Math.min(range.e.c, 6); c++) {
        const extraNote = String(getCellValue(ws, r, c) ?? '').trim();
        if (extraNote) notes.push(extraNote);
      }
    }
  }

  const dueDayNote =
    notes.find((n) => n.toLowerCase().includes('tanggal')) ??
    'Tanggal 22 bayar kosan';

  return {
    settings: {
      kosName,
      totalMonths: maxMonth,
      dueDayNote,
    },
    members: Array.from(memberMap.values()),
    transactions,
    facilities,
    notes: notes.length > 0 ? notes : ['Tanggal 22 bayar kosan'],
    lastSyncedAt: new Date().toISOString(),
  };
}

function parseExportedWorkbook(
  wb: XLSX.WorkBook,
  jurnalSheetName: string
): KosDataset {
  const wsJurnal = wb.Sheets[jurnalSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wsJurnal);

  const memberMap = new Map<string, Member>();
  for (const coreName of CORE_MEMBERS) {
    memberMap.set(coreName, {
      id: `mem-${coreName.toLowerCase()}`,
      name: coreName,
      aliases:
        coreName === 'Raihan' ? ['raihan', 'rehan'] : [coreName.toLowerCase()],
      memberType: 'INTI',
      isActive: true,
    });
  }

  const transactions: Transaction[] = [];
  let maxMonth = 7;

  rows.forEach((row, idx) => {
    const jenisRaw = String(row['Jenis'] ?? '').toUpperCase();
    const kind: TransactionKind =
      jenisRaw === 'PENGELUARAN'
        ? 'PENGELUARAN'
        : jenisRaw === 'PEMASUKAN_LAIN'
          ? 'PEMASUKAN_LAIN'
          : 'IURAN';
    const monthIndex = Math.max(1, parseCellNumber(row['Bulan']) || 1);
    if (monthIndex > maxMonth) maxMonth = monthIndex;
    const amount = parseCellNumber(row['Nominal']);
    if (amount <= 0) return;

    const rawMemberName = String(row['Nama Anggota'] ?? '').trim();
    let memberId: string | undefined;
    let memberName: string | undefined;
    let memberType: 'INTI' | 'NON_INTI' | undefined;

    if (kind === 'IURAN' && rawMemberName && rawMemberName !== '-') {
      const canonical = resolveCoreMemberName(rawMemberName);
      memberName = canonical ?? rawMemberName;
      memberType = classifyMemberType(memberName);
      let member = memberMap.get(memberName);
      if (!member) {
        member = {
          id: `mem-${memberName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
          name: memberName,
          aliases: [rawMemberName.toLowerCase()],
          memberType,
          isActive: true,
          customNominal: memberType === 'NON_INTI' ? amount : undefined,
        };
        memberMap.set(memberName, member);
      }
      memberId = member.id;
    }

    const methodRaw = String(row['Metode'] ?? 'Transfer');
    const paymentMethod: PaymentMethod =
      methodRaw === 'Tunai' || methodRaw === 'QRIS' ? methodRaw : 'Transfer';

    transactions.push({
      id: `tx-imp-${idx}-${Date.now()}`,
      kind,
      monthIndex,
      date: String(row['Tanggal'] ?? makeDefaultMonthDate(monthIndex)),
      title: String(row['Keterangan'] ?? 'Transaksi'),
      category: String(row['Kategori'] ?? 'Lainnya'),
      amount,
      memberId,
      memberName,
      memberType,
      paymentMethod,
      note: row['Catatan'] ? String(row['Catatan']) : undefined,
    });
  });

  return {
    settings: {
      kosName: 'Catatan Keuangan Kosan Digimart',
      totalMonths: maxMonth,
      dueDayNote: 'Tanggal 22 bayar kosan',
    },
    members: Array.from(memberMap.values()),
    transactions,
    facilities: [],
    notes: ['Tanggal 22 bayar kosan'],
    lastSyncedAt: new Date().toISOString(),
  };
}

/**
 * Ekspor dataset terkini ke file `.xlsx` 3 sheet terstruktur sesuai PRD:
 * 1. Ringkasan Saldo
 * 2. Matriks Iuran Anggota
 * 3. Jurnal Pemasukan & Pengeluaran
 */
export function exportDatasetToExcel(dataset: KosDataset): void {
  const wb = XLSX.utils.book_new();
  const totals = computeFinancialTotals(
    dataset.transactions,
    dataset.members,
    'ALL',
    dataset.settings.totalMonths
  );
  const monthly = computeMonthlySeries(
    dataset.transactions,
    dataset.settings.totalMonths
  );

  // Sheet 1: Ringkasan Saldo
  const summaryRows: Array<Array<string | number>> = [
    [dataset.settings.kosName, ''],
    ['Tanggal Ekspor', new Date().toLocaleString('id-ID')],
    ['Catatan Rutin', dataset.settings.dueDayNote],
    ['', ''],
    ['RINGKASAN KAS KESELURUHAN', 'NOMINAL (Rp)'],
    ['Total Akumulasi Pemasukan', totals.allTimeIncome],
    ['Total Akumulasi Pengeluaran', totals.allTimeExpense],
    ['Saldo Kas Bersih Saat Ini', totals.netBalanceAllTime],
    ['', ''],
    ['REKAP BULANAN', 'Pemasukan (Rp)', 'Pengeluaran (Rp)', 'Selisih Bulan (Rp)'],
    ...monthly.map((m) => [m.label, m.pemasukan, m.pengeluaran, m.saldoBulan]),
    ['', ''],
    ['FASILITAS KOSAN', 'Jumlah'],
    ...dataset.facilities.map((f) => [f.name, f.quantity ?? '-']),
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 32 }, { wch: 18 }, { wch: 18 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Saldo');

  // Sheet 2: Matriks Iuran Anggota
  const monthHeaders = Array.from(
    { length: dataset.settings.totalMonths },
    (_, i) => `Bulan ${i + 1}`
  );
  const matrixHeader = [
    'Nama Anggota',
    'Kategori',
    ...monthHeaders,
    'Total Terkumpul',
  ];
  const matrixRows: Array<Array<string | number>> = [matrixHeader];

  for (const member of dataset.members) {
    const row: Array<string | number> = [
      member.name,
      member.memberType === 'INTI' ? 'Inti' : 'Non-Inti',
    ];
    let memberTotal = 0;
    for (let m = 1; m <= dataset.settings.totalMonths; m++) {
      const summary = buildMemberMonthSummary(member, m, dataset.transactions);
      row.push(summary.paidAmount);
      memberTotal += summary.paidAmount;
    }
    row.push(memberTotal);
    matrixRows.push(row);
  }
  const wsMatrix = XLSX.utils.aoa_to_sheet(matrixRows);
  wsMatrix['!cols'] = [
    { wch: 18 },
    { wch: 12 },
    ...monthHeaders.map(() => ({ wch: 13 })),
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsMatrix, 'Matriks Iuran Anggota');

  // Sheet 3: Jurnal Pemasukan & Pengeluaran
  const journalHeader = [
    'Tanggal',
    'Jenis',
    'Bulan',
    'Keterangan',
    'Kategori',
    'Nama Anggota',
    'Nominal',
    'Metode',
    'Catatan',
  ];
  const journalRows = [
    journalHeader,
    ...dataset.transactions.map((tx) => [
      tx.date,
      tx.kind,
      tx.monthIndex,
      tx.title,
      tx.category,
      tx.memberName ?? '-',
      tx.amount,
      tx.paymentMethod,
      tx.note ?? '',
    ]),
  ];
  const wsJournal = XLSX.utils.aoa_to_sheet(journalRows);
  wsJournal['!cols'] = [
    { wch: 12 },
    { wch: 16 },
    { wch: 8 },
    { wch: 30 },
    { wch: 24 },
    { wch: 16 },
    { wch: 14 },
    { wch: 12 },
    { wch: 32 },
  ];
  XLSX.utils.book_append_sheet(wb, wsJournal, 'Jurnal Transaksi');

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `KasKosan_Digimart_${dateTag}.xlsx`);
}
