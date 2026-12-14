import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Plus,
  Printer,
  School,
  Users,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { getSurahById } from '../../data/quranSurahs';
import {
  formatReadingProgressText,
  formatStudentStageText,
  TasmiqReadingStatus,
} from '../../types/tasmik';
import { exportToExcel, exportToPDF } from '../../utils/exportReports';
import { GeneralStatusText, TasmikStatusText } from '../ui/StatusText';

interface AdminDashboardProps {
  onOpenNewTasmik: (studentId?: string) => void;
}

const MONTHS = [
  { key: '2027-01', label: 'Jan' },
  { key: '2027-02', label: 'Feb' },
  { key: '2027-03', label: 'Mac' },
  { key: '2027-04', label: 'Apr' },
  { key: '2027-05', label: 'Mei' },
  { key: '2027-06', label: 'Jun' },
  { key: '2027-07', label: 'Jul' },
  { key: '2027-08', label: 'Ogs' },
  { key: '2027-09', label: 'Sep' },
  { key: '2027-10', label: 'Okt' },
  { key: '2027-11', label: 'Nov' },
  { key: '2027-12', label: 'Dis' },
];

const STATUS_COLORS: Record<string, string> = {
  [TasmiqReadingStatus.SELESAI_MENGUASAI]: '#0B3B2E',
  [TasmiqReadingStatus.SELESAI_PEMBETULAN]: '#2D7A5E',
  [TasmiqReadingStatus.PERLU_MENGULANG]: '#C59B27',
  [TasmiqReadingStatus.BELUM_SELESAI]: '#B42318',
};

export function AdminDashboard({ onOpenNewTasmik }: AdminDashboardProps) {
  const {
    students,
    teachers,
    classes,
    tasmiqRecords,
    assessments,
    schoolSettings,
    notify,
  } = useTasmik();
  const navigate = useNavigate();

  const kpis = useMemo(() => {
    const aktif = students.filter((s) => s.status === 'Aktif').length;
    const perluBimbingan = students.filter((s) => s.status === 'Perlu Bimbingan').length;
    const master = tasmiqRecords.filter(
      (r) =>
        r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
        r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
    ).length;
    const perluUlang = tasmiqRecords.filter(
      (r) => r.status === TasmiqReadingStatus.PERLU_MENGULANG
    ).length;
    const totalAyat = tasmiqRecords.reduce(
      (sum, r) => sum + (r.reading.endAyah - r.reading.startAyah + 1),
      0
    );
    const masteryPct =
      tasmiqRecords.length > 0 ? Math.round((master / tasmiqRecords.length) * 100) : 0;

    return {
      totalMurid: students.length,
      totalGuru: teachers.length,
      totalKelas: classes.length,
      totalRekod: tasmiqRecords.length,
      aktif,
      perluBimbingan,
      master,
      perluUlang,
      totalAyat,
      masteryPct,
    };
  }, [students, teachers, classes, tasmiqRecords]);

  // Statistik prestasi setiap kelas
  const classPerformance = useMemo(() => {
    return classes.map((c) => {
      const clsStudents = students.filter((s) => s.classId === c.id);
      const recs = tasmiqRecords.filter((r) => r.classId === c.id);
      const menguasai = recs.filter(
        (r) =>
          r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
          r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
      ).length;
      const bimbingan = recs.length - menguasai;
      const pct = recs.length > 0 ? Math.round((menguasai / recs.length) * 100) : 0;
      return {
        id: c.id,
        namaKelas: c.namaKelas,
        tingkatan: c.tahunTingkatan,
        bilMurid: clsStudents.length,
        sesi: recs.length,
        Menguasai: menguasai,
        Bimbingan: bimbingan,
        kadar: pct,
      };
    });
  }, [classes, students, tasmiqRecords]);

  // Statistik prestasi setiap guru
  const teacherPerformance = useMemo(() => {
    return teachers.map((t) => {
      const assigned = students.filter((s) => s.teacherId === t.id).length;
      const recs = tasmiqRecords.filter((r) => r.teacherId === t.id);
      const menguasai = recs.filter(
        (r) =>
          r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
          r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
      ).length;
      const pct = recs.length > 0 ? Math.round((menguasai / recs.length) * 100) : 0;
      return {
        id: t.id,
        teacherCode: t.teacherCode,
        namaPenuh: t.nama,
        namaPendek: t.nama.replace(/^Ustazah?\s+/i, '').split(' ').slice(0, 2).join(' '),
        muridSeliaan: assigned,
        Sesi: recs.length,
        Menguasai: menguasai,
        kadar: pct,
      };
    });
  }, [teachers, students, tasmiqRecords]);

  // Senarai murid memerlukan bimbingan (seluruh sekolah)
  const guidanceStudents = useMemo(() => {
    return students
      .filter((s) => {
        if (s.status === 'Perlu Bimbingan') return true;
        const latest = tasmiqRecords
          .filter((r) => r.studentId === s.id)
          .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))[0];
        return latest?.status === TasmiqReadingStatus.PERLU_MENGULANG;
      })
      .map((s) => {
        const latest = tasmiqRecords
          .filter((r) => r.studentId === s.id)
          .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))[0];
        return { student: s, latest };
      });
  }, [students, tasmiqRecords]);

  const monthlyChartData = useMemo(() => {
    return MONTHS.map((m) => {
      const recs = tasmiqRecords.filter((r) => r.sessionDate.startsWith(m.key));
      return {
        bulan: m.label,
        sesi: recs.length,
      };
    });
  }, [tasmiqRecords]);

  const statusDistribution = useMemo(() => {
    return Object.values(TasmiqReadingStatus).map((status) => ({
      name: status,
      value: tasmiqRecords.filter((r) => r.status === status).length,
      color: STATUS_COLORS[status],
    }));
  }, [tasmiqRecords]);

  const recentRecords = useMemo(() => {
    return [...tasmiqRecords]
      .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))
      .slice(0, 6);
  }, [tasmiqRecords]);

  const handleExportSchoolPDF = () => {
    exportToPDF({
      title: 'Laporan Ringkasan Keseluruhan Sekolah',
      schoolName: schoolSettings.namaSekolah,
      subtitle: `Jumlah Murid: ${kpis.totalMurid} · Guru: ${kpis.totalGuru} · Sesi Tasmik: ${kpis.totalRekod}`,
      columns: ['Metrik Sekolah', 'Nilai', 'Perincian'],
      rows: [
        ['Jumlah Murid Berdaftar', kpis.totalMurid, `${kpis.aktif} aktif, ${kpis.perluBimbingan} perlu bimbingan`],
        ['Jumlah Guru Tasmik', kpis.totalGuru, 'Guru pembimbing bertugas'],
        ['Jumlah Kelas', kpis.totalKelas, 'Keseluruhan tahun / aliran'],
        ['Jumlah Rekod Tasmik', kpis.totalRekod, `${kpis.master} selesai menguasai/pembetulan (${kpis.masteryPct}%)`],
        ['Sesi Perlu Mengulang', kpis.perluUlang, 'Memerlukan pemantauan susulan'],
        ['Jumlah Ayat / Ms Disemak', kpis.totalAyat, "Kumulatif ayat Al-Quran & muka surat Iqra'"],
        ['Penilaian Berasingan Disahkan', assessments.length, 'Semakan rasmi guru'],
      ],
      filename: 'laporan-keseluruhan-sekolah-etasmiq.pdf',
    });
    notify('Laporan keseluruhan sekolah (PDF) berjaya dimuat turun.');
  };

  const handleExportSchoolExcel = () => {
    exportToExcel({
      sheetName: 'Prestasi Sekolah',
      title: 'Laporan Keseluruhan Program Tasmik Sekolah',
      headers: ['Nama Kelas', 'Tahun', 'Bil. Murid', 'Jumlah Sesi', 'Selesai Menguasai', 'Perlu Bimbingan', 'Kadar Menguasai (%)'],
      rows: classPerformance.map((c) => [
        c.namaKelas,
        c.tingkatan,
        c.bilMurid,
        c.sesi,
        c.Menguasai,
        c.Bimbingan,
        `${c.kadar}%`,
      ]),
      filename: 'laporan-keseluruhan-sekolah-etasmiq.xlsx',
    });
    notify('Laporan keseluruhan sekolah (Excel) berjaya dimuat turun.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="hidden h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#DCE5E0] bg-white p-1 shadow-xs sm:flex">
            <img
              src="/assets/aistudio/Logo-SK-Sri-Pulai-Perdana-01_51d67197.jpg"
              alt={`Logo ${schoolSettings.namaSekolah}`}
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
              Dashboard Pentadbir · {schoolSettings.namaSekolah}
            </h1>
            <p className="mt-0.5 text-sm text-[#52665E]">
              Pemantauan menyeluruh murid, prestasi kelas &amp; guru, murid perlu bimbingan dan laporan sekolah.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/laporan')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C59B27] bg-[#FBF7EA] px-3.5 py-2 text-xs font-bold text-[#0B3B2E] hover:bg-[#F5ECD2] whitespace-nowrap"
          >
            <span>Laporan Sekolah</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenNewTasmik()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A] whitespace-nowrap"
          >
            <Plus className="h-4 w-4 text-[#E6C567]" />
            <span>Tambah Rekod Tasmik</span>
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <button
          type="button"
          onClick={() => navigate('/murid')}
          className="rounded-xl border border-[#DCE5E0] bg-white p-4 text-left hover:border-[#0B3B2E]/40"
        >
          <div className="flex items-center justify-between text-xs text-[#556A62]">
            <span>Jumlah Murid</span>
            <GraduationCap className="h-4 w-4 text-[#0B3B2E]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B3B2E] font-mono tabular-nums">
            {kpis.totalMurid}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/guru')}
          className="rounded-xl border border-[#DCE5E0] bg-white p-4 text-left hover:border-[#0B3B2E]/40"
        >
          <div className="flex items-center justify-between text-xs text-[#556A62]">
            <span>Jumlah Guru</span>
            <Users className="h-4 w-4 text-[#0B3B2E]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B3B2E] font-mono tabular-nums">
            {kpis.totalGuru}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/kelas')}
          className="rounded-xl border border-[#DCE5E0] bg-white p-4 text-left hover:border-[#0B3B2E]/40"
        >
          <div className="flex items-center justify-between text-xs text-[#556A62]">
            <span>Jumlah Kelas</span>
            <School className="h-4 w-4 text-[#0B3B2E]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B3B2E] font-mono tabular-nums">
            {kpis.totalKelas}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/rekod-tasmik')}
          className="rounded-xl border border-[#DCE5E0] bg-white p-4 text-left hover:border-[#0B3B2E]/40"
        >
          <div className="flex items-center justify-between text-xs text-[#556A62]">
            <span>Rekod Tasmik</span>
            <ClipboardList className="h-4 w-4 text-[#C59B27]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B3B2E] font-mono tabular-nums">
            {kpis.totalRekod}
          </div>
        </button>

        <div className="rounded-xl border border-[#DCE5E0] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-[#556A62]">
            <span>Murid Aktif</span>
            <CheckCircle2 className="h-4 w-4 text-[#156C47]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#156C47] font-mono tabular-nums">
            {kpis.aktif}
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/laporan')}
          className="rounded-xl border border-[#DCE5E0] bg-white p-4 text-left hover:border-[#C59B27]"
        >
          <div className="flex items-center justify-between text-xs text-[#556A62]">
            <span>Perlu Bimbingan</span>
            <AlertCircle className="h-4 w-4 text-[#B42318]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#B42318] font-mono tabular-nums">
            {kpis.perluBimbingan}
          </div>
        </button>
      </section>

      {/* Statistik Prestasi Setiap Kelas & Statistik Prestasi Guru */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Prestasi Kelas */}
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
              Statistik Prestasi Setiap Kelas
            </h2>
            <p className="text-xs text-[#5B7068]">
              Perbandingan sesi selesai menguasai berbanding perlu bimbingan mengikut kelas
            </p>
          </div>
          {classPerformance.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-[#DCE5E0] bg-[#FAFDFB] p-6 text-center text-xs text-[#5B7068]">
              Tiada kelas didaftarkan lagi bagi sesi 2027. Tambah kelas di menu Pengurusan Kelas.
            </div>
          ) : (
            <>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={classPerformance} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EFEA" />
                    <XAxis dataKey="namaKelas" tick={{ fontSize: 11, fill: '#4B6058' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4B6058' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Menguasai" fill="#0B3B2E" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Bimbingan" fill="#C59B27" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="divide-y divide-[#EDF2EF] border-t border-[#EDF2EF] pt-2 text-xs">
                {classPerformance.map((c) => (
                  <div key={c.id} className="flex items-center justify-between py-2">
                    <div>
                      <span className="font-semibold text-[#0B3B2E]">{c.namaKelas}</span>
                      <span className="ml-2 text-[#5B7068]">({c.bilMurid} murid)</span>
                    </div>
                    <div className="font-mono text-[#3F534B] tabular-nums">
                      {c.sesi} sesi · <strong className="text-[#156C47]">{c.kadar}% menguasai</strong>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Prestasi Guru */}
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
              Statistik Prestasi Guru Tasmik
            </h2>
            <p className="text-xs text-[#5B7068]">
              Bilangan sesi yang dikendalikan dan kadar penguasaan murid bagi setiap guru
            </p>
          </div>
          {teacherPerformance.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-[#DCE5E0] bg-[#FAFDFB] p-6 text-center text-xs text-[#5B7068]">
              Tiada guru tasmik didaftarkan lagi bagi sesi 2027. Tambah guru di menu Pengurusan Guru.
            </div>
          ) : (
            <>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={teacherPerformance} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EFEA" />
                    <XAxis dataKey="namaPendek" tick={{ fontSize: 10, fill: '#4B6058' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4B6058' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Sesi" name="Jumlah Sesi" fill="#0B3B2E" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Menguasai" name="Selesai Menguasai" fill="#C59B27" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="divide-y divide-[#EDF2EF] border-t border-[#EDF2EF] pt-2 text-xs">
                {teacherPerformance.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-2">
                    <div className="min-w-0 pr-2">
                      <span className="font-semibold text-[#0B3B2E] truncate">{t.namaPenuh}</span>
                      <span className="ml-2 text-[#5B7068]">({t.muridSeliaan} murid)</span>
                    </div>
                    <div className="font-mono text-[#3F534B] tabular-nums shrink-0">
                      {t.Sesi} sesi · <strong className="text-[#156C47]">{t.kadar}%</strong>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Senarai Murid Perlu Bimbingan + Laporan Keseluruhan Sekolah */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E8EFEA] px-6 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                Senarai Murid Yang Memerlukan Bimbingan ({guidanceStudents.length})
              </h2>
              <p className="text-xs text-[#5B7068]">
                Murid berstatus Perlu Bimbingan atau rekod terkini Perlu Mengulang
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/murid')}
              className="text-xs font-semibold text-[#0B3B2E] hover:underline whitespace-nowrap"
            >
              Semua Murid
            </button>
          </div>
          <div className="divide-y divide-[#EDF2EF] max-h-[300px] overflow-y-auto">
            {guidanceStudents.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5B7068]">
                Tiada murid dalam kategori memerlukan bimbingan buat masa ini.
              </div>
            ) : (
              guidanceStudents.map(({ student, latest }) => {
                const cls = classes.find((c) => c.id === student.classId);
                const tch = teachers.find((t) => t.id === student.teacherId);
                const stage = formatStudentStageText(student, getSurahById(student.surahSemasaId).nama);
                return (
                  <div
                    key={student.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs hover:bg-[#F9FBFA]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#111C18]">{student.nama}</div>
                      <div className="text-[#5B7068]">
                        {cls?.namaKelas || '-'} · Guru: {tch?.nama || '-'} ·{' '}
                        {stage.primary} ({stage.secondary})
                      </div>
                      {latest && (
                        <div className="mt-0.5 text-[11px] text-[#6B8077] truncate max-w-md">
                          Catatan: {latest.teacherNotes}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <GeneralStatusText status={student.status} />
                      <button
                        type="button"
                        onClick={() => navigate(`/sejarah-tasmik/${student.id}`)}
                        className="rounded-md border border-[#D4DFD9] px-2.5 py-1 text-[11px] font-semibold text-[#0B3B2E] hover:bg-[#EEF5F2]"
                      >
                        Sejarah
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Laporan Keseluruhan Sekolah */}
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
              Laporan Keseluruhan Sekolah
            </h2>
            <p className="text-xs text-[#5B7068]">
              {schoolSettings.namaSekolah} ({schoolSettings.kodSekolah})
            </p>

            <div className="mt-4 divide-y divide-[#EDF2EF] rounded-lg border border-[#E5ECE8] text-xs">
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#4B6058]">Kadar Penguasaan Sekolah</span>
                <span className="font-mono font-bold text-[#156C47]">{kpis.masteryPct}%</span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#4B6058]">Jumlah Ayat / Ms Disemak</span>
                <span className="font-mono font-bold text-[#0B3B2E]">{kpis.totalAyat}</span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#4B6058]">Sesi Perlu Mengulang</span>
                <span className="font-mono font-bold text-[#B42318]">{kpis.perluUlang} sesi</span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#4B6058]">Sasaran Tahunan Sekolah</span>
                <span className="font-mono font-bold text-[#9A7417]">
                  {schoolSettings.sasaranJuzukTahunan} Juzuk
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 pt-3 border-t border-[#EDF2EF]">
            <button
              type="button"
              onClick={() => navigate('/laporan')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A]"
            >
              <span>Buka Laporan Penuh</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#E6C567]" />
            </button>
            <button
              type="button"
              onClick={handleExportSchoolPDF}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFD9] px-3 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
            >
              <FileText className="h-3.5 w-3.5 text-[#B42318]" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={handleExportSchoolExcel}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFD9] px-3 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#156C47]" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFD9] px-3 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak</span>
            </button>
          </div>
        </div>
      </section>

      {/* Tren Bulanan & Taburan Status */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-6">
          <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
            Jumlah Sesi Tasmik Bulanan (2027)
          </h2>
          <p className="text-xs text-[#5B7068]">Kekerapan pelaksanaan tasmik sepanjang sesi akademik 2027</p>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EFEA" />
                <XAxis dataKey="bulan" tick={{ fontSize: 11, fill: '#4B6058' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4B6058' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="sesi"
                  name="Jumlah Sesi"
                  stroke="#0B3B2E"
                  strokeWidth={2}
                  fill="#0B3B2E"
                  fillOpacity={0.14}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE5E0] bg-white p-6">
          <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
            Taburan Status Bacaan
          </h2>
          <p className="text-xs text-[#5B7068]">Pecahan tahap penguasaan daripada keseluruhan sesi tasmik</p>
          {tasmiqRecords.length === 0 ? (
            <div className="mt-4 flex h-56 items-center justify-center rounded-lg border border-dashed border-[#DCE5E0] bg-[#FAFDFB] p-6 text-center text-xs text-[#5B7068]">
              Belum ada rekod bacaan untuk dipaparkan dalam graf taburan status.
            </div>
          ) : (
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={2}
                  >
                    {statusDistribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Jadual Aktiviti Tasmik Terkini */}
      <section className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
        <div className="flex items-center justify-between gap-2 border-b border-[#E8EFEA] px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
              Aktiviti Tasmik Terkini
            </h2>
            <p className="text-xs text-[#5B7068]">6 rekod semakan tasmik paling baharu di sekolah</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/rekod-tasmik')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3B2E] hover:underline whitespace-nowrap"
          >
            <span>Lihat Semua Rekod</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#EDF2EF] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                <th className="px-5 py-3">Tarikh</th>
                <th className="px-4 py-3">Murid</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Tahap / Bacaan</th>
                <th className="px-4 py-3">Status Bacaan</th>
                <th className="px-5 py-3">Catatan Guru</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF] text-xs">
              {recentRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-[#5B7068]">
                    Tiada rekod tasmik buat masa ini. Penyelaras boleh mendaftarkan kelas, guru dan murid untuk sesi 2027 terlebih dahulu.
                  </td>
                </tr>
              ) : (
                recentRecords.map((r) => {
                  const student = students.find((s) => s.id === r.studentId);
                  const cls = classes.find((c) => c.id === r.classId);
                  const readingFmt = formatReadingProgressText(r.reading);
                  return (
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
                          {student?.nama || '-'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-[#3F534B] whitespace-nowrap">
                        {cls?.namaKelas || '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium text-[#0B3B2E]">
                        {readingFmt.compact}
                      </td>
                      <td className="px-4 py-3">
                        <TasmikStatusText status={r.status} />
                      </td>
                      <td className="px-5 py-3 text-[#52665E] max-w-[240px] truncate">
                        {r.teacherNotes || '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
