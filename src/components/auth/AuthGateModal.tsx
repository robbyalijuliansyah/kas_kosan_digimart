import React, { useState } from 'react';
import { Eye, KeyRound, ShieldCheck, Wallet, X } from 'lucide-react';
import { useKas } from '../../context/KasContext';

export const AuthGateModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    enterViewerMode,
    loginAsAdmin,
    role,
  } = useKas();

  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthModalOpen) return null;

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) {
      setError('Masukkan PIN Bendahara terlebih dahulu.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    const res = await loginAsAdmin(pin);
    setIsSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'PIN tidak valid.');
      return;
    }
    setPin('');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#181926]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-gate-title"
    >
      <div className="w-full max-w-md bg-white rounded-[24px] border border-[#ECEEF5] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#4E38D6] to-[#7C65F0] flex items-center justify-center text-white shadow-md">
              <Wallet className="w-5 h-5" strokeWidth={2} />
            </div>
            <div>
              <h2
                id="auth-gate-title"
                className="text-lg font-bold text-[#181926]"
              >
                KasKosan Digimart
              </h2>
              <p className="text-xs text-[#6E7187]">
                Pilih mode akses untuk melanjutkan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              enterViewerMode();
              setIsAuthModalOpen(false);
            }}
            className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187] hover:text-[#181926]"
            aria-label="Tutup modal akses"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        {/* Mode Viewer */}
        <div className="mt-5 p-4 rounded-2xl bg-[#F7F8FC] border border-[#ECEEF5]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white border border-[#ECEEF5] flex items-center justify-center text-[#5B46E8]">
                <Eye className="w-4 h-4" strokeWidth={2} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#181926]">
                  Mode Penghuni (Pantau)
                </p>
                <p className="text-xs text-[#6E7187]">
                  Lihat saldo, grafik, & status iuran tanpa password
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={enterViewerMode}
            className="mt-3 w-full py-2.5 px-4 rounded-xl bg-white border border-[#ECEEF5] hover:border-[#5B46E8]/40 text-sm font-semibold text-[#181926] transition-colors"
          >
            {role === 'VIEWER'
              ? 'Lanjutkan sebagai Penghuni (Mode Pantau)'
              : 'Beralih ke Mode Pantau (Read-Only)'}
          </button>
        </div>

        {/* Divider */}
        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#ECEEF5]" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA0B5]">
            Atau Akses Bendahara
          </span>
          <div className="h-px flex-1 bg-[#ECEEF5]" />
        </div>

        {/* Mode Admin */}
        <form onSubmit={handleAdminSubmit} className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#181926]">
            <ShieldCheck className="w-4 h-4 text-[#5B46E8]" strokeWidth={2} />
            <span>Login Bendahara (Akses Penuh CRUD & Excel)</span>
          </div>

          <div className="relative">
            <KeyRound
              className="w-4 h-4 text-[#9CA0B5] absolute left-3.5 top-1/2 -translate-y-1/2"
              strokeWidth={2}
            />
            <input
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/[^\d]/g, '').slice(0, 8));
                setError(null);
              }}
              placeholder="Masukkan PIN Bendahara (4–8 digit)"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-sm text-[#181926] placeholder:text-[#9CA0B5] focus:outline-none focus:border-[#5B46E8] tabular-nums"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#C94A32] bg-[#FDECE6] px-3 py-2 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 rounded-xl bg-[#5B46E8] hover:bg-[#4935D4] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {isSubmitting ? 'Memverifikasi...' : 'Masuk sebagai Bendahara'}
          </button>
        </form>
      </div>
    </div>
  );
};
