import React, { useMemo, useState } from 'react';
import {
  Eye,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { Role, Teacher } from '../../types/tasmik';
import { exportToExcel, exportToPDF } from '../../utils/exportReports';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { Pagination } from '../ui/Pagination';
import { GeneralStatusText } from '../ui/StatusText';

interface TeacherFormState {
  teacherCode: string;
  nama: string;
  emel: string;
  noTelefon: string;
  status: 'Aktif' | 'Tidak Aktif';
}

const EMPTY_FORM: TeacherFormState = {
  teacherCode: '',
  nama: '',
  emel: '',
  noTelefon: '',
  status: 'Aktif',
};

export function GuruView() {
  const {
    currentUser,
    teachers,
    students,
    classes,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    notify,
  } = useTasmik();

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TeacherFormState>(EMPTY_FORM);

  const [viewingTeacher, setViewingTeacher] = useState<Teacher | null>(null);
  const [deletingTeacher, setDeletingTeacher] = useState<Teacher | null>(null);

  const isAdmin = currentUser?.role === Role.ADMIN;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((t) => {
      if (filterStatus !== 'all' && t.status !== filterStatus) return false;
      if (q) {
        return (
          t.nama.toLowerCase().includes(q) ||
          t.teacherCode.toLowerCase().includes(q) ||
          t.emel.toLowerCase().includes(q) ||
          t.noTelefon.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [teachers, search, filterStatus]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const openAddModal = () => {
    const nextNum = String(teachers.length + 1).padStart(3, '0');
    setEditingId(null);
    setForm({ ...EMPTY_FORM, teacherCode: `GR-${nextNum}` });
    setModalOpen(true);
  };

  const openEditModal = (t: Teacher) => {
    setEditingId(t.id);
    setForm({
      teacherCode: t.teacherCode,
      nama: t.nama,
      emel: t.emel,
      noTelefon: t.noTelefon,
      status: t.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.emel.trim()) return;
    if (editingId) {
      updateTeacher(editingId, form);
    } else {
      addTeacher(form);
    }
    setModalOpen(false);
  };

  const handleExportPDF = () => {
    exportToPDF({
      title: 'Senarai Guru Tasmik Sekolah',
      subtitle: `Jumlah Rekod: ${filtered.length} orang guru`,
      columns: ['ID Guru', 'Nama Penuh', 'Emel', 'No. Telefon', 'Murid Seliaan', 'Status Akaun'],
      rows: filtered.map((t) => [
        t.teacherCode,
        t.nama,
        t.emel,
        t.noTelefon,
        students.filter((s) => s.teacherId === t.id).length,
        t.status,
      ]),
      filename: 'senarai-guru-etasmiq.pdf',
    });
    notify('Fail PDF senarai guru berjaya dijana.');
  };

  const handleExportExcel = () => {
    exportToExcel({
      sheetName: 'Senarai Guru',
      title: 'Senarai Guru Tasmik Sekolah',
      headers: ['ID Guru', 'Nama Penuh', 'Emel', 'No. Telefon', 'Bil. Murid Seliaan', 'Status Akaun'],
      rows: filtered.map((t) => [
        t.teacherCode,
        t.nama,
        t.emel,
        t.noTelefon,
        students.filter((s) => s.teacherId === t.id).length,
        t.status,
      ]),
      filename: 'senarai-guru-etasmiq.xlsx',
    });
    notify('Fail Excel senarai guru berjaya dijana.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
            Pengurusan Guru
          </h1>
          <p className="mt-1 text-sm text-[#52665E]">
            Urus rekod guru pembimbing tasmik, maklumat perhubungan dan status akaun.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5] whitespace-nowrap"
          >
            <FileText className="h-3.5 w-3.5 text-[#B42318]" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5] whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#156C47]" />
            <span>Excel</span>
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A] whitespace-nowrap"
            >
              <Plus className="h-4 w-4 text-[#E6C567]" />
              <span>Tambah Guru</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#DCE5E0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8077]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari ID guru, nama, emel atau telefon..."
            className="w-full rounded-lg border border-[#D4DFD9] bg-white py-2 pl-9 pr-3 text-xs text-[#111C18] outline-none focus:border-[#0B3B2E]"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => {
            setFilterStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Tapis status akaun"
          className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
        >
          <option value="all">Semua Status Akaun</option>
          <option value="Aktif">Aktif</option>
          <option value="Tidak Aktif">Tidak Aktif</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5ECE8] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                <th className="px-5 py-3.5 whitespace-nowrap">ID Guru</th>
                <th className="px-4 py-3.5">Nama</th>
                <th className="px-4 py-3.5">Emel</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Nombor Telefon</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Murid Seliaan</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status Akaun</th>
                <th className="px-5 py-3.5 text-right whitespace-nowrap">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF] text-xs">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-[#5B7068]">
                    Tiada rekod guru dijumpai.
                  </td>
                </tr>
              ) : (
                paginated.map((t) => {
                  const studentCount = students.filter((s) => s.teacherId === t.id).length;
                  return (
                    <tr key={t.id} className="hover:bg-[#F9FBFA]">
                      <td className="px-5 py-3.5 font-mono font-medium text-[#0B3B2E] whitespace-nowrap">
                        {t.teacherCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#111C18]">{t.nama}</div>
                        <div className="text-[11px] text-[#60756D]">
                          {t.isDemo ? 'Data Demonstrasi' : `Dicipta oleh ${t.createdBy}`}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#3F534B]">{t.emel}</td>
                      <td className="px-4 py-3.5 font-mono text-[#3F534B] whitespace-nowrap">
                        {t.noTelefon}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-[#0B3B2E] tabular-nums">
                        {studentCount} orang
                      </td>
                      <td className="px-4 py-3.5">
                        <GeneralStatusText status={t.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingTeacher(t)}
                            title="Lihat"
                            className="rounded-lg p-2 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(t)}
                                title="Kemas Kini"
                                className="rounded-lg p-2 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingTeacher(t)}
                                title="Padam"
                                className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Kemas Kini Maklumat Guru' : 'Tambah Guru Baharu'}
        subtitle="Lengkapkan maklumat ID guru, nama, emel, nombor telefon dan status akaun."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">ID Guru</label>
              <input
                type="text"
                required
                value={form.teacherCode}
                onChange={(e) => setForm({ ...form, teacherCode: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Status Akaun</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as 'Aktif' | 'Tidak Aktif' })
                }
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
              >
                <option value="Aktif">Aktif</option>
                <option value="Tidak Aktif">Tidak Aktif</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#293B34]">Nama Penuh Guru</label>
            <input
              type="text"
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Emel</label>
              <input
                type="email"
                required
                value={form.emel}
                onChange={(e) => setForm({ ...form, emel: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Nombor Telefon</label>
              <input
                type="text"
                required
                value={form.noTelefon}
                onChange={(e) => setForm({ ...form, noTelefon: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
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
              {editingId ? 'Simpan Perubahan' : 'Tambah Guru'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Detail Modal */}
      <Modal
        open={Boolean(viewingTeacher)}
        onClose={() => setViewingTeacher(null)}
        title="Profil Guru Tasmik"
        subtitle={viewingTeacher?.teacherCode}
      >
        {viewingTeacher && (
          <div className="space-y-4 text-xs">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0B3B2E]">
                {viewingTeacher.nama}
              </h3>
              <p className="text-[#5B7068]">
                {viewingTeacher.emel} · {viewingTeacher.noTelefon}
              </p>
            </div>
            <div className="border-t border-[#E6ECE9] pt-3">
              <span className="font-semibold text-[#0B3B2E]">
                Senarai Murid Seliaan ({students.filter((s) => s.teacherId === viewingTeacher.id).length})
              </span>
              <ul className="mt-2 max-h-56 divide-y divide-[#EDF2EF] overflow-y-auto rounded-lg border border-[#E5ECE8]">
                {students
                  .filter((s) => s.teacherId === viewingTeacher.id)
                  .map((s) => (
                    <li key={s.id} className="flex items-center justify-between px-3 py-2">
                      <span className="font-medium text-[#111C18]">{s.nama}</span>
                      <span className="text-[#5B7068]">
                        {classes.find((c) => c.id === s.classId)?.namaKelas || '-'}
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setViewingTeacher(null)}
                className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingTeacher)}
        onClose={() => setDeletingTeacher(null)}
        onConfirm={() => deletingTeacher && deleteTeacher(deletingTeacher.id)}
        title="Padam Akaun Guru?"
        description={`Adakah anda pasti mahu memadam rekod guru "${deletingTeacher?.nama}"?`}
      />
    </div>
  );
}
