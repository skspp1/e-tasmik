import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  History,
  Home,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { getSurahById } from '../../data/quranSurahs';
import {
  AssessmentGrade,
  formatHomeReadingText,
  formatReadingProgressText,
  formatStudentStageText,
  getOverallGradeFromAssessments,
  TasmiqReadingStatus,
} from '../../types/tasmik';
import { ImportMuridModal } from '../modules/ImportMuridModal';
import {
  AssessmentGradeText,
  GeneralStatusText,
  TasmikStatusText,
} from '../ui/StatusText';

interface TeacherDashboardProps {
  onOpenNewTasmik: (studentId?: string) => void;
}

export function TeacherDashboard({ onOpenNewTasmik }: TeacherDashboardProps) {
  const {
    currentUser,
    students,
    classes,
    tasmiqRecords,
    homeReadingUpdates,
    markHomeReadingReviewed,
  } = useTasmik();
  const navigate = useNavigate();
  const [studentSearch, setStudentSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [importOpen, setImportOpen] = useState(false);

  const teacherId = currentUser?.linkedEntityId || '';

  const myStudents = useMemo(
    () => students.filter((s) => s.teacherId === teacherId),
    [students, teacherId]
  );

  const myRecords = useMemo(
    () =>
      tasmiqRecords
        .filter((r) => r.teacherId === teacherId)
        .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate)),
    [tasmiqRecords, teacherId]
  );

  const myHomeUpdates = useMemo(() => {
    const myStudentIds = new Set(myStudents.map((s) => s.id));
    return homeReadingUpdates
      .filter((u) => u.teacherId === teacherId || myStudentIds.has(u.studentId))
      .sort((a, b) => b.tarikhBacaan.localeCompare(a.tarikhBacaan) || b.createdAt.localeCompare(a.createdAt));
  }, [homeReadingUpdates, teacherId, myStudents]);

  const unreviewedHomeCount = useMemo(
    () => myHomeUpdates.filter((u) => !u.disemakGuru).length,
    [myHomeUpdates]
  );

  const selesaiCount = useMemo(
    () =>
      myRecords.filter(
        (r) =>
          r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
          r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
      ).length,
    [myRecords]
  );

  // Murid memerlukan bimbingan (status Perlu Bimbingan ATAU rekod terkini Perlu mengulang)
  const studentsToWatch = useMemo(() => {
    return myStudents.filter((s) => {
      if (s.status === 'Perlu Bimbingan') return true;
      const latest = myRecords.find((r) => r.studentId === s.id);
      return latest?.status === TasmiqReadingStatus.PERLU_MENGULANG;
    });
  }, [myStudents, myRecords]);

  // Statistik penilaian bacaan (5 aspek across teacher's records)
  const assessmentStatsChart = useMemo(() => {
    const aspects: { key: keyof (typeof myRecords)[number]['assessments']; label: string }[] = [
      { key: 'fluency', label: 'Kelancaran' },
      { key: 'tajwid', label: 'Tajwid' },
      { key: 'makhraj', label: 'Makhraj' },
      { key: 'pronunciation', label: 'Sebutan' },
      { key: 'fluencyQuality', label: 'Kefasihan' },
    ];
    return aspects.map((asp) => {
      let cemerlang = 0;
      let baik = 0;
      let memuaskan = 0;
      let bimbingan = 0;
      myRecords.forEach((r) => {
        const g = r.assessments[asp.key];
        if (g === AssessmentGrade.CEMERLANG) cemerlang += 1;
        else if (g === AssessmentGrade.BAIK) baik += 1;
        else if (g === AssessmentGrade.MEMUASKAN) memuaskan += 1;
        else bimbingan += 1;
      });
      return {
        aspek: asp.label,
        Cemerlang: cemerlang,
        Baik: baik,
        Memuaskan: memuaskan,
        'Perlu Bimbingan': bimbingan,
      };
    });
  }, [myRecords]);

  const gradeSummary = useMemo(() => {
    const counts: Record<AssessmentGrade, number> = {
      [AssessmentGrade.CEMERLANG]: 0,
      [AssessmentGrade.BAIK]: 0,
      [AssessmentGrade.MEMUASKAN]: 0,
      [AssessmentGrade.PERLU_BIMBINGAN]: 0,
    };
    myRecords.forEach((r) => {
      const overall = getOverallGradeFromAssessments(r.assessments);
      counts[overall] += 1;
    });
    return counts;
  }, [myRecords]);

  const filteredMyStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return myStudents.filter((s) => {
      if (classFilter !== 'all' && s.classId !== classFilter) return false;
      if (!q) return true;
      return (
        s.nama.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        (classes.find((c) => c.id === s.classId)?.namaKelas.toLowerCase().includes(q) ?? false)
      );
    });
  }, [myStudents, classes, studentSearch, classFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
            Dashboard Guru Tasmik
          </h1>
          <p className="mt-1 text-sm text-[#52665E]">
            Seliaan semasa untuk <span className="font-semibold text-[#0B3B2E]">{currentUser?.nama}</span>. Rekod bacaan murid dan pantau prestasi penilaian.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B3B2E] bg-white px-4 py-2.5 text-xs font-bold text-[#0B3B2E] hover:bg-[#F3F7F5] whitespace-nowrap"
          >
            <Upload className="h-4 w-4 text-[#C59B27]" />
            <span>IMPORT MURID (WORD / EXCEL)</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/sejarah-tasmik')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C59B27] bg-[#FBF7EA] px-4 py-2.5 text-xs font-bold text-[#0B3B2E] hover:bg-[#F5ECD2] whitespace-nowrap"
          >
            <History className="h-4 w-4 text-[#9A7417]" />
            <span>SEJARAH BACAAN</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenNewTasmik()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B3B2E] px-5 py-2.5 text-xs font-bold tracking-wide text-white hover:bg-[#0F4C3A] whitespace-nowrap"
          >
            <Plus className="h-4 w-4 text-[#E6C567]" />
            <span>TAMBAH REKOD TASMIK</span>
          </button>
        </div>
      </div>

      {/* 4 Teacher KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#556A62]">
            <span>Murid Di Bawah Seliaan</span>
            <GraduationCap className="h-4 w-4 text-[#0B3B2E]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#0B3B2E] font-mono tabular-nums">
            {myStudents.length}
          </div>
          <div className="mt-1 text-xs text-[#5B7068]">Agihan rasmi guru pembimbing</div>
        </div>

        <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#556A62]">
            <span>Jumlah Sesi Tasmik</span>
            <ClipboardList className="h-4 w-4 text-[#C59B27]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#0B3B2E] font-mono tabular-nums">
            {myRecords.length}
          </div>
          <div className="mt-1 text-xs text-[#5B7068]">Rekod sesi yang disahkan</div>
        </div>

        <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#556A62]">
            <span>Bacaan Selesai / Menguasai</span>
            <CheckCircle2 className="h-4 w-4 text-[#156C47]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#156C47] font-mono tabular-nums">
            {selesaiCount}
          </div>
          <div className="mt-1 text-xs text-[#5B7068]">
            {myRecords.length > 0 ? Math.round((selesaiCount / myRecords.length) * 100) : 0}% kadar penguasaan
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#556A62]">
            <span>Murid Perlu Bimbingan</span>
            <AlertCircle className="h-4 w-4 text-[#B42318]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#B42318] font-mono tabular-nums">
            {studentsToWatch.length}
          </div>
          <div className="mt-1 text-xs text-[#5B7068]">Memerlukan tindakan susulan</div>
        </div>
      </section>

      {/* Statistik Penilaian Bacaan + Senarai Murid Memerlukan Bimbingan */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                Statistik Penilaian Bacaan (5 Aspek)
              </h2>
              <p className="text-xs text-[#5B7068]">
                Taburan tahap penguasaan murid seliaan berdasarkan rekod tasmik sebenar
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#4B6058]">
              <span>Cemerlang: <strong className="font-mono text-[#156C47]">{gradeSummary[AssessmentGrade.CEMERLANG]}</strong></span>
              <span>Baik: <strong className="font-mono text-[#0B3B2E]">{gradeSummary[AssessmentGrade.BAIK]}</strong></span>
              <span>Memuaskan: <strong className="font-mono text-[#A16D0A]">{gradeSummary[AssessmentGrade.MEMUASKAN]}</strong></span>
              <span>Bimbingan: <strong className="font-mono text-[#B42318]">{gradeSummary[AssessmentGrade.PERLU_BIMBINGAN]}</strong></span>
            </div>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={assessmentStatsChart} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EFEA" />
                <XAxis dataKey="aspek" tick={{ fontSize: 11, fill: '#4B6058' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4B6058' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Cemerlang" stackId="a" fill="#0B3B2E" />
                <Bar dataKey="Baik" stackId="a" fill="#2D7A5E" />
                <Bar dataKey="Memuaskan" stackId="a" fill="#C59B27" />
                <Bar dataKey="Perlu Bimbingan" stackId="a" fill="#B42318" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE5E0] bg-white lg:col-span-5 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-[#E8EFEA] px-6 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                Murid Memerlukan Bimbingan
              </h2>
              <p className="text-xs text-[#5B7068]">Murid perlu ulangan atau latihan lanjut</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/penilaian')}
              className="text-xs font-semibold text-[#0B3B2E] hover:underline whitespace-nowrap"
            >
              Modul Penilaian
            </button>
          </div>

          <div className="divide-y divide-[#EDF2EF] flex-1 overflow-y-auto max-h-[300px]">
            {studentsToWatch.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5B7068]">
                Semua murid seliaan berada pada tahap penguasaan yang baik.
              </div>
            ) : (
              studentsToWatch.map((s) => {
                const cls = classes.find((c) => c.id === s.classId);
                const stg = formatStudentStageText(s, getSurahById(s.surahSemasaId).nama);
                return (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 text-xs hover:bg-[#F9FBFA]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#111C18] truncate">{s.nama}</p>
                      <p className="text-[#5B7068]">
                        {cls?.namaKelas || '-'} · {stg.primary} ({stg.secondary})
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <GeneralStatusText status={s.status} />
                      <button
                        type="button"
                        onClick={() => onOpenNewTasmik(s.id)}
                        className="rounded-md border border-[#D4DFD9] px-2.5 py-1 text-[11px] font-semibold text-[#0B3B2E] hover:bg-[#EEF5F2]"
                      >
                        Rekod
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Kemaskini Bacaan Murid Di Rumah */}
      <section className="overflow-hidden rounded-xl border border-[#C59B27]/50 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EFEA] bg-[#FBF9F2] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Home className="h-4 w-4 text-[#C59B27]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                Kemaskini Bacaan Murid Di Rumah ({myHomeUpdates.length})
              </h2>
              <p className="text-xs text-[#5B7068]">
                Semak bacaan Iqra&apos; dan Juzuk yang dikemaskini oleh murid dari rumah
              </p>
            </div>
          </div>
          {unreviewedHomeCount > 0 && (
            <span className="rounded-lg border border-[#C59B27] bg-[#FBF7EA] px-3 py-1 text-xs font-bold text-[#9A7417]">
              {unreviewedHomeCount} belum disemak
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#EDF2EF] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                <th className="px-5 py-3">Tarikh Baca</th>
                <th className="px-4 py-3">Nama Murid &amp; Kelas</th>
                <th className="px-4 py-3">Bacaan &amp; Muka Surat</th>
                <th className="px-4 py-3">Catatan Murid</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF] text-xs">
              {myHomeUpdates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-[#5B7068]">
                    Belum ada kemaskini bacaan di rumah daripada murid seliaan anda.
                  </td>
                </tr>
              ) : (
                myHomeUpdates.slice(0, 12).map((u) => {
                  const std = students.find((s) => s.id === u.studentId);
                  const cls = classes.find((c) => c.id === (std?.classId || u.classId));
                  const surahName = u.surahNumber ? getSurahById(u.surahNumber).nama : undefined;
                  return (
                    <tr key={u.id} className="hover:bg-[#F9FBFA]">
                      <td className="px-5 py-3 font-mono text-[#465B53] tabular-nums whitespace-nowrap">
                        {u.tarikhBacaan}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#111C18]">{std?.nama || '-'}</div>
                        <div className="text-[11px] text-[#5B7068]">{cls?.namaKelas || '-'}</div>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#0B3B2E] whitespace-nowrap">
                        {formatHomeReadingText(u, surahName)}
                      </td>
                      <td className="px-4 py-3 text-[#42574F] max-w-[260px]">
                        {u.catatanMurid}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {u.disemakGuru ? (
                          <span className="font-semibold text-[#156C47]">Telah Disemak</span>
                        ) : (
                          <span className="font-semibold text-[#9A7417]">Baharu · Belum Disemak</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {!u.disemakGuru && (
                            <button
                              type="button"
                              onClick={() => markHomeReadingReviewed(u.id)}
                              className="rounded-lg border border-[#D4DFD9] px-2.5 py-1 text-[11px] font-semibold text-[#0B3B2E] hover:bg-[#EEF5F2]"
                            >
                              Tandakan Disemak
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenNewTasmik(u.studentId)}
                            className="rounded-lg bg-[#0B3B2E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F4C3A]"
                          >
                            + Rekod Tasmik
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Senarai Murid Di Bawah Seliaan */}
      <section className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E8EFEA] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
              Senarai Murid Di Bawah Seliaan ({myStudents.length})
            </h2>
            <p className="text-xs text-[#5B7068]">
              Pilih murid untuk merekod sesi tasmik baharu atau menyemak sejarah bacaan lengkap
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-1.5 text-xs text-[#111C18] outline-none focus:border-[#0B3B2E]"
            >
              <option value="all">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.namaKelas}
                </option>
              ))}
            </select>
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B8077]" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Cari murid seliaan..."
                className="w-full rounded-lg border border-[#D4DFD9] bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#0B3B2E]"
              />
            </div>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD9] bg-[#F8FAF9] px-3 py-1.5 text-xs font-semibold text-[#0B3B2E] hover:bg-[#EDF3F0] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5 text-[#C59B27]" />
              <span>Import Pukal</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#EDF2EF] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                <th className="px-5 py-3">ID Murid</th>
                <th className="px-4 py-3">Nama Murid</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Bacaan Semasa</th>
                <th className="px-4 py-3">Bil. Sesi</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF] text-xs">
              {filteredMyStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-[#5B7068]">
                    {myStudents.length === 0 ? (
                      <div className="space-y-3">
                        <p>
                          Belum ada murid di bawah seliaan anda. Anda boleh mengimport senarai murid secara pukal daripada fail Word atau Excel.
                        </p>
                        <button
                          type="button"
                          onClick={() => setImportOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A]"
                        >
                          <Upload className="h-3.5 w-3.5 text-[#E6C567]" />
                          <span>Import Murid (Word / Excel)</span>
                        </button>
                      </div>
                    ) : (
                      'Tiada murid seliaan yang sepadan dengan carian atau kelas dipilih.'
                    )}
                  </td>
                </tr>
              ) : (
                filteredMyStudents.map((s) => {
                  const cls = classes.find((c) => c.id === s.classId);
                  const sesiCount = myRecords.filter((r) => r.studentId === s.id).length;
                  const stg = formatStudentStageText(s, getSurahById(s.surahSemasaId).nama);
                  return (
                    <tr key={s.id} className="hover:bg-[#F9FBFA]">
                      <td className="px-5 py-3 font-mono font-medium text-[#0B3B2E] whitespace-nowrap">
                        {s.studentCode}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#111C18]">{s.nama}</td>
                      <td className="px-4 py-3 text-[#465B53] whitespace-nowrap">
                        {cls?.namaKelas || '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-medium text-[#0B3B2E]">{stg.primary}</span> ·{' '}
                        {stg.secondary}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-[#0B3B2E] tabular-nums">
                        {sesiCount}
                      </td>
                      <td className="px-4 py-3">
                        <GeneralStatusText status={s.status} />
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigate(`/sejarah-tasmik/${s.id}`)}
                            className="rounded-lg border border-[#D4DFD9] px-2.5 py-1 text-[11px] font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
                          >
                            Sejarah
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenNewTasmik(s.id)}
                            className="rounded-lg bg-[#0B3B2E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F4C3A]"
                          >
                            + Rekod
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sejarah Rekod Bacaan Terkini Guru */}
      <section className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E8EFEA] px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
              Sejarah Rekod Bacaan (Seliaan Anda)
            </h2>
            <p className="text-xs text-[#5B7068]">Rekod sesi tasmik terkini yang telah dinilai</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/rekod-tasmik')}
            className="text-xs font-semibold text-[#0B3B2E] hover:underline"
          >
            Lihat Semua Rekod
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#EDF2EF] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                <th className="px-5 py-3">Tarikh</th>
                <th className="px-4 py-3">Nama Murid</th>
                <th className="px-4 py-3">Tahap / Bacaan</th>
                <th className="px-4 py-3">Penilaian</th>
                <th className="px-4 py-3">Keputusan</th>
                <th className="px-5 py-3">Catatan Guru</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF] text-xs">
              {myRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-[#5B7068]">
                    Belum ada rekod tasmik direkodkan.
                  </td>
                </tr>
              ) : (
                myRecords.slice(0, 6).map((r) => (
                  <tr key={r.id} className="hover:bg-[#F9FBFA]">
                    <td className="px-5 py-3 font-mono text-[#465B53] tabular-nums whitespace-nowrap">
                      {r.sessionDate}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#111C18]">
                      <button
                        type="button"
                        onClick={() => navigate(`/sejarah-tasmik/${r.studentId}`)}
                        className="text-left hover:text-[#0B3B2E] hover:underline"
                      >
                        {students.find((s) => s.id === r.studentId)?.nama || '-'}
                      </button>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {formatReadingProgressText(r.reading).compact}
                    </td>
                  <td className="px-4 py-3">
                    <AssessmentGradeText grade={getOverallGradeFromAssessments(r.assessments)} />
                  </td>
                  <td className="px-4 py-3">
                    <TasmikStatusText status={r.status} />
                  </td>
                  <td className="px-5 py-3 text-[#52665E] max-w-[260px] truncate">
                    {r.teacherNotes}
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ImportMuridModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
