import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye,
  FileSpreadsheet,
  FileText,
  History,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { getSurahById, QURAN_SURAHS } from '../../data/quranSurahs';
import {
  formatStudentStageText,
  IQRA_LEVELS,
  JUZUK_NUMBERS,
  PRIMARY_YEAR_LEVELS,
  ReadingCategory,
  Role,
  Student,
} from '../../types/tasmik';
import { exportToExcel, exportToPDF } from '../../utils/exportReports';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { Pagination } from '../ui/Pagination';
import { AssessmentGradeText, GeneralStatusText } from '../ui/StatusText';

interface StudentFormState {
  studentCode: string;
  nama: string;
  noPengenalan: string;
  tahunTingkatan: string;
  classId: string;
  teacherId: string;
  tahapBacaan: ReadingCategory;
  iqraSemasa: number;
  mukaSuratSemasa: number;
  juzukSemasa: number;
  surahSemasaId: number;
  ayatSemasa: number;
  status: 'Aktif' | 'Perlu Bimbingan' | 'Tidak Aktif';
}

const EMPTY_FORM: StudentFormState = {
  studentCode: '',
  nama: '',
  noPengenalan: '',
  tahunTingkatan: 'Tahun 1',
  classId: '',
  teacherId: '',
  tahapBacaan: 'Iqra',
  iqraSemasa: 1,
  mukaSuratSemasa: 1,
  juzukSemasa: 1,
  surahSemasaId: 1,
  ayatSemasa: 1,
  status: 'Aktif',
};

export function MuridView() {
  const {
    currentUser,
    students,
    teachers,
    classes,
    assessments,
    addStudent,
    updateStudent,
    deleteStudent,
    notify,
  } = useTasmik();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [filterKelas, setFilterKelas] = useState('all');
  const [filterGuru, setFilterGuru] = useState('all');
  const [filterTahap, setFilterTahap] = useState<'all' | ReadingCategory>('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<StudentFormState>(EMPTY_FORM);

  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  const role = currentUser?.role || Role.STUDENT;
  const isAdmin = role === Role.ADMIN;

  const scopedStudents = useMemo(() => {
    if (role === Role.ADMIN) return students;
    if (role === Role.TEACHER) {
      return students.filter((s) => s.teacherId === currentUser?.linkedEntityId);
    }
    return students.filter((s) => s.id === currentUser?.linkedEntityId);
  }, [students, role, currentUser]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedStudents.filter((s) => {
      if (filterKelas !== 'all' && s.classId !== filterKelas) return false;
      if (filterGuru !== 'all' && s.teacherId !== filterGuru) return false;
      if (filterTahap !== 'all' && (s.tahapBacaan || 'Al-Quran') !== filterTahap) return false;
      if (filterStatus !== 'all' && s.status !== filterStatus) return false;
      if (q) {
        return (
          s.nama.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          s.noPengenalan.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [scopedStudents, search, filterKelas, filterGuru, filterTahap, filterStatus]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const openAddModal = () => {
    const nextNum = String(students.length + 1).padStart(3, '0');
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      studentCode: `MRD-${nextNum}`,
      classId: classes[0]?.id || '',
      teacherId: teachers[0]?.id || '',
      tahunTingkatan: classes[0]?.tahunTingkatan || 'Tahun 1',
    });
    setModalOpen(true);
  };

  const openEditModal = (s: Student) => {
    setEditingId(s.id);
    setForm({
      studentCode: s.studentCode,
      nama: s.nama,
      noPengenalan: s.noPengenalan,
      tahunTingkatan: s.tahunTingkatan,
      classId: s.classId,
      teacherId: s.teacherId,
      tahapBacaan: s.tahapBacaan || 'Al-Quran',
      iqraSemasa: s.iqraSemasa || 1,
      mukaSuratSemasa: s.mukaSuratSemasa || 1,
      juzukSemasa: s.juzukSemasa || 1,
      surahSemasaId: s.surahSemasaId || 1,
      ayatSemasa: s.ayatSemasa || 1,
      status: s.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.studentCode.trim()) return;
    if (editingId) {
      updateStudent(editingId, form);
    } else {
      addStudent(form);
    }
    setModalOpen(false);
  };

  const handleExportPDF = () => {
    exportToPDF({
      title: 'Senarai Murid Tasmik (Iqra & Al-Quran)',
      subtitle: `Jumlah Murid: ${filtered.length} orang`,
      columns: ['ID Murid', 'Nama Penuh', 'Tahun', 'Kelas', 'Guru Tasmik', 'Tahap Bacaan', 'Status'],
      rows: filtered.map((s) => {
        const surah = getSurahById(s.surahSemasaId);
        const stage = formatStudentStageText(s, surah.nama);
        return [
          s.studentCode,
          s.nama,
          s.tahunTingkatan,
          classes.find((c) => c.id === s.classId)?.namaKelas || '-',
          teachers.find((t) => t.id === s.teacherId)?.nama || '-',
          `${stage.primary} (${stage.secondary})`,
          s.status,
        ];
      }),
      filename: 'senarai-murid-etasmiq.pdf',
    });
    notify('Fail PDF senarai murid berjaya dimuat turun.');
  };

  const handleExportExcel = () => {
    exportToExcel({
      sheetName: 'Senarai Murid',
      title: 'Senarai Murid Tasmik Sekolah Rendah',
      headers: [
        'ID Murid',
        'Nama Penuh',
        'No. Pengenalan / Daftar',
        'Tahun',
        'Kelas',
        'Guru Tasmik',
        'Kategori Bacaan',
        "Iqra' (1-6)",
        'Juzuk (1-30)',
        'Muka Surat',
        'Surah Semasa',
        'Ayat Semasa',
        'Status Murid',
      ],
      rows: filtered.map((s) => {
        const cat = s.tahapBacaan || 'Al-Quran';
        return [
          s.studentCode,
          s.nama,
          s.noPengenalan,
          s.tahunTingkatan,
          classes.find((c) => c.id === s.classId)?.namaKelas || '-',
          teachers.find((t) => t.id === s.teacherId)?.nama || '-',
          cat,
          cat === 'Iqra' ? s.iqraSemasa || 1 : '-',
          cat === 'Al-Quran' ? s.juzukSemasa : '-',
          s.mukaSuratSemasa || 1,
          cat === 'Al-Quran' ? getSurahById(s.surahSemasaId).nama : '-',
          cat === 'Al-Quran' ? s.ayatSemasa : '-',
          s.status,
        ];
      }),
      filename: 'senarai-murid-etasmiq.xlsx',
    });
    notify('Fail Excel senarai murid berjaya dimuat turun.');
  };

  const viewingAssessment = viewingStudent
    ? assessments
        .filter((a) => a.studentId === viewingStudent.id)
        .sort((a, b) => b.tarikh.localeCompare(a.tarikh))[0]
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
            {role === Role.STUDENT
              ? 'Profil Murid Saya'
              : role === Role.TEACHER
              ? 'Senarai Murid Di Bawah Seliaan'
              : 'Pengurusan Murid & Tahap Bacaan'}
          </h1>
          <p className="mt-1 text-sm text-[#52665E]">
            {role === Role.STUDENT
              ? 'Maklumat pendaftaran serta tahap bacaan Iqra atau Al-Quran anda.'
              : 'Urus pendaftaran murid sekolah rendah, pilihan Iqra (1–6) atau Juzuk (1–30 & muka surat), kelas dan agihan guru.'}
          </p>
        </div>

        {role !== Role.STUDENT && (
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
                <span>Tambah Murid</span>
              </button>
            )}
          </div>
        )}
      </div>

      {role !== Role.STUDENT && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#DCE5E0] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8077]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari ID murid, nama penuh atau no. pengenalan..."
              className="w-full rounded-lg border border-[#D4DFD9] bg-white py-2 pl-9 pr-3 text-xs text-[#111C18] outline-none focus:border-[#0B3B2E]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterTahap}
              onChange={(e) => {
                setFilterTahap(e.target.value as 'all' | ReadingCategory);
                setPage(1);
              }}
              aria-label="Tapis kategori bacaan"
              className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
            >
              <option value="all">Semua Tahap (Iqra &amp; Al-Quran)</option>
              <option value="Iqra">Iqra&apos; (1–6)</option>
              <option value="Al-Quran">Al-Quran (Juzuk 1–30)</option>
            </select>

            <select
              value={filterKelas}
              onChange={(e) => {
                setFilterKelas(e.target.value);
                setPage(1);
              }}
              aria-label="Tapis kelas"
              className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
            >
              <option value="all">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.namaKelas}
                </option>
              ))}
            </select>

            {isAdmin && (
              <select
                value={filterGuru}
                onChange={(e) => {
                  setFilterGuru(e.target.value);
                  setPage(1);
                }}
                aria-label="Tapis guru tasmik"
                className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
              >
                <option value="all">Semua Guru Tasmik</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nama}
                  </option>
                ))}
              </select>
            )}

            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Tapis status"
              className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
            >
              <option value="all">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Perlu Bimbingan">Perlu Bimbingan</option>
              <option value="Tidak Aktif">Tidak Aktif</option>
            </select>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5ECE8] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                <th className="px-5 py-3.5 whitespace-nowrap">ID Murid</th>
                <th className="px-4 py-3.5">Nama Penuh</th>
                <th className="px-4 py-3.5 whitespace-nowrap">No. Pengenalan</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Kelas &amp; Tahun</th>
                <th className="px-4 py-3.5">Guru Tasmik</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Tahap / Bacaan Semasa</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right whitespace-nowrap">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF] text-xs">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-[#5B7068]">
                    Tiada rekod murid dijumpai.
                    {isAdmin && students.length === 0 && ' Klik "Tambah Murid" untuk memulakan pendaftaran Sesi 2027.'}
                  </td>
                </tr>
              ) : (
                paginated.map((s) => {
                  const cls = classes.find((c) => c.id === s.classId);
                  const tch = teachers.find((t) => t.id === s.teacherId);
                  const surah = getSurahById(s.surahSemasaId);
                  const stage = formatStudentStageText(s, surah.nama);
                  return (
                    <tr key={s.id} className="hover:bg-[#F9FBFA]">
                      <td className="px-5 py-3.5 font-mono font-medium text-[#0B3B2E] whitespace-nowrap">
                        {s.studentCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#111C18]">{s.nama}</div>
                        <div className="text-[11px] text-[#60756D]">
                          {s.isDemo ? 'Data Contoh' : `Didaftar oleh ${s.createdBy}`}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#465B53] whitespace-nowrap">
                        {s.noPengenalan || '-'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-medium text-[#111C18]">{cls?.namaKelas || 'Belum diagih'}</div>
                        <div className="text-[11px] text-[#60756D]">{s.tahunTingkatan}</div>
                      </td>
                      <td className="px-4 py-3.5 text-[#3F534B]">{tch?.nama || 'Belum diagih'}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-semibold text-[#0B3B2E]">{stage.primary}</div>
                        <div className="font-mono text-[11px] text-[#60756D]">{stage.secondary}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <GeneralStatusText status={s.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/sejarah-tasmik/${s.id}`)}
                            title="Lihat Sejarah Tasmik"
                            className="rounded-lg p-2 text-[#9A7417] hover:bg-[#FBF7EA]"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewingStudent(s)}
                            title="Lihat Profil & Penilaian"
                            className="rounded-lg p-2 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(s)}
                                title="Kemas Kini / Agih Guru"
                                className="rounded-lg p-2 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingStudent(s)}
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

      {/* Add / Edit Student Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Kemas Kini Murid & Tahap Bacaan' : 'Daftar Murid Baharu'}
        subtitle="Pilih kategori bacaan murid (Iqra 1–6 atau Al-Quran Juzuk 1–30 & muka surat)."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">ID Murid</label>
              <input
                type="text"
                required
                value={form.studentCode}
                onChange={(e) => setForm({ ...form, studentCode: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">
                No. Pengenalan / Daftar
              </label>
              <input
                type="text"
                value={form.noPengenalan}
                onChange={(e) => setForm({ ...form, noPengenalan: e.target.value })}
                placeholder="Contoh: 200514-01-5102"
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#293B34]">Nama Penuh Murid</label>
            <input
              type="text"
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Tahun</label>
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
              <label className="block text-xs font-semibold text-[#293B34]">Kelas</label>
              <select
                value={form.classId}
                onChange={(e) => {
                  const cls = classes.find((c) => c.id === e.target.value);
                  setForm({
                    ...form,
                    classId: e.target.value,
                    tahunTingkatan: cls?.tahunTingkatan || form.tahunTingkatan,
                  });
                }}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
              >
                <option value="">Belum diagih</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.namaKelas}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Guru Tasmik</label>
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
          </div>

          {/* Pilihan Tahap Bacaan Murid: Iqra (1-6) atau Al-Quran (Juzuk 1-30, Muka Surat) */}
          <div className="rounded-xl border border-[#DCE5E0] bg-[#F8FAF9] p-4 space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs font-semibold text-[#0B3B2E]">
                Pilihan Tahap Bacaan Murid
              </span>
              <div className="inline-flex rounded-lg border border-[#D4DFD9] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, tahapBacaan: 'Iqra' })}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    form.tahapBacaan === 'Iqra'
                      ? 'bg-[#0B3B2E] text-white'
                      : 'text-[#4B6058] hover:text-[#0B3B2E]'
                  }`}
                >
                  Iqra&apos; (1–6)
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, tahapBacaan: 'Al-Quran' })}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    form.tahapBacaan === 'Al-Quran'
                      ? 'bg-[#0B3B2E] text-white'
                      : 'text-[#4B6058] hover:text-[#0B3B2E]'
                  }`}
                >
                  Al-Quran (Juzuk 1–30)
                </button>
              </div>
            </div>

            {form.tahapBacaan === 'Iqra' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#293B34]">
                    Tahap Iqra&apos; (1–6)
                  </label>
                  <select
                    value={form.iqraSemasa}
                    onChange={(e) => setForm({ ...form, iqraSemasa: Number(e.target.value) })}
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
                  >
                    {IQRA_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Iqra&apos; {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#293B34]">
                    Muka Surat Semasa
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.mukaSuratSemasa}
                    onChange={(e) =>
                      setForm({ ...form, mukaSuratSemasa: Math.max(1, Number(e.target.value)) })
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#293B34]">Status Murid</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as 'Aktif' | 'Perlu Bimbingan' | 'Tidak Aktif',
                      })
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Perlu Bimbingan">Perlu Bimbingan</option>
                    <option value="Tidak Aktif">Tidak Aktif</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#293B34]">
                    Juzuk (1–30)
                  </label>
                  <select
                    value={form.juzukSemasa}
                    onChange={(e) => setForm({ ...form, juzukSemasa: Number(e.target.value) })}
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
                  >
                    {JUZUK_NUMBERS.map((j) => (
                      <option key={j} value={j}>
                        Juzuk {j}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#293B34]">
                    Muka Surat
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={form.mukaSuratSemasa}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        mukaSuratSemasa: Math.min(604, Math.max(1, Number(e.target.value))),
                      })
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-[#293B34]">Surah Semasa</label>
                  <select
                    value={form.surahSemasaId}
                    onChange={(e) => {
                      const sId = Number(e.target.value);
                      const info = getSurahById(sId);
                      setForm({
                        ...form,
                        surahSemasaId: sId,
                        juzukSemasa: info.juzukUtama,
                      });
                    }}
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
                  >
                    {QURAN_SURAHS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id}. {s.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#293B34]">Ayat</label>
                  <input
                    type="number"
                    min={1}
                    max={getSurahById(form.surahSemasaId).jumlahAyat}
                    value={form.ayatSemasa}
                    onChange={(e) =>
                      setForm({ ...form, ayatSemasa: Math.max(1, Number(e.target.value)) })
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-[#293B34]">Status Murid</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as 'Aktif' | 'Perlu Bimbingan' | 'Tidak Aktif',
                      })
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Perlu Bimbingan">Perlu Bimbingan</option>
                    <option value="Tidak Aktif">Tidak Aktif</option>
                  </select>
                </div>
              </div>
            )}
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
              {editingId ? 'Simpan Perubahan' : 'Tambah Murid'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Student Profile + Visual Assessment Modal */}
      <Modal
        open={Boolean(viewingStudent)}
        onClose={() => setViewingStudent(null)}
        title="Profil & Penilaian Murid"
        subtitle={viewingStudent?.studentCode}
        maxWidthClass="max-w-xl"
      >
        {viewingStudent && (() => {
          const stage = formatStudentStageText(
            viewingStudent,
            getSurahById(viewingStudent.surahSemasaId).nama
          );
          return (
            <div className="space-y-4 text-xs">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B3B2E]">
                  {viewingStudent.nama}
                </h3>
                <p className="text-[#5B7068]">
                  No. Pengenalan: <span className="font-mono">{viewingStudent.noPengenalan || '-'}</span> ·{' '}
                  {viewingStudent.tahunTingkatan}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-y border-[#E6ECE9] py-4">
                <div>
                  <span className="text-[#5B7068]">Kelas</span>
                  <p className="mt-0.5 font-semibold text-[#111C18]">
                    {classes.find((c) => c.id === viewingStudent.classId)?.namaKelas || 'Belum diagih'}
                  </p>
                </div>
                <div>
                  <span className="text-[#5B7068]">Guru Tasmik</span>
                  <p className="mt-0.5 font-semibold text-[#111C18]">
                    {teachers.find((t) => t.id === viewingStudent.teacherId)?.nama || 'Belum diagih'}
                  </p>
                </div>
                <div>
                  <span className="text-[#5B7068]">Tahap Bacaan Semasa</span>
                  <p className="mt-0.5 font-semibold text-[#0B3B2E]">
                    {stage.primary} · {stage.secondary}
                  </p>
                </div>
                <div>
                  <span className="text-[#5B7068]">Status</span>
                  <div className="mt-0.5">
                    <GeneralStatusText status={viewingStudent.status} />
                  </div>
                </div>
              </div>

              <div>
                <span className="font-semibold text-[#0B3B2E]">Keputusan Penilaian Guru Terkini</span>
                {viewingAssessment ? (
                  <div className="mt-2 divide-y divide-[#EDF2EF] rounded-lg border border-[#E5ECE8]">
                    <div className="flex justify-between px-3.5 py-2">
                      <span>Kelancaran bacaan</span>
                      <AssessmentGradeText grade={viewingAssessment.kelancaran} />
                    </div>
                    <div className="flex justify-between px-3.5 py-2">
                      <span>Ketepatan tajwid</span>
                      <AssessmentGradeText grade={viewingAssessment.tajwid} />
                    </div>
                    <div className="flex justify-between px-3.5 py-2">
                      <span>Makhraj huruf</span>
                      <AssessmentGradeText grade={viewingAssessment.makhraj} />
                    </div>
                    <div className="flex justify-between px-3.5 py-2">
                      <span>Sebutan huruf</span>
                      <AssessmentGradeText grade={viewingAssessment.sebutan} />
                    </div>
                    <div className="flex justify-between px-3.5 py-2">
                      <span>Kefasihan bacaan</span>
                      <AssessmentGradeText grade={viewingAssessment.kefasihan} />
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-[#60756D]">Belum ada penilaian disahkan oleh guru.</p>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewingStudent(null)}
                  className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A]"
                >
                  Tutup
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingStudent)}
        onClose={() => setDeletingStudent(null)}
        onConfirm={() => deletingStudent && deleteStudent(deletingStudent.id)}
        title="Padam Rekod Murid?"
        description={`Adakah anda pasti mahu memadam rekod murid "${deletingStudent?.nama}"? Rekod tasmik dan penilaian yang berkaitan akan turut dipadamkan.`}
      />
    </div>
  );
}
