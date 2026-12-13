import React, { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileJson,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { useKas } from '../../context/KasContext';
import { exportDatasetToExcel, parseKosanExcelFile } from '../../lib/excelSync';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

export const ExcelSyncModal: React.FC = () => {
  const {
    dataset,
    role,
    isExcelModalOpen,
    setIsExcelModalOpen,
    importExcelData,
    importJsonBackup,
    resetData,
    showToast,
  } = useKas();

  const excelInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  if (!isExcelModalOpen) return null;

  const handleExportExcel = () => {
    exportDatasetToExcel(dataset);
    showToast('Laporan Excel (.xlsx) 3-sheet berhasil diunduh.', 'success');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KasKosan_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON berhasil diunduh.', 'success');
  };

  const handleUploadExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    try {
      const parsed = await parseKosanExcelFile(file);
      importExcelData(parsed);
      setIsExcelModalOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Gagal membaca file Excel. Pastikan format sesuai Kosan.xlsx.',
        'error'
      );
    } finally {
      setIsImporting(false);
      if (excelInputRef.current) excelInputRef.current.value = '';
    }
  };

  const handleUploadJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importJsonBackup(text);
    if (res.ok) {
      setIsExcelModalOpen(false);
    } else {
      showToast(res.error ?? 'Gagal impor JSON.', 'error');
    }
    if (jsonInputRef.current) jsonInputRef.current.value = '';
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-[#181926]/40 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-lg bg-white rounded-[24px] border border-[#ECEEF5] p-6 shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#ECE9FE] flex items-center justify-center text-[#5B46E8]">
                <FileSpreadsheet className="w-5 h-5" strokeWidth={2} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#181926]">
                  Sinkronisasi Excel & Backup Data
                </h3>
                <p className="text-xs text-[#6E7187]">
                  Format kompatibel dengan Kosan.xlsx & laporan 3 sheet
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsExcelModalOpen(false)}
              className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187]"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {/* Export Excel (Tersedia untuk Viewer & Admin) */}
            <div className="p-4 rounded-2xl bg-[#F7F8FC] border border-[#ECEEF5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#181926]">
                  Unduh Laporan Excel (.xlsx)
                </p>
                <p className="text-xs text-[#6E7187]">
                  Berisi Ringkasan Saldo, Matriks Iuran, dan Jurnal Transaksi.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportExcel}
                className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B46E8] hover:bg-[#4935D4] text-white text-xs font-semibold transition-colors"
              >
                <Download className="w-4 h-4" strokeWidth={2} />
                Export .xlsx
              </button>
            </div>

            {role === 'ADMIN' ? (
              <>
                {/* Import Excel */}
                <div className="p-4 rounded-2xl bg-[#F7F8FC] border border-[#ECEEF5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#181926]">
                      Import / Sinkron Ulang Kosan.xlsx
                    </p>
                    <p className="text-xs text-[#6E7187]">
                      Unggah file .xlsx untuk memperbarui data iuran & pengeluaran.
                    </p>
                  </div>
                  <input
                    ref={excelInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleUploadExcel}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isImporting}
                    onClick={() => excelInputRef.current?.click()}
                    className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#ECEEF5] hover:border-[#5B46E8] text-[#181926] text-xs font-semibold transition-colors"
                  >
                    <Upload className="w-4 h-4 text-[#5B46E8]" strokeWidth={2} />
                    {isImporting ? 'Memproses...' : 'Pilih File .xlsx'}
                  </button>
                </div>

                {/* JSON Backup */}
                <div className="p-4 rounded-2xl bg-[#F7F8FC] border border-[#ECEEF5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#181926]">
                      Backup & Restore JSON
                    </p>
                    <p className="text-xs text-[#6E7187]">
                      Simpan atau pulihkan salinan lengkap state lokal.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#ECEEF5] text-xs font-semibold text-[#181926] hover:border-[#5B46E8]"
                    >
                      <FileJson className="w-3.5 h-3.5 text-[#5B46E8]" strokeWidth={2} />
                      Backup
                    </button>
                    <input
                      ref={jsonInputRef}
                      type="file"
                      accept=".json"
                      onChange={handleUploadJson}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => jsonInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#ECEEF5] text-xs font-semibold text-[#181926] hover:border-[#5B46E8]"
                    >
                      Restore
                    </button>
                  </div>
                </div>

                {/* Reset Data */}
                <div className="p-4 rounded-2xl bg-[#FFF7F5] border border-[#FDECE6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#C94A32]">
                      Reset ke Seed Awal Kosan.xlsx
                    </p>
                    <p className="text-xs text-[#6E7187]">
                      Mengembalikan seluruh transaksi ke data asli awal.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(true)}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FDECE6] hover:bg-[#F6A68D]/40 text-[#C94A32] text-xs font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} />
                    Reset Data
                  </button>
                </div>
              </>
            ) : (
              <div className="p-3.5 rounded-2xl bg-[#F7F8FC] border border-[#ECEEF5] text-xs text-[#6E7187]">
                Fitur Import Excel, Restore Backup, dan Reset Data hanya tersedia saat masuk sebagai <strong>Bendahara (ADMIN)</strong>.
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={confirmResetOpen}
        title="Reset Data ke Seed Awal?"
        description="Semua transaksi tambahan atau perubahan manual yang tersimpan di browser akan diganti kembali dengan data asli dari Kosan.xlsx."
        confirmLabel="Ya, Reset Data"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetData();
          setConfirmResetOpen(false);
          setIsExcelModalOpen(false);
        }}
      />
    </>
  );
};
