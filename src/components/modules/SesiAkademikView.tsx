import React, { useState } from 'react';
import { CalendarRange, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { AcademicSession } from '../../types/tasmik';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';

export function SesiAkademikView() {
  const { academicSessions, addSession, activateSession, deleteSession } = useTasmik();
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<AcademicSession | null>(null);

  const [form, setForm] = useState({
    namaSesi: '',
    tarikhMula: '2027-01-11',
    tarikhTamat: '2027-12-17',
    aktif: false,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaSesi.trim()) return;
    addSession(form);
    setModalOpen(false);
    setForm({ namaSesi: '', tarikhMula: '2027-01-11', tarikhTamat: '2027-12-17', aktif: false });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
            Pengurusan Sesi &amp; Tahun Akademik
          </h1>
          <p className="mt-1 text-sm text-[#52665E]">
            Tetapkan penggal persekolahan semasa bagi penyusunan rekod tasmik sekolah.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A] whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4 text-[#E6C567]" />
          <span>Tambah Sesi Akademik</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {academicSessions.map((ses) => (
          <div
            key={ses.id}
            className="flex flex-col justify-between rounded-xl border border-[#DCE5E0] bg-white p-6"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CalendarRange className="h-5 w-5 text-[#0B3B2E]" />
                  <h2 className="font-display text-lg font-bold text-[#0B3B2E]">{ses.namaSesi}</h2>
                </div>
                {ses.aktif ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#156C47]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Sesi Aktif</span>
                  </span>
                ) : (
                  <span className="text-xs font-medium text-[#64746E]">Tidak Aktif</span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[#5B7068]">Tarikh Mula</span>
                  <p className="mt-0.5 font-mono font-semibold text-[#111C18]">{ses.tarikhMula}</p>
                </div>
                <div>
                  <span className="text-[#5B7068]">Tarikh Tamat</span>
                  <p className="mt-0.5 font-mono font-semibold text-[#111C18]">{ses.tarikhTamat}</p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 border-t border-[#EDF2EF] pt-4">
              {!ses.aktif && (
                <>
                  <button
                    type="button"
                    onClick={() => activateSession(ses.id)}
                    className="rounded-lg bg-[#0B3B2E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A]"
                  >
                    Aktifkan Sesi Ini
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(ses)}
                    className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                    title="Padam Sesi"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
              {ses.aktif && (
                <span className="text-xs text-[#5B7068]">
                  Sesi semasa digunakan untuk rekod tasmik baharu
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Tambah Sesi Akademik Baharu"
        subtitle="Masukkan nama sesi serta tarikh mula dan tamat penggal."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#293B34]">Nama Sesi Akademik</label>
            <input
              type="text"
              required
              value={form.namaSesi}
              onChange={(e) => setForm({ ...form, namaSesi: e.target.value })}
              placeholder="Contoh: Sesi Akademik 2027/2028"
              className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Tarikh Mula</label>
              <input
                type="date"
                required
                value={form.tarikhMula}
                onChange={(e) => setForm({ ...form, tarikhMula: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Tarikh Tamat</label>
              <input
                type="date"
                required
                value={form.tarikhTamat}
                onChange={(e) => setForm({ ...form, tarikhTamat: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#394B44]">
            <input
              type="checkbox"
              checked={form.aktif}
              onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
              className="h-4 w-4 accent-[#0B3B2E]"
            />
            <span>Tetapkan terus sebagai sesi akademik aktif</span>
          </label>
          <div className="flex justify-end gap-3 border-t border-[#E6ECE9] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#D4DFD9] px-4 py-2 text-sm font-medium text-[#394B44]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B3B2E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0F4C3A]"
            >
              Simpan Sesi
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteSession(deleting.id)}
        title="Padam Sesi Akademik?"
        description={`Adakah anda pasti mahu memadam "${deleting?.namaSesi}"?`}
      />
    </div>
  );
}
