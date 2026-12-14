import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  History,
  Printer,
  Save,
  UserCheck,
  X,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { getSurahById, QURAN_SURAHS } from '../../data/quranSurahs';
import {
  AssessmentGrade,
  formatReadingProgressText,
  formatStudentStageText,
  IQRA_LEVELS,
  JUZUK_NUMBERS,
  ReadingCategory,
  ReadingType,
  Role,
  TasmiqAssessmentsDetail,
  TasmiqReadingStatus,
  TasmiqRecord,
} from '../../types/tasmik';
import { Modal } from '../ui/Modal';
import { AssessmentGradeText, TasmikStatusText } from '../ui/StatusText';

interface BorangTasmikDigitalProps {
  editingRecord: TasmiqRecord | null;
  initialStudentId?: string;
  onCancel: () => void;
  onSaved: () => void;
  onViewHistory: (studentId: string) => void;
}

interface DigitalFormState {
  sessionDate: string;
  teacherId: string;
  classId: string;
  studentId: string;
  readingCategory: ReadingCategory;
  iqraLevel: number;
  juzukNumber: number;
  pageStart: number;
  pageEnd: number;
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  readingType: ReadingType;
  assessments: TasmiqAssessmentsDetail;
  status: TasmiqReadingStatus;
  teacherNotes: string;
  sessionId: string;
}

const ASSESSMENT_ASPECTS: {
  key: keyof TasmiqAssessmentsDetail;
  label: string;
  hint: string;
}[] = [
  { key: 'fluency', label: '1. Kelancaran bacaan', hint: 'Kesinambungan bacaan tanpa tersekat-sekat' },
  { key: 'tajwid', label: '2. Ketepatan tajwid', hint: 'Hukum nun/mim mati, mad, qalqalah & ghunnah' },
  { key: 'makhraj', label: '3. Makhraj huruf', hint: 'Tempat keluar huruf hijaiyah dengan tepat' },
  { key: 'pronunciation', label: '4. Sebutan huruf', hint: 'Sifat huruf, baris fathah, kasrah & dhammah' },
  { key: 'fluencyQuality', label: '5. Kefasihan bacaan', hint: 'Tartil, waqaf & ibtida serta kejelasan suara' },
];

const GRADES = [
  AssessmentGrade.CEMERLANG,
  AssessmentGrade.BAIK,
  AssessmentGrade.MEMUASKAN,
  AssessmentGrade.PERLU_BIMBINGAN,
];

const DECISIONS = [
  {
    value: TasmiqReadingStatus.SELESAI_MENGUASAI,
    desc: 'Murid membaca dengan lancar dan menguasai bacaan.',
  },
  {
    value: TasmiqReadingStatus.SELESAI_PEMBETULAN,
    desc: 'Selesai bacaan dengan pembetulan ringan oleh guru.',
  },
  {
    value: TasmiqReadingStatus.PERLU_MENGULANG,
    desc: 'Perlu mengulang bahagian sama pada sesi berikutnya.',
  },
  {
    value: TasmiqReadingStatus.BELUM_SELESAI,
    desc: 'Sesi bacaan belum selesai dan bersambung.',
  },
];

export function BorangTasmikDigital({
  editingRecord,
  initialStudentId,
  onCancel,
  onSaved,
  onViewHistory,
}: BorangTasmikDigitalProps) {
  const {
    currentUser,
    students,
    teachers,
    classes,
    academicSessions,
    addTasmiqRecord,
    updateTasmiqRecord,
    notify,
  } = useTasmik();

  const role = currentUser?.role || Role.TEACHER;
  const activeSession = academicSessions.find((s) => s.aktif) || academicSessions[0];
  const loggedTeacherId =
    role === Role.TEACHER ? currentUser?.linkedEntityId || teachers[0]?.id || '' : '';

  const teacherScopedStudents = useMemo(() => {
    if (role === Role.TEACHER) {
      return students.filter((s) => s.teacherId === currentUser?.linkedEntityId);
    }
    return students;
  }, [students, role, currentUser]);

  const buildInitialForm = (): DigitalFormState => {
    if (editingRecord) {
      const cat: ReadingCategory = editingRecord.reading.readingCategory || 'Al-Quran';
      return {
        sessionDate: editingRecord.sessionDate,
        teacherId: editingRecord.teacherId,
        classId: editingRecord.classId,
        studentId: editingRecord.studentId,
        readingCategory: cat,
        iqraLevel: editingRecord.reading.iqraLevel || 1,
        juzukNumber:
          editingRecord.reading.juzukNumber ||
          getSurahById(editingRecord.reading.surahNumber).juzukUtama,
        pageStart: editingRecord.reading.pageStart || 1,
        pageEnd: editingRecord.reading.pageEnd || editingRecord.reading.pageStart || 1,
        surahNumber: editingRecord.reading.surahNumber || 1,
        startAyah: editingRecord.reading.startAyah || 1,
        endAyah: editingRecord.reading.endAyah || 7,
        readingType: editingRecord.reading.readingType,
        assessments: { ...editingRecord.assessments },
        status: editingRecord.status,
        teacherNotes: editingRecord.teacherNotes,
        sessionId: editingRecord.sessionId || activeSession?.id || 'ses-2027',
      };
    }

    const targetStudent =
      teacherScopedStudents.find((s) => s.id === initialStudentId) || teacherScopedStudents[0];
    const cat: ReadingCategory = targetStudent?.tahapBacaan || 'Iqra';
    const surah = getSurahById(targetStudent?.surahSemasaId || 1);
    const start = Math.min(targetStudent?.ayatSemasa || 1, surah.jumlahAyat);
    const msStart = targetStudent?.mukaSuratSemasa || 1;

    return {
      sessionDate: new Date().toISOString().slice(0, 10),
      teacherId:
        role === Role.TEACHER
          ? loggedTeacherId
          : targetStudent?.teacherId || teachers[0]?.id || '',
      classId: targetStudent?.classId || classes[0]?.id || '',
      studentId: targetStudent?.id || '',
      readingCategory: cat,
      iqraLevel: targetStudent?.iqraSemasa || 1,
      juzukNumber: targetStudent?.juzukSemasa || surah.juzukUtama || 1,
      pageStart: msStart,
      pageEnd: msStart,
      surahNumber: surah.id,
      startAyah: start,
      endAyah: Math.min(start + 6, surah.jumlahAyat),
      readingType: cat === 'Iqra' ? ReadingType.IQRA_BAHARU : ReadingType.TILAWAH,
      assessments: {
        fluency: AssessmentGrade.BAIK,
        tajwid: AssessmentGrade.BAIK,
        makhraj: AssessmentGrade.BAIK,
        pronunciation: AssessmentGrade.BAIK,
        fluencyQuality: AssessmentGrade.BAIK,
      },
      status: TasmiqReadingStatus.SELESAI_MENGUASAI,
      teacherNotes: '',
      sessionId: activeSession?.id || 'ses-2027',
    };
  };

  const [form, setForm] = useState<DigitalFormState>(buildInitialForm);
  const [syncStudent, setSyncStudent] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setForm(buildInitialForm());
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingRecord?.id, initialStudentId]);

  const studentOptions = useMemo(() => {
    if (!form.classId) return teacherScopedStudents;
    const byClass = teacherScopedStudents.filter((s) => s.classId === form.classId);
    return byClass.length > 0 ? byClass : teacherScopedStudents;
  }, [teacherScopedStudents, form.classId]);

  const classOptions = useMemo(() => {
    if (role !== Role.TEACHER) return classes;
    const clsIds = new Set(teacherScopedStudents.map((s) => s.classId));
    const filtered = classes.filter((c) => clsIds.has(c.id));
    return filtered.length > 0 ? filtered : classes;
  }, [role, classes, teacherScopedStudents]);

  const selectedSurah = getSurahById(form.surahNumber);
  const selectedStudent = students.find((s) => s.id === form.studentId);
  const selectedTeacher = teachers.find((t) => t.id === form.teacherId);
  const selectedClass = classes.find((c) => c.id === form.classId);

  const applyStudentDefaults = (std: (typeof students)[number], newClassId?: string) => {
    const cat: ReadingCategory = std.tahapBacaan || 'Iqra';
    const surah = getSurahById(std.surahSemasaId || 1);
    const start = Math.min(std.ayatSemasa || 1, surah.jumlahAyat);
    const ms = std.mukaSuratSemasa || 1;
    setForm((prev) => ({
      ...prev,
      classId: newClassId ?? std.classId,
      studentId: std.id,
      teacherId: role === Role.TEACHER ? loggedTeacherId : std.teacherId || prev.teacherId,
      readingCategory: cat,
      iqraLevel: std.iqraSemasa || 1,
      juzukNumber: std.juzukSemasa || surah.juzukUtama || 1,
      pageStart: ms,
      pageEnd: ms,
      surahNumber: surah.id,
      startAyah: start,
      endAyah: Math.min(start + 6, surah.jumlahAyat),
      readingType: cat === 'Iqra' ? ReadingType.IQRA_BAHARU : ReadingType.TILAWAH,
    }));
  };

  const handleClassChange = (newClassId: string) => {
    const firstInClass = teacherScopedStudents.find((s) => s.classId === newClassId);
    if (firstInClass && !editingRecord) {
      applyStudentDefaults(firstInClass, newClassId);
    } else {
      setForm((prev) => ({ ...prev, classId: newClassId }));
    }
  };

  const handleStudentChange = (studentId: string) => {
    const std = teacherScopedStudents.find((s) => s.id === studentId);
    if (!std) return;
    if (!editingRecord) {
      applyStudentDefaults(std);
    } else {
      setForm((prev) => ({
        ...prev,
        studentId: std.id,
        classId: std.classId,
      }));
    }
  };

  const handleCategoryChange = (cat: ReadingCategory) => {
    setForm((prev) => ({
      ...prev,
      readingCategory: cat,
      readingType: cat === 'Iqra' ? ReadingType.IQRA_BAHARU : ReadingType.TILAWAH,
    }));
    setErrors({});
  };

  const handleSurahChange = (surahId: number) => {
    const surah = getSurahById(surahId);
    setForm((prev) => ({
      ...prev,
      surahNumber: surah.id,
      juzukNumber: surah.juzukUtama,
      startAyah: 1,
      endAyah: Math.min(7, surah.jumlahAyat),
    }));
  };

  const validateForm = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!form.sessionDate) nextErrors.sessionDate = 'Tarikh sesi tasmik diperlukan.';
    if (!form.teacherId && teachers.length > 0) {
      nextErrors.teacherId = 'Sila pilih guru tasmik.';
    }
    if (!form.studentId) nextErrors.studentId = 'Sila pilih murid di bawah seliaan.';

    if (!Number.isInteger(form.pageStart) || form.pageStart < 1) {
      nextErrors.pageStart = 'Muka surat mula mestilah sekurang-kurangnya 1.';
    }
    if (!Number.isInteger(form.pageEnd) || form.pageEnd < form.pageStart) {
      nextErrors.pageEnd = 'Muka surat akhir tidak boleh kurang daripada muka surat mula.';
    }

    if (form.readingCategory === 'Al-Quran') {
      if (form.pageEnd > 604) {
        nextErrors.pageEnd = 'Muka surat mushaf Al-Quran tidak melebihi 604.';
      }
      if (!Number.isInteger(form.startAyah) || form.startAyah < 1) {
        nextErrors.startAyah = 'Nombor ayat mula mestilah sekurang-kurangnya 1.';
      } else if (form.startAyah > selectedSurah.jumlahAyat) {
        nextErrors.startAyah = `Surah ${selectedSurah.nama} hanya mempunyai ${selectedSurah.jumlahAyat} ayat.`;
      }
      if (!Number.isInteger(form.endAyah) || form.endAyah < form.startAyah) {
        nextErrors.endAyah = 'Nombor ayat akhir tidak boleh kurang daripada ayat mula.';
      } else if (form.endAyah > selectedSurah.jumlahAyat) {
        nextErrors.endAyah = `Nombor ayat akhir melebihi jumlah ayat Surah ${selectedSurah.nama} (${selectedSurah.jumlahAyat} ayat).`;
      }
    }

    if (!form.teacherNotes.trim()) {
      nextErrors.teacherNotes =
        'Sila isi catatan guru (teguran, kesalahan bacaan atau cadangan penambahbaikan).';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      notify('Sila semak dan lengkapkan semua medan wajib dengan sah.', 'error');
      return false;
    }
    return true;
  };

  const handlePreSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      setConfirmOpen(true);
    }
  };

  const buildReadingPayload = () => {
    if (form.readingCategory === 'Iqra') {
      return {
        readingCategory: 'Iqra' as const,
        iqraLevel: form.iqraLevel,
        pageStart: form.pageStart,
        pageEnd: form.pageEnd,
        surahNumber: 1,
        surahName: `Iqra' ${form.iqraLevel}`,
        startAyah: form.pageStart,
        endAyah: form.pageEnd,
        readingType: form.readingType,
      };
    }
    return {
      readingCategory: 'Al-Quran' as const,
      juzukNumber: form.juzukNumber,
      pageStart: form.pageStart,
      pageEnd: form.pageEnd,
      surahNumber: selectedSurah.id,
      surahName: selectedSurah.nama,
      startAyah: form.startAyah,
      endAyah: form.endAyah,
      readingType: form.readingType,
    };
  };

  const handleConfirmedSave = async () => {
    setSubmitting(true);
    const payload = {
      studentId: form.studentId,
      teacherId: role === Role.TEACHER ? loggedTeacherId : form.teacherId,
      classId: form.classId,
      sessionDate: form.sessionDate,
      reading: buildReadingPayload(),
      assessments: form.assessments,
      status: form.status,
      teacherNotes: form.teacherNotes.trim(),
      sessionId: form.sessionId,
    };

    let ok = false;
    if (editingRecord) {
      ok = await updateTasmiqRecord(editingRecord.id, payload);
    } else {
      ok = await addTasmiqRecord(payload, syncStudent);
    }
    setSubmitting(false);
    setConfirmOpen(false);
    if (ok) {
      onSaved();
    }
  };

  if (teacherScopedStudents.length === 0) {
    return (
      <div className="rounded-xl border border-[#DCE5E0] bg-white p-8 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-[#C59B27]" />
        <h2 className="mt-3 font-display text-lg font-bold text-[#0B3B2E]">
          Tiada Murid Didaftarkan / Di Bawah Seliaan
        </h2>
        <p className="mt-1 text-sm text-[#52665E]">
          {role === Role.ADMIN
            ? 'Sila daftarkan murid di modul Pengurusan Murid sebelum merekod sesi tasmik.'
            : 'Akaun guru anda belum mempunyai murid yang diagihkan. Sila hubungi Penyelaras / Pentadbir untuk pengagihan murid.'}
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="mt-5 rounded-lg border border-[#D4DFD9] px-4 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
        >
          Kembali ke Senarai Rekod
        </button>
      </div>
    );
  }

  const previewReadingSummary = formatReadingProgressText(buildReadingPayload());

  return (
    <div className="space-y-6">
      {/* Top Form Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#DCE5E0] bg-[#0B3B2E] p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-wider text-[#E6C567]">
            BORANG REKOD TASMIK DIGITAL GURU (SEKOLAH RENDAH)
          </div>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight">
            {editingRecord
              ? 'Kemas Kini Sesi & Penilaian Tasmik'
              : 'Rekod Sesi Tasmik Iqra & Al-Quran Baharu'}
          </h2>
          <p className="mt-1 text-xs text-[#C6DBD2]">
            Lengkapkan lima bahagian di bawah termasuk tahap Iqra&apos; (1–6) atau Juzuk (1–30 &amp; muka surat).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {form.studentId && (
            <button
              type="button"
              onClick={() => onViewHistory(form.studentId)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D7A5E] bg-[#124B3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#195E4A] whitespace-nowrap"
            >
              <History className="h-3.5 w-3.5 text-[#E6C567]" />
              <span>LIHAT SEJARAH</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D7A5E] bg-[#124B3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#195E4A] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5 text-[#E6C567]" />
            <span>CETAK LAPORAN</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" />
            <span>Tutup Borang</span>
          </button>
        </div>
      </div>

      <form onSubmit={handlePreSaveSubmit} className="space-y-6" noValidate>
        {/* BAHAGIAN A: MAKLUMAT SESI */}
        <section className="rounded-xl border border-[#DCE5E0] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#E8EFEA] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B3B2E] font-mono text-xs font-bold text-[#E6C567]">
                A
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-[#0B3B2E]">
                  Bahagian A · Maklumat Sesi
                </h3>
                <p className="text-xs text-[#5B7068]">
                  Tarikh sesi, guru penilai, kelas dan murid di bawah seliaan guru.
                </p>
              </div>
            </div>
            <UserCheck className="h-5 w-5 text-[#C59B27]" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">
                Tarikh Sesi Tasmik <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                value={form.sessionDate}
                onChange={(e) => {
                  setForm({ ...form, sessionDate: e.target.value });
                  setErrors((prev) => ({ ...prev, sessionDate: '' }));
                }}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0B3B2E]"
              />
              {errors.sessionDate && (
                <p className="mt-1 text-xs text-red-700">{errors.sessionDate}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#293B34]">
                Nama Guru (Akaun Log Masuk)
              </label>
              {role === Role.TEACHER ? (
                <div className="mt-1.5 flex items-center justify-between rounded-lg border border-[#D4DFD9] bg-[#F5F8F6] px-3 py-2.5 text-sm font-medium text-[#0B3B2E]">
                  <span>{selectedTeacher?.nama || currentUser?.nama}</span>
                  <span className="font-mono text-xs text-[#5B7068]">
                    {selectedTeacher?.teacherCode || 'GURU'}
                  </span>
                </div>
              ) : (
                <select
                  value={form.teacherId}
                  onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3B2E]"
                >
                  <option value="">Tiada guru dipilih</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nama} ({t.teacherCode})
                    </option>
                  ))}
                </select>
              )}
              {errors.teacherId && <p className="mt-1 text-xs text-red-700">{errors.teacherId}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#293B34]">Kelas</label>
              <select
                value={form.classId}
                onChange={(e) => handleClassChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3B2E]"
              >
                <option value="">Semua / Tiada Kelas</option>
                {classOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.namaKelas} ({c.tahunTingkatan})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Nama Murid Seliaan <span className="text-red-600">*</span>
                </label>
                {selectedStudent && (
                  <button
                    type="button"
                    onClick={() => onViewHistory(selectedStudent.id)}
                    className="text-[11px] font-semibold text-[#0B3B2E] hover:underline"
                  >
                    Semak Sejarah Murid →
                  </button>
                )}
              </div>
              <select
                value={form.studentId}
                onChange={(e) => handleStudentChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3B2E]"
              >
                {studentOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({s.studentCode})
                  </option>
                ))}
              </select>
              {selectedStudent && (() => {
                const stg = formatStudentStageText(
                  selectedStudent,
                  getSurahById(selectedStudent.surahSemasaId).nama
                );
                return (
                  <p className="mt-1 text-[11px] text-[#5B7068]">
                    Tahap semasa: <span className="font-semibold text-[#0B3B2E]">{stg.primary}</span> ·{' '}
                    {stg.secondary}
                  </p>
                );
              })()}
              {errors.studentId && <p className="mt-1 text-xs text-red-700">{errors.studentId}</p>}
            </div>
          </div>
        </section>

        {/* BAHAGIAN B: MAKLUMAT BACAAN (PILIHAN IQRA 1-6 ATAU AL-QURAN JUZUK 1-30 & MUKA SURAT) */}
        <section className="rounded-xl border border-[#DCE5E0] bg-white p-6">
          <div className="flex flex-col gap-3 border-b border-[#E8EFEA] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B3B2E] font-mono text-xs font-bold text-[#E6C567]">
                B
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-[#0B3B2E]">
                  Bahagian B · Maklumat Bacaan (Iqra&apos; / Al-Quran)
                </h3>
                <p className="text-xs text-[#5B7068]">
                  Pilih tahap bacaan murid sama ada Iqra&apos; (1–6) atau Al-Quran (Juzuk 1–30, muka surat &amp; surah).
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-[#D4DFD9] bg-[#F5F8F6] p-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => handleCategoryChange('Iqra')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  form.readingCategory === 'Iqra'
                    ? 'bg-[#0B3B2E] text-white'
                    : 'text-[#4B6058] hover:text-[#0B3B2E]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Iqra&apos; (1–6)</span>
              </button>
              <button
                type="button"
                onClick={() => handleCategoryChange('Al-Quran')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  form.readingCategory === 'Al-Quran'
                    ? 'bg-[#0B3B2E] text-white'
                    : 'text-[#4B6058] hover:text-[#0B3B2E]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Al-Quran (Juzuk 1–30)</span>
              </button>
            </div>
          </div>

          {form.readingCategory === 'Iqra' ? (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Tahap Iqra&apos; (1–6) <span className="text-red-600">*</span>
                </label>
                <select
                  value={form.iqraLevel}
                  onChange={(e) => setForm({ ...form, iqraLevel: Number(e.target.value) })}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-[#0B3B2E]"
                >
                  {IQRA_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Iqra&apos; {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Muka Surat Mula <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={form.pageStart}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setForm((prev) => ({
                      ...prev,
                      pageStart: val,
                      pageEnd: Math.max(val, prev.pageEnd),
                    }));
                    setErrors((prev) => ({ ...prev, pageStart: '' }));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0B3B2E]"
                />
                {errors.pageStart && (
                  <p className="mt-1 text-xs text-red-700">{errors.pageStart}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Muka Surat Akhir <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={form.pageEnd}
                  onChange={(e) => {
                    setForm({ ...form, pageEnd: Number(e.target.value) });
                    setErrors((prev) => ({ ...prev, pageEnd: '' }));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0B3B2E]"
                />
                {errors.pageEnd && <p className="mt-1 text-xs text-red-700">{errors.pageEnd}</p>}
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Jenis Bacaan <span className="text-red-600">*</span>
                </label>
                <select
                  value={form.readingType}
                  onChange={(e) =>
                    setForm({ ...form, readingType: e.target.value as ReadingType })
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3B2E]"
                >
                  {Object.values(ReadingType).map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Juzuk (1–30) <span className="text-red-600">*</span>
                </label>
                <select
                  value={form.juzukNumber}
                  onChange={(e) => setForm({ ...form, juzukNumber: Number(e.target.value) })}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3B2E]"
                >
                  {JUZUK_NUMBERS.map((j) => (
                    <option key={j} value={j}>
                      Juzuk {j}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Muka Surat Mula <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={604}
                  value={form.pageStart}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setForm((prev) => ({
                      ...prev,
                      pageStart: val,
                      pageEnd: Math.max(val, prev.pageEnd),
                    }));
                    setErrors((prev) => ({ ...prev, pageStart: '' }));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0B3B2E]"
                />
                {errors.pageStart && (
                  <p className="mt-1 text-xs text-red-700">{errors.pageStart}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Muka Surat Akhir <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={604}
                  value={form.pageEnd}
                  onChange={(e) => {
                    setForm({ ...form, pageEnd: Number(e.target.value) });
                    setErrors((prev) => ({ ...prev, pageEnd: '' }));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0B3B2E]"
                />
                {errors.pageEnd && <p className="mt-1 text-xs text-red-700">{errors.pageEnd}</p>}
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Jenis Bacaan <span className="text-red-600">*</span>
                </label>
                <select
                  value={form.readingType}
                  onChange={(e) =>
                    setForm({ ...form, readingType: e.target.value as ReadingType })
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3B2E]"
                >
                  {Object.values(ReadingType).map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-6">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Nama Surah (114 Surah) <span className="text-red-600">*</span>
                </label>
                <select
                  value={form.surahNumber}
                  onChange={(e) => handleSurahChange(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B3B2E]"
                >
                  {QURAN_SURAHS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id}. {s.nama} — {s.namaArab} ({s.jumlahAyat} ayat)
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[#5B7068]">
                  Juzuk utama: Juzuk {selectedSurah.juzukUtama} · Jumlah maksimum:{' '}
                  <span className="font-mono font-semibold text-[#0B3B2E]">
                    {selectedSurah.jumlahAyat} ayat
                  </span>
                </p>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Ayat Mula <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedSurah.jumlahAyat}
                  value={form.startAyah}
                  onChange={(e) => {
                    setForm({ ...form, startAyah: Number(e.target.value) });
                    setErrors((prev) => ({ ...prev, startAyah: '' }));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0B3B2E]"
                />
                {errors.startAyah && (
                  <p className="mt-1 text-xs text-red-700">{errors.startAyah}</p>
                )}
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#293B34]">
                  Ayat Akhir <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedSurah.jumlahAyat}
                  value={form.endAyah}
                  onChange={(e) => {
                    setForm({ ...form, endAyah: Number(e.target.value) });
                    setErrors((prev) => ({ ...prev, endAyah: '' }));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0B3B2E]"
                />
                {errors.endAyah && <p className="mt-1 text-xs text-red-700">{errors.endAyah}</p>}
              </div>
            </div>
          )}
        </section>

        {/* BAHAGIAN C: PENILAIAN GURU (5 ASPEK) */}
        <section className="rounded-xl border border-[#DCE5E0] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#E8EFEA] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B3B2E] font-mono text-xs font-bold text-[#E6C567]">
                C
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-[#0B3B2E]">
                  Bahagian C · Penilaian Guru (5 Aspek Bacaan)
                </h3>
                <p className="text-xs text-[#5B7068]">
                  Pilih tahap penguasaan murid bagi setiap aspek penilaian bacaan secara manual.
                </p>
              </div>
            </div>
            <ClipboardCheck className="h-5 w-5 text-[#C59B27]" />
          </div>

          <div className="mt-5 divide-y divide-[#EDF2EF]">
            {ASSESSMENT_ASPECTS.map((aspect) => {
              const currentGrade = form.assessments[aspect.key];
              return (
                <div
                  key={aspect.key}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#0B3B2E]">{aspect.label}</div>
                    <div className="text-xs text-[#5B7068]">{aspect.hint}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[540px]">
                    {GRADES.map((grade) => {
                      const active = currentGrade === grade;
                      return (
                        <button
                          key={grade}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              assessments: {
                                ...prev.assessments,
                                [aspect.key]: grade,
                              },
                            }))
                          }
                          className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? grade === AssessmentGrade.PERLU_BIMBINGAN
                                ? 'border-[#B42318] bg-[#B42318] text-white'
                                : 'border-[#0B3B2E] bg-[#0B3B2E] text-white ring-1 ring-[#C59B27]'
                              : 'border-[#D4DFD9] bg-[#F9FBFA] text-[#394B44] hover:border-[#0B3B2E]/50 hover:bg-white'
                          }`}
                        >
                          {grade}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* BAHAGIAN D: KEPUTUSAN TASMIK */}
        <section className="rounded-xl border border-[#DCE5E0] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#E8EFEA] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B3B2E] font-mono text-xs font-bold text-[#E6C567]">
                D
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-[#0B3B2E]">
                  Bahagian D · Keputusan Tasmik
                </h3>
                <p className="text-xs text-[#5B7068]">
                  Tentukan status pencapaian akhir sesi bacaan tasmik ini.
                </p>
              </div>
            </div>
            <CheckCircle2 className="h-5 w-5 text-[#C59B27]" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DECISIONS.map((dec) => {
              const active = form.status === dec.value;
              return (
                <button
                  key={dec.value}
                  type="button"
                  onClick={() => setForm({ ...form, status: dec.value })}
                  className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-[#0B3B2E] bg-[#EEF5F2] ring-1 ring-[#C59B27]'
                      : 'border-[#DCE5E0] bg-white hover:border-[#0B3B2E]/40 hover:bg-[#F9FBFA]'
                  }`}
                >
                  <TasmikStatusText status={dec.value} />
                  <span className="mt-2 text-xs leading-relaxed text-[#4C6159]">{dec.desc}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* BAHAGIAN E: CATATAN GURU */}
        <section className="rounded-xl border border-[#DCE5E0] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#E8EFEA] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B3B2E] font-mono text-xs font-bold text-[#E6C567]">
                E
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-[#0B3B2E]">
                  Bahagian E · Catatan Guru
                </h3>
                <p className="text-xs text-[#5B7068]">
                  Catatkan teguran khusus, kesalahan bacaan dan cadangan penambahbaikan untuk rujukan murid.
                </p>
              </div>
            </div>
            <FileText className="h-5 w-5 text-[#C59B27]" />
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#293B34]">
                Catatan, Teguran &amp; Cadangan Guru <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={4}
                value={form.teacherNotes}
                onChange={(e) => {
                  setForm({ ...form, teacherNotes: e.target.value });
                  setErrors((prev) => ({ ...prev, teacherNotes: '' }));
                }}
                placeholder="Contoh: Bacaan lancar dan sebutan jelas; teruskan ke muka surat seterusnya pada sesi akan datang."
                className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3.5 py-2.5 text-sm outline-none focus:border-[#0B3B2E]"
              />
              {errors.teacherNotes && (
                <p className="mt-1 text-xs text-red-700">{errors.teacherNotes}</p>
              )}
            </div>

            {!editingRecord && (
              <label className="flex items-center gap-2.5 text-xs font-medium text-[#293B34]">
                <input
                  type="checkbox"
                  checked={syncStudent}
                  onChange={(e) => setSyncStudent(e.target.checked)}
                  className="h-4 w-4 accent-[#0B3B2E]"
                />
                <span>
                  {form.readingCategory === 'Iqra'
                    ? `Kemas kini tahap semasa murid (Iqra' ${form.iqraLevel} · Muka Surat ${form.pageEnd}) secara automatik`
                    : `Kemas kini tahap semasa murid (Juzuk ${form.juzukNumber} · Ms ${form.pageEnd} · ${selectedSurah.nama}, Ayat ${form.endAyah}) secara automatik`}
                </span>
              </label>
            )}
          </div>
        </section>

        {/* Action Bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-[#DCE5E0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#5B7068]">
            Pengesahan ringkasan akan dipaparkan sebelum rekod disimpan ke sistem / Firestore.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-[#D4DFD9] bg-white px-4 py-2.5 text-xs font-semibold text-[#394B44] hover:bg-[#F4F7F5]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B3B2E] px-6 py-2.5 text-xs font-bold tracking-wide text-white hover:bg-[#0F4C3A]"
            >
              <Save className="h-4 w-4 text-[#E6C567]" />
              <span>{editingRecord ? 'KEMAS KINI' : 'SIMPAN REKOD'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Pre-Save Confirmation Modal */}
      <Modal
        open={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        title={
          editingRecord
            ? 'Pengesahan Kemas Kini Rekod Tasmik'
            : 'Pengesahan Sebelum Menyimpan Rekod'
        }
        subtitle="Sila semak ringkasan rekod tasmik di bawah sebelum pengesahan akhir."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs">
          <div className="divide-y divide-[#EDF2EF] rounded-lg border border-[#DCE5E0] bg-[#F8FAF9]">
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-[#5B7068]">Tarikh Sesi</span>
              <span className="font-mono font-semibold text-[#0B3B2E]">{form.sessionDate}</span>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-[#5B7068]">Nama Murid</span>
              <span className="font-semibold text-[#111C18]">
                {selectedStudent?.nama || '-'} ({selectedClass?.namaKelas || 'Tiada Kelas'})
              </span>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-[#5B7068]">Guru Tasmik</span>
              <span className="font-medium text-[#111C18]">{selectedTeacher?.nama || '-'}</span>
            </div>
            <div className="flex justify-between gap-4 px-4 py-2.5">
              <span className="text-[#5B7068] shrink-0">Bacaan</span>
              <span className="text-right font-semibold text-[#0B3B2E]">
                {previewReadingSummary.title} · {previewReadingSummary.detail}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-[#5B7068]">Keputusan Tasmik</span>
              <TasmikStatusText status={form.status} />
            </div>
          </div>

          <div className="rounded-lg border border-[#E5ECE8] p-3.5 space-y-2">
            <div className="font-semibold text-[#0B3B2E]">Ringkasan 5 Aspek Penilaian Guru</div>
            {ASSESSMENT_ASPECTS.map((asp) => (
              <div key={asp.key} className="flex items-center justify-between">
                <span className="text-[#4B6058]">{asp.label}</span>
                <AssessmentGradeText grade={form.assessments[asp.key]} />
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[#E5ECE8] bg-[#F8FAF9] p-3">
            <div className="font-semibold text-[#0B3B2E]">Catatan Guru:</div>
            <p className="mt-1 text-[#243730]">{form.teacherNotes}</p>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E6ECE9] pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setConfirmOpen(false)}
              className="rounded-lg border border-[#D4DFD9] bg-white px-4 py-2 text-xs font-semibold text-[#394B44] hover:bg-[#F4F7F5]"
            >
              Semak Semula
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmedSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-5 py-2 text-xs font-bold text-white hover:bg-[#0F4C3A] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4 text-[#E6C567]" />
              <span>
                {submitting
                  ? 'Menyimpan...'
                  : editingRecord
                  ? 'SAHKAN & KEMAS KINI'
                  : 'SAHKAN & SIMPAN REKOD'}
              </span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
