import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useKas } from '../../context/KasContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useKas();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-[80] flex flex-col gap-2 w-[calc(100vw-32px)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-md transition-all ${
              isSuccess
                ? 'bg-white/95 border-[#5B46E8]/25 text-[#181926]'
                : isError
                  ? 'bg-[#FFF7F5]/95 border-[#F6A68D] text-[#9A3412]'
                  : 'bg-white/95 border-[#ECEEF5] text-[#181926]'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {isSuccess ? (
                <CheckCircle2 className="w-4 h-4 text-[#5B46E8]" strokeWidth={2} />
              ) : isError ? (
                <AlertCircle className="w-4 h-4 text-[#E05A47]" strokeWidth={2} />
              ) : (
                <Info className="w-4 h-4 text-[#6E7187]" strokeWidth={2} />
              )}
            </div>
            <p className="text-xs sm:text-sm font-medium flex-1 leading-snug">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[#9CA0B5] hover:text-[#181926] p-0.5 rounded-lg"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
