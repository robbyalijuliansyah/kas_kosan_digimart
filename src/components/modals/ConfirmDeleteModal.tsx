import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Ya, Hapus',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#181926]/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-white rounded-[24px] border border-[#ECEEF5] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FDECE6] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#C94A32]" strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#181926]">{title}</h3>
              <p className="text-xs text-[#6E7187] mt-0.5">
                Tindakan ini akan memperbarui data kas di browser.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187] hover:text-[#181926]"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <p className="mt-4 text-sm text-[#6E7187] leading-relaxed">
          {description}
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-[#6E7187] bg-[#F5F6FA] hover:bg-[#ECEEF5] transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#E05A47] hover:bg-[#C94A32] transition-colors"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
