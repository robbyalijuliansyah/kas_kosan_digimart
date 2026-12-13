import React, { useState } from 'react';
import { PackageCheck, Plus, StickyNote, Trash2 } from 'lucide-react';
import { useKas } from '../../context/KasContext';

export const FacilitiesCard: React.FC = () => {
  const { dataset, role, addFacility, deleteFacility } = useKas();
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedQty = qty ? Number(qty) : undefined;
    const res = addFacility(name, parsedQty);
    if (res.ok) {
      setName('');
      setQty('');
    }
  };

  return (
    <section className="bento-card p-5 sm:p-[22px] flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#181926]">
            Fasilitas & Catatan Kosan
          </h2>
          <p className="text-xs text-[#6E7187]">
            Inventaris bersama sesuai data Kosan.xlsx
          </p>
        </div>
        <div className="w-8 h-8 rounded-[10px] bg-[#F5F6FA] flex items-center justify-center text-[#6E7187] shrink-0">
          <PackageCheck className="w-4 h-4" strokeWidth={2} />
        </div>
      </div>

      {/* Catatan Rutin */}
      <div className="mt-3 rounded-2xl bg-[#ECE9FE]/60 border border-[#5B46E8]/15 p-3 flex items-start gap-2.5">
        <StickyNote className="w-4 h-4 text-[#5B46E8] mt-0.5 shrink-0" strokeWidth={2} />
        <div className="text-xs text-[#181926] space-y-0.5">
          {dataset.notes.map((note, idx) => (
            <p key={idx} className="font-medium leading-snug">
              • {note}
            </p>
          ))}
        </div>
      </div>

      {/* Daftar Fasilitas */}
      <div className="mt-3 flex flex-wrap gap-2">
        {dataset.facilities.map((item) => (
          <div
            key={item.id}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F7F8FC] border border-[#ECEEF5] text-xs font-medium text-[#181926]"
          >
            <span>{item.name}</span>
            {item.quantity !== undefined && (
              <span className="px-1.5 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#5B46E8] tabular-nums border border-[#ECEEF5]">
                ×{item.quantity}
              </span>
            )}
            {role === 'ADMIN' && (
              <button
                type="button"
                onClick={() => deleteFacility(item.id)}
                className="text-[#9CA0B5] hover:text-[#C94A32] ml-0.5"
                title={`Hapus ${item.name}`}
                aria-label={`Hapus ${item.name}`}
              >
                <Trash2 className="w-3 h-3" strokeWidth={2} />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Form Tambah Fasilitas (Khusus Admin) */}
      {role === 'ADMIN' && (
        <form onSubmit={handleAdd} className="mt-3 pt-3 border-t border-[#ECEEF5] flex gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tambah fasilitas (mis. Dispenser)"
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-xs focus:outline-none focus:border-[#5B46E8]"
          />
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="Jml"
            className="w-16 px-2.5 py-2 rounded-xl bg-[#F7F8FC] border border-[#ECEEF5] text-xs focus:outline-none focus:border-[#5B46E8] tabular-nums"
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-xl bg-[#5B46E8] hover:bg-[#4935D4] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span className="hidden sm:inline">Tambah</span>
          </button>
        </form>
      )}
    </section>
  );
};
