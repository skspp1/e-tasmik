import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  FileSpreadsheet,
  FileText,
  History,
  Plus,
  Printer,
  UserCheck,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { getSurahById } from '../../data/quranSurahs';
import {
  formatReadingProgressText,
  formatStudentStageText,
  getOverallGradeFromAssessments,
  Role,
  TasmiqReadingStatus,
  TasmiqRecord,
} from '../../types/tasmik';
import { exportToExcel, exportToPDF } from '../../utils/exportReports';
import { AssessmentGradeText, GeneralStatusText, TasmikStatusText } from '../ui/StatusText';

interface SejarahTasmikViewProps {
  onOpenNewTasmik?: () => void;
}

export function SejarahTasmikView({ onOpenNewTasmik }: SejarahTasmikViewProps) {
  const { studentId: routeStudentId } = useParams<{ studentId?: string }>();
  const navigate = useNavigate();

  const {
    currentUser,
    students,
    teachers,
    classes,
    tasmiqRecords,
    schoolSettings,
    notify,
  } = useTasmik();

  const role = currentUser?.role || Role.STUDENT;

  // Enforce strict RBAC student list:
  // - Student: locked strictly to own profile
  // - Teacher: strictly students assigned to logged-in teacher
  // - Admin: all students
  const allowedStudents = useMemo(() => {
    if (role === Role.STUDENT) {
      return students.filter((s) => s.id === currentUser?.linkedEntityId);
    }
    if (role === Role.TEACHER) {
      return students.filter((s) => s.teacherId === currentUser?.linkedEntityId);
    }
    return students;
  }, [students, role, currentUser]);

  const [selectedStudentId, setSelectedStudentId] = useState<string>(() => {
    if (role === Role.STUDENT) {
      return currentUser?.linkedEntityId || allowedStudents[0]?.id || '';
    }
    if (routeStudentId && allowedStudents.some((s) => s.id === routeStudentId)) {
      return routeStudentId;
    }
    return allowedStudents[0]?.id || '';
  });

  useEffect(() => {
    if (role === Role.STUDENT) {
      const ownId = currentUser?.linkedEntityId || allowedStudents[0]?.id || '';
      setSelectedStudentId(ownId);
      return;
    }
    if (routeStudentId && allowedStudents.some((s) => s.id === routeStudentId)) {
      setSelectedStudentId(routeStudentId);
    } else if (!allowedStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(allowedStudents[0]?.id || '');
    }
  }, [role, routeStudentId, allowedStudents, currentUser, selectedStudentId]);

  const activeStudent = allowedStudents.find((s) => s.id === selectedStudentId) || null;
  const studentClass = classes.find((c) => c.id === activeStudent?.classId);
  const studentTeacher = teachers.find((t) => t.id === activeStudent?.teacherId);

  const studentRecords = useMemo(() => {
    if (!activeStudent) return [];
    return tasmiqRecords
      .filter((r) => r.studentId === activeStudent.id)
      .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate));
  }, [tasmiqRecords, activeStudent]);

  const [selectedRecordId, setSelectedRecordId] = useState<string>('');

  useEffect(() => {
    if (studentRecords.length > 0) {
      if (!studentRecords.some((r) => r.id === selectedRecordId)) {
        setSelectedRecordId(studentRecords[0].id);
      }
    } else {
      setSelectedRecordId('');
    }
  }, [studentRecords, selectedRecordId]);

  const selectedRecord: TasmiqRecord | null =
    studentRecords.find((r) => r.id === selectedRecordId) || studentRecords[0] || null;

  const stats = useMemo(() => {
    const total = studentRecords.length;
    const menguasai = studentRecords.filter(
      (r) =>
        r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
        r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
    ).length;
    const totalAyat = studentRecords.reduce(
      (sum, r) => sum + (r.reading.endAyah - r.reading.startAyah + 1),
      0
    );
    return {
      total,
      menguasai,
      totalAyat,
      rate: total > 0 ? Math.round((menguasai / total) * 100) : 0,
    };
  }, [studentRecords]);

  const handleExportPDF = () => {
    if (!activeStudent) return;
    exportToPDF({
      title: `Sejarah Tasmik Murid · ${activeStudent.nama}`,
      schoolName: schoolSettings.namaSekolah,
      subtitle: `Kelas: ${studentClass?.namaKelas || '-'} · Guru Tasmik: ${studentTeacher?.nama || '-'}`,
      columns: [
        'Tarikh Sesi',
        'Bacaan (Iqra / Juzuk / Surah)',
        'Jenis Bacaan',
        'Keputusan',
        'Kelancaran / Tajwid / Makhraj',
        'Catatan Guru',
      ],
      rows: studentRecords.map((r) => [
        r.sessionDate,
        formatReadingProgressText(r.reading).compact,
        r.reading.readingType,
        r.status,
        `${r.assessments.fluency} / ${r.assessments.tajwid} / ${r.assessments.makhraj}`,
        r.teacherNotes,
      ]),
      filename: `sejarah-tasmik-${activeStudent.studentCode.toLowerCase()}.pdf`,
    });
    notify(`Laporan sejarah tasmik ${activeStudent.nama} berjaya dieksport ke PDF.`);
  };

  const handleExportExcel = () => {
    if (!activeStudent) return;
    exportToExcel({
      sheetName: 'Sejarah Tasmik',
      title: `Sejarah Tasmik · ${activeStudent.nama}`,
      headers: [
        'Tarikh Sesi',
        'Kategori',
        'Butiran Bacaan',
        'Jenis Bacaan',
        'Keputusan Tasmik',
        'Kelancaran Bacaan',
        'Ketepatan Tajwid',
        'Makhraj Huruf',
        'Sebutan Huruf',
        'Kefasihan Bacaan',
        'Catatan Guru',
      ],
      rows: studentRecords.map((r) => [
        r.sessionDate,
        r.reading.readingCategory || 'Al-Quran',
        formatReadingProgressText(r.reading).compact,
        r.reading.readingType,
        r.status,
        r.assessments.fluency,
        r.assessments.tajwid,
        r.assessments.makhraj,
        r.assessments.pronunciation,
        r.assessments.fluencyQuality,
        r.teacherNotes,
      ]),
      filename: `sejarah-tasmik-${activeStudent.studentCode.toLowerCase()}.xlsx`,
    });
    notify(`Sejarah tasmik ${activeStudent.nama} berjaya dieksport ke Excel.`);
  };

  if (!activeStudent) {
    return (
      <div className="rounded-xl border border-[#DCE5E0] bg-white p-10 text-center text-sm text-[#5B7068]">
        Tiada profil murid ditemui di bawah akses akaun anda.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/rekod-tasmik')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3B2E] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Rekod Tasmik</span>
            </button>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
            {role === Role.STUDENT
              ? 'Sejarah Tasmik Saya'
              : 'Sejarah Tasmik & Penilaian Murid'}
          </h1>
          <p className="mt-1 text-sm text-[#52665E]">
            Semak sejarah bacaan, keputusan tasmik, penilaian 5 aspek guru dan catatan terperinci.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>CETAK LAPORAN</span>
          </button>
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
          {role !== Role.STUDENT && onOpenNewTasmik && (
            <button
              type="button"
              onClick={onOpenNewTasmik}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F4C3A] whitespace-nowrap"
            >
              <Plus className="h-4 w-4 text-[#E6C567]" />
              <span>TAMBAH REKOD</span>
            </button>
          )}
        </div>
      </div>

      {/* Student Selector & Summary Banner */}
      <section className="rounded-xl border border-[#DCE5E0] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-bold text-[#0B3B2E]">
                {activeStudent.nama}
              </h2>
              <span className="font-mono text-xs text-[#5B7068]">
                ({activeStudent.studentCode})
              </span>
              <GeneralStatusText status={activeStudent.status} />
            </div>
            <p className="text-xs text-[#4B6058]">
              Kelas: <span className="font-semibold text-[#111C18]">{studentClass?.namaKelas || '-'}</span>{' '}
              · Guru Pembimbing:{' '}
              <span className="font-semibold text-[#111C18]">{studentTeacher?.nama || '-'}</span>{' '}
              · Semasa:{' '}
              {(() => {
                const stg = formatStudentStageText(
                  activeStudent,
                  getSurahById(activeStudent.surahSemasaId).nama
                );
                return `${stg.primary} (${stg.secondary})`;
              })()}
            </p>
          </div>

          {role !== Role.STUDENT && (
            <div className="no-print w-full lg:w-80">
              <label className="block text-[11px] font-semibold text-[#4B6058]">
                Pilih Murid {role === Role.TEACHER ? '(Seliaan Anda)' : ''}
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedStudentId(id);
                  navigate(`/sejarah-tasmik/${id}`, { replace: true });
                }}
                className="mt-1 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#0B3B2E] outline-none focus:border-[#0B3B2E]"
              >
                {allowedStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({s.studentCode})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* 4 Summary Metrics */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#EDF2EF] pt-4 sm:grid-cols-4">
          <div>
            <div className="text-[11px] text-[#5B7068]">Jumlah Sesi Tasmik</div>
            <div className="mt-0.5 font-display text-xl font-bold font-mono text-[#0B3B2E] tabular-nums">
              {stats.total}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#5B7068]">Sesi Menguasai</div>
            <div className="mt-0.5 font-display text-xl font-bold font-mono text-[#156C47] tabular-nums">
              {stats.menguasai}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#5B7068]">Jumlah Ayat Disemak</div>
            <div className="mt-0.5 font-display text-xl font-bold font-mono text-[#0B3B2E] tabular-nums">
              {stats.totalAyat}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#5B7068]">Kadar Penguasaan</div>
            <div className="mt-0.5 font-display text-xl font-bold font-mono text-[#9A7417] tabular-nums">
              {stats.rate}%
            </div>
          </div>
        </div>
      </section>

      {/* Master-Detail History View */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Session History Table */}
        <div className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E8EFEA] px-5 py-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#C59B27]" />
              <h3 className="font-display text-base font-bold text-[#0B3B2E]">
                Senarai Sejarah Sesi Tasmik
              </h3>
            </div>
            <span className="text-xs text-[#5B7068]">
              Klik rekod untuk lihat butiran penuh
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EDF2EF] bg-[#F8FAF9] font-semibold text-[#4B6058]">
                  <th className="px-4 py-3 whitespace-nowrap">Tarikh Sesi</th>
                  <th className="px-4 py-3">Tahap &amp; Bacaan</th>
                  <th className="px-4 py-3">Keputusan</th>
                  <th className="px-4 py-3">Penilaian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EF]">
                {studentRecords.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-sm text-[#5B7068]">
                      Belum ada rekod tasmik direkodkan bagi murid ini.
                    </td>
                  </tr>
                ) : (
                  studentRecords.map((r) => {
                    const isSelected = selectedRecord?.id === r.id;
                    const readingInfo = formatReadingProgressText(r.reading);
                    const overall = getOverallGradeFromAssessments(r.assessments);
                    return (
                      <tr
                        key={r.id}
                        onClick={() => setSelectedRecordId(r.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#EEF5F2]'
                            : 'hover:bg-[#F9FBFA]'
                        }`}
                      >
                        <td className="px-4 py-3.5 font-mono text-[#3F534B] tabular-nums whitespace-nowrap">
                          {r.sessionDate}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#0B3B2E]">
                            {readingInfo.title}
                          </div>
                          <div className="font-mono text-[11px] text-[#5B7068]">
                            {readingInfo.detail}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <TasmikStatusText status={r.status} />
                        </td>
                        <td className="px-4 py-3.5">
                          <AssessmentGradeText grade={overall} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Selected Record Detail Panel */}
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 lg:col-span-5">
          {selectedRecord ? (
            <div className="space-y-5 text-xs">
              <div className="flex items-start justify-between gap-2 border-b border-[#E8EFEA] pb-4">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-[#9A7417]">
                    BUTIRAN REKOD TASMIK
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold text-[#0B3B2E]">
                    {formatReadingProgressText(selectedRecord.reading).title}
                  </h3>
                  <p className="mt-0.5 font-mono text-[#4B6058]">
                    {formatReadingProgressText(selectedRecord.reading).detail}
                  </p>
                </div>
                <div className="text-right">
                  <div className="inline-flex items-center gap-1 font-mono font-semibold text-[#0B3B2E]">
                    <Calendar className="h-3.5 w-3.5 text-[#C59B27]" />
                    <span>{selectedRecord.sessionDate}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#60756D]">
                    ID: {selectedRecord.recordId}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E5ECE8] bg-[#F8FAF9] p-3.5">
                <div>
                  <div className="flex items-center gap-1 text-[11px] text-[#5B7068]">
                    <UserCheck className="h-3.5 w-3.5 text-[#0B3B2E]" />
                    <span>Guru Penilai</span>
                  </div>
                  <p className="mt-0.5 font-semibold text-[#111C18]">
                    {teachers.find((t) => t.id === selectedRecord.teacherId)?.nama || '-'}
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[11px] text-[#5B7068]">
                    <BookOpen className="h-3.5 w-3.5 text-[#0B3B2E]" />
                    <span>Keputusan Sesi</span>
                  </div>
                  <div className="mt-0.5">
                    <TasmikStatusText status={selectedRecord.status} />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-[#0B3B2E]">
                  Penilaian Guru (5 Aspek Bacaan)
                </h4>
                <div className="mt-2 divide-y divide-[#EDF2EF] rounded-lg border border-[#E5ECE8]">
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <span className="text-[#4B6058]">1. Kelancaran bacaan</span>
                    <AssessmentGradeText grade={selectedRecord.assessments.fluency} />
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <span className="text-[#4B6058]">2. Ketepatan tajwid</span>
                    <AssessmentGradeText grade={selectedRecord.assessments.tajwid} />
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <span className="text-[#4B6058]">3. Makhraj huruf</span>
                    <AssessmentGradeText grade={selectedRecord.assessments.makhraj} />
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <span className="text-[#4B6058]">4. Sebutan huruf</span>
                    <AssessmentGradeText grade={selectedRecord.assessments.pronunciation} />
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <span className="text-[#4B6058]">5. Kefasihan bacaan</span>
                    <AssessmentGradeText grade={selectedRecord.assessments.fluencyQuality} />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-[#0B3B2E]">Catatan Guru</h4>
                <p className="mt-1.5 rounded-lg border border-[#E5ECE8] bg-[#F8FAF9] p-3.5 text-sm leading-relaxed text-[#243730]">
                  {selectedRecord.teacherNotes}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-center text-xs text-[#60756D]">
              Pilih mana-mana rekod tasmik di sebelah kiri untuk memaparkan butiran penilaian lengkap.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
