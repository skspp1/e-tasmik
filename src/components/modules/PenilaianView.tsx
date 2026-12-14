import React, { useMemo, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { CheckCircle2, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { Assessment, AssessmentGrade, Role } from '../../types/tasmik';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { Pagination } from '../ui/Pagination';
import { AssessmentGradeText } from '../ui/StatusText';

interface AssessmentFormState {
  tarikh: string;
  studentId: string;
  teacherId: string;
  kelancaran: AssessmentGrade;
  tajwid: AssessmentGrade;
  makhraj: AssessmentGrade;
  sebutan: AssessmentGrade;
  kefasihan: AssessmentGrade;
  catatanGuru: string;
  disahkanOlehGuru: boolean;
}

const GRADE_SCORE: Record<AssessmentGrade, number> = {
  [AssessmentGrade.CEMERLANG]: 4,
  [AssessmentGrade.BAIK]: 3,
  [AssessmentGrade.MEMUASKAN]: 2,
  [AssessmentGrade.PERLU_BIMBINGAN]: 1,
};

export function PenilaianView() {
  const {
    currentUser,
    assessments,
    students,
    teachers,
    classes,
    addAssessment,
    updateAssessment,
    deleteAssessment,
  } = useTasmik();

  const [search, setSearch] = useState('');
  const [selectedStudentPreviewId, setSelectedStudentPreviewId] = useState<string>('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [viewingItem, setViewingItem] = useState<Assessment | null>(null);
  const [deletingItem, setDeletingItem] = useState<Assessment | null>(null);

  const role = currentUser?.role || Role.STUDENT;

  const assignableStudents = useMemo(() => {
    if (role === Role.ADMIN) return students;
    if (role === Role.TEACHER) {
      return students.filter((s) => s.teacherId === currentUser?.linkedEntityId);
    }
    return students.filter((s) => s.id === currentUser?.linkedEntityId);
  }, [students, role, currentUser]);

  const scopedAssessments = useMemo(() => {
    const sorted = [...assessments].sort((a, b) => b.tarikh.localeCompare(a.tarikh));
    if (role === Role.ADMIN) return sorted;
    if (role === Role.TEACHER) {
      return sorted.filter((a) => a.teacherId === currentUser?.linkedEntityId);
    }
    return sorted.filter((a) => a.studentId === currentUser?.linkedEntityId);
  }, [assessments, role, currentUser]);

  const [form, setForm] = useState<AssessmentFormState>({
    tarikh: new Date().toISOString().slice(0, 10),
    studentId: assignableStudents[0]?.id || '',
    teacherId: currentUser?.linkedEntityId || teachers[0]?.id || '',
    kelancaran: AssessmentGrade.BAIK,
    tajwid: AssessmentGrade.BAIK,
    makhraj: AssessmentGrade.BAIK,
    sebutan: AssessmentGrade.BAIK,
    kefasihan: AssessmentGrade.BAIK,
    catatanGuru: '',
    disahkanOlehGuru: true,
  });

  const openAddModal = () => {
    const firstStd = assignableStudents[0];
    setEditingId(null);
    setFormError(null);
    setForm({
      tarikh: new Date().toISOString().slice(0, 10),
      studentId: firstStd?.id || '',
      teacherId:
        role === Role.TEACHER
          ? currentUser?.linkedEntityId || ''
          : firstStd?.teacherId || teachers[0]?.id || '',
      kelancaran: AssessmentGrade.BAIK,
      tajwid: AssessmentGrade.BAIK,
      makhraj: AssessmentGrade.BAIK,
      sebutan: AssessmentGrade.BAIK,
      kefasihan: AssessmentGrade.BAIK,
      catatanGuru: '',
      disahkanOlehGuru: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (a: Assessment) => {
    setEditingId(a.id);
    setFormError(null);
    setForm({
      tarikh: a.tarikh,
      studentId: a.studentId,
      teacherId: a.teacherId,
      kelancaran: a.kelancaran,
      tajwid: a.tajwid,
      makhraj: a.makhraj,
      sebutan: a.sebutan,
      kefasihan: a.kefasihan,
      catatanGuru: a.catatanGuru,
      disahkanOlehGuru: a.disahkanOlehGuru,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.disahkanOlehGuru) {
      setFormError('Penilaian mesti disahkan secara rasmi oleh guru tasmik sebelum disimpan.');
      return;
    }
    if (!form.catatanGuru.trim()) {
      setFormError('Sila sertakan catatan guru bagi penilaian ini.');
      return;
    }
    const payload = {
      ...form,
      disahkanPada: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    if (editingId) {
      updateAssessment(editingId, payload);
    } else {
      addAssessment(payload);
    }
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedAssessments.filter((a) => {
      if (!q) return true;
      const sName = students.find((s) => s.id === a.studentId)?.nama.toLowerCase() || '';
      const tName = teachers.find((t) => t.id === a.teacherId)?.nama.toLowerCase() || '';
      return sName.includes(q) || tName.includes(q) || a.tarikh.includes(q);
    });
  }, [scopedAssessments, students, teachers, search]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  // Visual radar preview for selected student
  const previewStudent =
    students.find((s) => s.id === selectedStudentPreviewId) || assignableStudents[0];
  const latestPreviewAssessment = useMemo(() => {
    if (!previewStudent) return null;
    return scopedAssessments.find((a) => a.studentId === previewStudent.id) || null;
  }, [scopedAssessments, previewStudent]);

  const radarData = useMemo(() => {
    if (!latestPreviewAssessment) return [];
    return [
      { aspek: 'Kelancaran', skor: GRADE_SCORE[latestPreviewAssessment.kelancaran] },
      { aspek: 'Tajwid', skor: GRADE_SCORE[latestPreviewAssessment.tajwid] },
      { aspek: 'Makhraj', skor: GRADE_SCORE[latestPreviewAssessment.makhraj] },
      { aspek: 'Sebutan', skor: GRADE_SCORE[latestPreviewAssessment.sebutan] },
      { aspek: 'Kefasihan', skor: GRADE_SCORE[latestPreviewAssessment.kefasihan] },
    ];
  }, [latestPreviewAssessment]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
            {role === Role.STUDENT ? 'Penilaian Bacaan Guru' : 'Modul Penilaian Bacaan al-Quran'}
          </h1>
          <p className="mt-1 text-sm text-[#52665E]">
            Penilaian 5 aspek bacaan yang direkod dan disahkan secara manual oleh guru tasmik.
          </p>
        </div>
        {role !== Role.STUDENT && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4 text-[#E6C567]" />
            <span>Rekod Penilaian Baharu</span>
          </button>
        )}
      </div>

      {/* Explicit policy notice per Section G */}
      <div className="rounded-xl border border-[#DCE5E0] bg-[#FBFDFC] px-5 py-3 text-xs text-[#3F534B]">
        <span className="font-semibold text-[#0B3B2E]">Nota Pengesahan Manual: </span>
        Semua penilaian kelancaran, tajwid, makhraj, sebutan dan kefasihan disemak dan disahkan terus oleh guru tasmik semasa sesi bacaan bersemuka.
      </div>

      {/* Visual Radar Profile */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
              Profil Penilaian Visual Murid
            </h2>
          </div>
          {role !== Role.STUDENT && (
            <div className="mt-3">
              <select
                value={previewStudent?.id || ''}
                onChange={(e) => setSelectedStudentPreviewId(e.target.value)}
                aria-label="Pilih murid untuk paparan visual"
                className="w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#111C18] outline-none focus:border-[#0B3B2E]"
              >
                {assignableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({classes.find((c) => c.id === s.classId)?.namaKelas})
                  </option>
                ))}
              </select>
            </div>
          )}

          {latestPreviewAssessment ? (
            <div className="mt-4">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#DCE5E0" />
                    <PolarAngleAxis dataKey="aspek" tick={{ fontSize: 11, fill: '#0B3B2E' }} />
                    <PolarRadiusAxis domain={[0, 4]} tickCount={5} tick={{ fontSize: 9 }} />
                    <Radar
                      name="Tahap"
                      dataKey="skor"
                      stroke="#0B3B2E"
                      fill="#C59B27"
                      fillOpacity={0.35}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 border-t border-[#EDF2EF] pt-3 text-xs text-[#52665E]">
                Disahkan pada <span className="font-mono">{latestPreviewAssessment.disahkanPada}</span>{' '}
                oleh {teachers.find((t) => t.id === latestPreviewAssessment.teacherId)?.nama || '-'}
              </div>
            </div>
          ) : (
            <div className="py-16 text-center text-xs text-[#60756D]">
              Belum ada rekod penilaian disahkan untuk murid ini.
            </div>
          )}
        </div>

        {/* Assessment Records Table */}
        <div className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white lg:col-span-7">
          <div className="flex flex-col gap-3 border-b border-[#E5ECE8] p-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
              Senarai Penilaian Bacaan
            </h2>
            {role !== Role.STUDENT && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B8077]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari nama murid atau tarikh..."
                  className="w-full rounded-lg border border-[#D4DFD9] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#0B3B2E]"
                />
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5ECE8] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                  <th className="px-4 py-3 whitespace-nowrap">Tarikh</th>
                  <th className="px-4 py-3">Murid</th>
                  <th className="px-4 py-3">Kelancaran</th>
                  <th className="px-4 py-3">Tajwid</th>
                  <th className="px-4 py-3">Makhraj</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EF] text-xs">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-[#5B7068]">
                      Tiada rekod penilaian dijumpai.
                    </td>
                  </tr>
                ) : (
                  paginated.map((a) => {
                    const std = students.find((s) => s.id === a.studentId);
                    return (
                      <tr key={a.id} className="hover:bg-[#F9FBFA]">
                        <td className="px-4 py-3 font-mono text-[#465B53] tabular-nums whitespace-nowrap">
                          {a.tarikh}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#111C18]">
                          {std?.nama || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <AssessmentGradeText grade={a.kelancaran} />
                        </td>
                        <td className="px-4 py-3">
                          <AssessmentGradeText grade={a.tajwid} />
                        </td>
                        <td className="px-4 py-3">
                          <AssessmentGradeText grade={a.makhraj} />
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setViewingItem(a)}
                              title="Lihat 5 Aspek"
                              className="rounded-lg p-1.5 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            {role !== Role.STUDENT && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(a)}
                                  title="Kemas Kini"
                                  className="rounded-lg p-1.5 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingItem(a)}
                                  title="Padam"
                                  className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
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
      </div>

      {/* Add / Edit Assessment Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Kemas Kini Penilaian Bacaan' : 'Rekod Penilaian 5 Aspek Bacaan'}
        subtitle="Nilai dan sahkan penguasaan murid berdasarkan semakan guru."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Tarikh Penilaian</label>
              <input
                type="date"
                required
                value={form.tarikh}
                onChange={(e) => setForm({ ...form, tarikh: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Murid</label>
              <select
                required
                value={form.studentId}
                onChange={(e) => {
                  const s = students.find((item) => item.id === e.target.value);
                  setForm({
                    ...form,
                    studentId: e.target.value,
                    teacherId:
                      role === Role.TEACHER
                        ? currentUser?.linkedEntityId || form.teacherId
                        : s?.teacherId || form.teacherId,
                  });
                }}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
              >
                {assignableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Guru Pengesah</label>
              <select
                required
                disabled={role === Role.TEACHER}
                value={form.teacherId}
                onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E] disabled:bg-[#F5F8F6]"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                ['kelancaran', '1. Kelancaran bacaan'],
                ['tajwid', '2. Ketepatan tajwid'],
                ['makhraj', '3. Makhraj huruf'],
                ['sebutan', '4. Sebutan huruf'],
                ['kefasihan', '5. Kefasihan bacaan'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs font-semibold text-[#293B34]">{label}</label>
                <select
                  value={form[field]}
                  onChange={(e) =>
                    setForm({ ...form, [field]: e.target.value as AssessmentGrade })
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
                >
                  {Object.values(AssessmentGrade).map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#293B34]">Catatan Guru</label>
            <textarea
              rows={3}
              required
              value={form.catatanGuru}
              onChange={(e) => setForm({ ...form, catatanGuru: e.target.value })}
              placeholder="Masukkan ulasan kekuatan dan penambahbaikan bacaan murid..."
              className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
            />
          </div>

          <label className="flex items-center gap-2 rounded-lg border border-[#DCE5E0] bg-[#F8FAF9] p-3 text-xs font-medium text-[#0B3B2E]">
            <input
              type="checkbox"
              checked={form.disahkanOlehGuru}
              onChange={(e) => setForm({ ...form, disahkanOlehGuru: e.target.checked })}
              className="h-4 w-4 accent-[#0B3B2E]"
            />
            <span>Saya mengesahkan penilaian bacaan ini dibuat berdasarkan semakan guru.</span>
          </label>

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
              {editingId ? 'Simpan Perubahan' : 'Sahkan & Simpan Penilaian'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Detail Modal */}
      <Modal
        open={Boolean(viewingItem)}
        onClose={() => setViewingItem(null)}
        title="Keputusan Penilaian 5 Aspek"
        subtitle={viewingItem?.tarikh}
      >
        {viewingItem && (
          <div className="space-y-4 text-xs">
            <div>
              <h3 className="font-display text-base font-bold text-[#0B3B2E]">
                {students.find((s) => s.id === viewingItem.studentId)?.nama || '-'}
              </h3>
              <p className="text-[#5B7068]">
                Disahkan oleh: {teachers.find((t) => t.id === viewingItem.teacherId)?.nama || '-'} ·{' '}
                {viewingItem.disahkanPada}
              </p>
            </div>
            <div className="divide-y divide-[#EDF2EF] rounded-lg border border-[#E5ECE8]">
              <div className="flex justify-between px-4 py-2.5">
                <span>1. Kelancaran bacaan</span>
                <AssessmentGradeText grade={viewingItem.kelancaran} />
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span>2. Ketepatan tajwid</span>
                <AssessmentGradeText grade={viewingItem.tajwid} />
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span>3. Makhraj huruf</span>
                <AssessmentGradeText grade={viewingItem.makhraj} />
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span>4. Sebutan huruf</span>
                <AssessmentGradeText grade={viewingItem.sebutan} />
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span>5. Kefasihan bacaan</span>
                <AssessmentGradeText grade={viewingItem.kefasihan} />
              </div>
            </div>
            <div className="rounded-lg border border-[#E5ECE8] bg-[#F8FAF9] p-3 text-sm text-[#243730]">
              <span className="font-semibold text-[#0B3B2E]">Catatan Guru: </span>
              {viewingItem.catatanGuru}
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#156C47]">
                <CheckCircle2 className="h-4 w-4" />
                Disahkan oleh Guru Tasmik
              </span>
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={() => deletingItem && deleteAssessment(deletingItem.id)}
        title="Padam Rekod Penilaian?"
        description="Adakah anda pasti mahu memadam rekod penilaian bacaan ini?"
      />
    </div>
  );
}
