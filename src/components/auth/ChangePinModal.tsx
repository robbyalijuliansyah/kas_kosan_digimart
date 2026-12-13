import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { useKas } from '../../context/KasContext';
import { updateAdminPin } from '../../lib/auth';

export const ChangePinModal: React.FC = () => {
  const { isChangePinModalOpen, setIsChangePinModalOpen, role, showToast } =
    useKas();
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!isChangePinModalOpen || role !== 'ADMIN') return null;

  const handleClose = () => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setError(null);
    setIsChangePinModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin !== confirmPin) {
      setError('Konfirmasi PIN baru tidak cocok.');
      return;
    }
    setSaving(true);
    setError(null);
    const res = await updateAdminPin(currentPin, newPin);
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? 'Gagal memperbarui PIN.');
      return;
    }
    showToast('PIN Bendahara berhasil diperbarui (tersimpan terenkripsi SHA-256).', 'success');
    handleClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#181926]/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-white rounded-[24px] border border-[#ECEEF5] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#ECE9FE] flex items-center justify-center text-[#5B46E8]">
              <KeyRound className="w-4 h-4" strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#181926]">
                Ubah PIN Bendahara
              </h3>
              <p className="text-xs text-[#6E7187]">
                Disimpan aman sebagai hash SHA-256 di perangkat ini
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187]"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#6E7187] mb-1">
              PIN Saat Ini
            </label>
            <input
              type="password"
              inputMode="numeric"
              value={currentPin}
              onChange={(e) =>
                setCurrentPin(e.target.value.replace(/[^\d]/g, '').slice(0, 8))
              }
              placeholder="Masukkan PIN saat ini"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-sm focus:outline-none focus:border-[#5B46E8] tabular-nums"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6E7187] mb-1">
              PIN Baru (4–8 digit angka)
            </label>
            <input
              type="password"
              inputMode="numeric"
              value={newPin}
              onChange={(e) =>
                setNewPin(e.target.value.replace(/[^\d]/g, '').slice(0, 8))
              }
              placeholder="Contoh: 246810"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-sm focus:outline-none focus:border-[#5B46E8] tabular-nums"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6E7187] mb-1">
              Konfirmasi PIN Baru
            </label>
            <input
              type="password"
              inputMode="numeric"
              value={confirmPin}
              onChange={(e) =>
                setConfirmPin(e.target.value.replace(/[^\d]/g, '').slice(0, 8))
              }
              placeholder="Ulangi PIN baru"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-sm focus:outline-none focus:border-[#5B46E8] tabular-nums"
              required
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#C94A32] bg-[#FDECE6] px-3 py-2 rounded-xl">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-[#6E7187] bg-[#F5F6FA] hover:bg-[#ECEEF5]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#5B46E8] hover:bg-[#4935D4] disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan PIN Baru'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
