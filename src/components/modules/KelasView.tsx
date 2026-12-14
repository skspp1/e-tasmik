import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { PRIMARY_YEAR_LEVELS, Role, SchoolClass } from '../../types/tasmik';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';

interface ClassFormState {
  namaKelas: string;
  tahunTingkatan: string;
  teacherId: string;
}

const EMPTY_FORM: ClassFormState = {
  namaKelas: '',
  tahunTingkatan: 'Tahun 1',
  teacherId: '',
};

export function KelasView() {
  const { currentUser, classes, teachers, students, addClass, updateClass, deleteClass } =
    useTasmik();

  const [search, setSearch] = useState('');
  const [filterTahun, setFilterTahun] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ClassFormState>(EMPTY_FORM);

  const [viewingClass, setViewingClass] = useState<SchoolClass | null>(null);
  const [deletingClass, setDeletingClass] = useState<SchoolClass | null>(null);

  const role = currentUser?.role || Role.STUDENT;
  const isAdmin = role === Role.ADMIN;

  const scopedClasses = useMemo(() => {
    if (role === Role.ADMIN) return classes;
    const teacherId = currentUser?.linkedEntityId;
    const studentClassIds = new Set(
      students.filter((s) => s.teacherId === teacherId).map((s) => s.classId)
    );
    return classes.filter((c) => c.teacherId === teacherId || studentClassIds.has(c.id));
  }, [classes, students, role, currentUser]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedClasses.filter((c) => {
      if (filterTahun !== 'all' && c.tahunTingkatan !== filterTahun) return false;
      if (q) {
        return (
          c.namaKelas.toLowerCase().includes(q) || c.tahunTingkatan.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [scopedClasses, search, filterTahun]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, teacherId: teachers[0]?.id || '' });
    setModalOpen(true);
  };

  const openEditModal = (c: SchoolClass) => {
    setEditingId(c.id);
    setForm({
      namaKelas: c.namaKelas,
      tahunTingkatan: c.tahunTingkatan,
      teacherId: c.teacherId,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaKelas.trim()) return;
    if (editingId) {
      updateClass(editingId, form);
    } else {
      addClass(form);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
            {role === Role.TEACHER ? 'Kelas Yang Ditugaskan' : 'Pengurusan Kelas Sekolah Rendah'}
          </h1>
          <p className="mt-1 text-sm text-[#52665E]">
            Senarai kelas mengikut Tahun (Prasekolah – Tahun 6), guru pembimbing dan bilangan murid.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4 text-[#E6C567]" />
            <span>Tambah Kelas</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#DCE5E0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8077]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama kelas atau tahun (cth: Tahun 1)..."
            className="w-full rounded-lg border border-[#D4DFD9] bg-white py-2 pl-9 pr-3 text-xs text-[#111C18] outline-none focus:border-[#0B3B2E]"
          />
        </div>
        <select
          value={filterTahun}
          onChange={(e) => setFilterTahun(e.target.value)}
          aria-label="Tapis tahun"
          className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
        >
          <option value="all">Semua Tahun</option>
          {PRIMARY_YEAR_LEVELS.map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>
      </div>

      {/* Empty state or Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-10 text-center">
          <p className="font-display text-base font-semibold text-[#0B3B2E]">
            Belum Ada Kelas Didaftarkan
          </p>
          <p className="mt-1 text-xs text-[#5B7068]">
            {isAdmin
              ? 'Klik butang "Tambah Kelas" di atas untuk mendaftarkan kelas sekolah rendah bagi Sesi 2027.'
              : 'Belum ada kelas yang ditugaskan kepada anda.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const guru = teachers.find((t) => t.id === c.teacherId);
            const classStudents = students.filter((s) => s.classId === c.id);
            return (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-xl border border-[#DCE5E0] bg-white p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-[#9A7417]">{c.tahunTingkatan}</p>
                      <h2 className="mt-0.5 font-display text-lg font-bold text-[#0B3B2E]">
                        {c.namaKelas}
                      </h2>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewingClass(c)}
                        title="Lihat Senarai Murid"
                        className="rounded-lg p-2 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            title="Kemas Kini"
                            className="rounded-lg p-2 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingClass(c)}
                            title="Padam"
                            className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-[#42574F]">
                    <div>
                      <span className="text-[#667B73]">Guru Pembimbing: </span>
                      <span className="font-semibold text-[#111C18]">
                        {guru?.nama || 'Belum diagih'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#667B73]">Jumlah Murid: </span>
                      <span className="font-mono font-semibold text-[#0B3B2E] tabular-nums">
                        {classStudents.length} orang
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setViewingClass(c)}
                  className="mt-5 w-full rounded-lg border border-[#D4DFD9] bg-[#F8FAF9] py-2 text-xs font-semibold text-[#0B3B2E] transition-colors hover:bg-[#EDF3F0]"
                >
                  Lihat Senarai Murid ({classStudents.length})
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Kemas Kini Kelas' : 'Tambah Kelas Baharu'}
        subtitle="Isi nama kelas, tahun persekolahan dan guru pembimbing."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#293B34]">Nama Kelas</label>
            <input
              type="text"
              required
              value={form.namaKelas}
              onChange={(e) => setForm({ ...form, namaKelas: e.target.value })}
              placeholder="Contoh: 1 Al-Bukhari"
              className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#293B34]">Tahun Persekolahan</label>
            <select
              value={form.tahunTingkatan}
              onChange={(e) => setForm({ ...form, tahunTingkatan: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
            >
              {PRIMARY_YEAR_LEVELS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#293B34]">Guru Pembimbing</label>
            <select
              value={form.teacherId}
              onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
            >
              <option value="">Belum diagih</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E6ECE9] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#D4DFD9] px-4 py-2 text-sm font-medium text-[#394B44] hover:bg-[#F4F7F5]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B3B2E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0F4C3A]"
            >
              {editingId ? 'Simpan Perubahan' : 'Tambah Kelas'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Class Students */}
      <Modal
        open={Boolean(viewingClass)}
        onClose={() => setViewingClass(null)}
        title={`Senarai Murid · ${viewingClass?.namaKelas || ''}`}
        subtitle={viewingClass?.tahunTingkatan}
      >
        {viewingClass && (
          <div className="space-y-4 text-xs">
            <ul className="max-h-72 divide-y divide-[#EDF2EF] overflow-y-auto rounded-lg border border-[#E5ECE8]">
              {students.filter((s) => s.classId === viewingClass.id).length === 0 ? (
                <li className="px-4 py-6 text-center text-[#60756D]">
                  Tiada murid di dalam kelas ini.
                </li>
              ) : (
                students
                  .filter((s) => s.classId === viewingClass.id)
                  .map((s) => (
                    <li key={s.id} className="flex items-center justify-between px-4 py-2.5">
                      <div>
                        <p className="font-semibold text-[#111C18]">{s.nama}</p>
                        <p className="font-mono text-[11px] text-[#60756D]">{s.studentCode}</p>
                      </div>
                      <span className="text-[#465B53]">
                        {teachers.find((t) => t.id === s.teacherId)?.nama || 'Belum diagih'}
                      </span>
                    </li>
                  ))
              )}
            </ul>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setViewingClass(null)}
                className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingClass)}
        onClose={() => setDeletingClass(null)}
        onConfirm={() => deletingClass && deleteClass(deletingClass.id)}
        title="Padam Rekod Kelas?"
        description={`Adakah anda pasti mahu memadam kelas "${deletingClass?.namaKelas}"?`}
      />
    </div>
  );
}
