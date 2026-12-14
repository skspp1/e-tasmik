import React, { useState } from 'react';
import { Database, RotateCcw, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export function TetapanView() {
  const {
    schoolSettings,
    firebaseReady,
    updateSchoolSettings,
    clearDemoDataOnly,
    resetDemoData,
    clearAllDataFor2027,
  } = useTasmik();

  const [form, setForm] = useState({
    namaSekolah: schoolSettings.namaSekolah,
    kodSekolah: schoolSettings.kodSekolah,
    alamat: schoolSettings.alamat,
    noTelefonSekolah: schoolSettings.noTelefonSekolah,
    sasaranJuzukTahunan: schoolSettings.sasaranJuzukTahunan,
    tunjukDataDemonstrasi: schoolSettings.tunjukDataDemonstrasi,
  });

  const [clearDemoConfirm, setClearDemoConfirm] = useState(false);
  const [resetDemoConfirm, setResetDemoConfirm] = useState(false);
  const [clearAll2027Confirm, setClearAll2027Confirm] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSchoolSettings(form);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
          Tetapan Sistem &amp; Konfigurasi Firebase
        </h1>
        <p className="mt-1 text-sm text-[#52665E]">
          Urus maklumat sekolah, pengasingan data demonstrasi dan panduan sambungan Cloud Firestore.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* School Settings Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-[#DCE5E0] bg-white p-6 lg:col-span-7"
        >
          <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
            Profil Sekolah &amp; Sasaran Program
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Nama Sekolah</label>
              <input
                type="text"
                required
                value={form.namaSekolah}
                onChange={(e) => setForm({ ...form, namaSekolah: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Kod Sekolah</label>
              <input
                type="text"
                required
                value={form.kodSekolah}
                onChange={(e) => setForm({ ...form, kodSekolah: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#293B34]">Alamat Sekolah</label>
            <input
              type="text"
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">No. Telefon Sekolah</label>
              <input
                type="text"
                value={form.noTelefonSekolah}
                onChange={(e) => setForm({ ...form, noTelefonSekolah: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">
                Sasaran Juzuk Tahunan
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={form.sasaranJuzukTahunan}
                onChange={(e) =>
                  setForm({
                    ...form,
                    sasaranJuzukTahunan: Math.min(30, Math.max(1, Number(e.target.value))),
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-[#DCE5E0] bg-[#F8FAF9] p-3 text-xs text-[#293B34]">
            <input
              type="checkbox"
              checked={form.tunjukDataDemonstrasi}
              onChange={(e) => setForm({ ...form, tunjukDataDemonstrasi: e.target.checked })}
              className="h-4 w-4 accent-[#0B3B2E]"
            />
            <span>
              Paparkan data contoh sekolah rendah (Tahun 1–5, Iqra&apos; &amp; Al-Quran) bersama data
              sebenar
            </span>
          </label>

          <div className="flex justify-end border-t border-[#EDF2EF] pt-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B3B2E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0F4C3A]"
            >
              <Save className="h-4 w-4 text-[#E6C567]" />
              <span>Simpan Tetapan Sekolah</span>
            </button>
          </div>
        </form>

        {/* Demo Data Management & Firebase Configuration Guide */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#C59B27]" />
              <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                Pengurusan Data Sesi 2027 &amp; Demonstrasi
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[#52665E]">
              Sistem bermula dalam keadaan bersih bagi sesi 2027. Penyelaras boleh memulihkan data contoh untuk tujuan latihan atau mengosongkan semua data sebelum sesi baharu bermula.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setClearAll2027Confirm(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-300 bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Kosongkan Semua Data (Reset Sesi 2027)</span>
              </button>
              <button
                type="button"
                onClick={() => setClearDemoConfirm(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Bersihkan Data Demonstrasi Sahaja</span>
              </button>
              <button
                type="button"
                onClick={() => setResetDemoConfirm(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D4DFD9] bg-white px-4 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Muatkan Data Contoh Latihan</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#0B3B2E]" />
              <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                Panduan Sambungan Firebase
              </h2>
            </div>
            <p className="text-xs text-[#52665E]">
              Status semasa:{' '}
              <span className="font-semibold text-[#0B3B2E]">
                {firebaseReady
                  ? 'Konfigurasi Firebase Dikesan'
                  : 'Mod Simpanan Tempatan (Konfigurasi Firebase belum diisi)'}
              </span>
            </p>
            <p className="text-xs leading-relaxed text-[#52665E]">
              Untuk menyambungkan projek Cloud Firestore &amp; Firebase Authentication sebenar, lengkapkan pemboleh ubah persekitaran berikut (rujuk <span className="font-mono">.env.example</span>) dan muat naik fail <span className="font-mono">firestore.rules</span>:
            </p>
            <pre className="overflow-x-auto rounded-lg bg-[#06281E] p-3 font-mono text-[11px] leading-relaxed text-[#D7EAE1]">
{`VITE_FIREBASE_API_KEY="..."
VITE_FIREBASE_AUTH_DOMAIN="..."
VITE_FIREBASE_PROJECT_ID="..."
VITE_FIREBASE_STORAGE_BUCKET="..."
VITE_FIREBASE_MESSAGING_SENDER_ID="..."
VITE_FIREBASE_APP_ID="..."`}
            </pre>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={clearDemoConfirm}
        onClose={() => setClearDemoConfirm(false)}
        onConfirm={clearDemoDataOnly}
        title="Bersihkan Data Demonstrasi?"
        description="Semua rekod berlabel demonstrasi akan dipadamkan. Rekod sebenar yang ditambah oleh pentadbir dan guru akan dikekalkan."
        confirmLabel="Bersihkan Demo"
      />

      <ConfirmDialog
        open={resetDemoConfirm}
        onClose={() => setResetDemoConfirm(false)}
        onConfirm={resetDemoData}
        title="Muatkan Data Contoh Latihan?"
        description="Data contoh sekolah rendah (guru, murid Tahun 1–5, kelas, rekod tasmik Iqra' & Al-Quran serta penilaian) akan dimuatkan untuk tujuan latihan."
        confirmLabel="Muatkan Data Contoh"
      />

      <ConfirmDialog
        open={clearAll2027Confirm}
        onClose={() => setClearAll2027Confirm(false)}
        onConfirm={clearAllDataFor2027}
        title="Kosongkan Semua Data Untuk Sesi 2027?"
        description="Semua guru, murid, kelas, rekod tasmik, penilaian dan akaun guru/murid akan dipadamkan supaya sistem kosong sepenuhnya untuk kegunaan tahun 2027. Hanya akaun Pentadbir/Penyelaras dikekalkan."
        confirmLabel="Kosongkan Semua (2027)"
      />
    </div>
  );
}
