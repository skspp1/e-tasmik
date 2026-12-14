import { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { getSurahById } from '../../data/quranSurahs';
import { formatStudentStageText, Role, TasmiqReadingStatus } from '../../types/tasmik';
import { exportToExcel, exportToPDF } from '../../utils/exportReports';
import { Pagination } from '../ui/Pagination';
import { GeneralStatusText } from '../ui/StatusText';

type ReportType = 'individu' | 'kelas' | 'guru' | 'sekolah' | 'bulanan' | 'bimbingan';

const REPORT_TABS: { id: ReportType; label: string; adminOnly?: boolean }[] = [
  { id: 'individu', label: '1. Prestasi Individu Murid' },
  { id: 'kelas', label: '2. Prestasi Kelas' },
  { id: 'guru', label: '3. Prestasi Guru' },
  { id: 'sekolah', label: '4. Keseluruhan Sekolah', adminOnly: true },
  { id: 'bulanan', label: '5. Rekod Mengikut Bulan' },
  { id: 'bimbingan', label: '6. Murid Perlu Bimbingan' },
];

export function LaporanView() {
  const {
    currentUser,
    students,
    teachers,
    classes,
    tasmiqRecords,
    assessments,
    schoolSettings,
    notify,
  } = useTasmik();

  const [reportType, setReportType] = useState<ReportType>('individu');
  const [filterKelas, setFilterKelas] = useState('all');
  const [filterGuru, setFilterGuru] = useState('all');
  const [filterMurid, setFilterMurid] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const role = currentUser?.role || Role.TEACHER;
  const isTeacher = role === Role.TEACHER;

  const scopedStudents = useMemo(() => {
    return students.filter((s) => {
      if (isTeacher && s.teacherId !== currentUser?.linkedEntityId) return false;
      if (filterKelas !== 'all' && s.classId !== filterKelas) return false;
      if (filterGuru !== 'all' && s.teacherId !== filterGuru) return false;
      if (filterMurid !== 'all' && s.id !== filterMurid) return false;
      return true;
    });
  }, [students, isTeacher, currentUser, filterKelas, filterGuru, filterMurid]);

  const scopedRecords = useMemo(() => {
    const allowedIds = new Set(scopedStudents.map((s) => s.id));
    return tasmiqRecords.filter((r) => {
      if (!allowedIds.has(r.studentId)) return false;
      if (dateFrom && r.sessionDate < dateFrom) return false;
      if (dateTo && r.sessionDate > dateTo) return false;
      return true;
    });
  }, [tasmiqRecords, scopedStudents, dateFrom, dateTo]);

  // Build table columns & rows dynamically for each of the 6 reports
  const reportData = useMemo(() => {
    if (reportType === 'individu') {
      const headers = ['ID Murid', 'Nama Murid', 'Kelas', 'Guru Tasmik', 'Tahap Semasa', 'Bil. Sesi', 'Kadar Menguasai'];
      const rows = scopedStudents.map((s) => {
        const recs = scopedRecords.filter((r) => r.studentId === s.id);
        const master = recs.filter(
          (r) =>
            r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
            r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
        ).length;
        const pct = recs.length > 0 ? Math.round((master / recs.length) * 100) : 0;
        const stg = formatStudentStageText(s, getSurahById(s.surahSemasaId).nama);
        return [
          s.studentCode,
          s.nama,
          classes.find((c) => c.id === s.classId)?.namaKelas || '-',
          teachers.find((t) => t.id === s.teacherId)?.nama || '-',
          `${stg.primary} (${stg.secondary})`,
          recs.length,
          `${pct}%`,
        ];
      });
      return { title: 'Laporan Prestasi Individu Murid', headers, rows };
    }

    if (reportType === 'kelas') {
      const headers = ['Nama Kelas', 'Tahun', 'Guru Pembimbing', 'Bil. Murid', 'Sesi Tasmik', 'Jumlah Ayat/Ms', 'Kadar Menguasai'];
      const rows = classes
        .filter((c) => filterKelas === 'all' || c.id === filterKelas)
        .map((c) => {
          const clsStudents = scopedStudents.filter((s) => s.classId === c.id);
          const recs = scopedRecords.filter((r) => r.classId === c.id);
          const master = recs.filter(
            (r) =>
              r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
              r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
          ).length;
          const ayat = recs.reduce(
            (sum, r) => sum + (r.reading.endAyah - r.reading.startAyah + 1),
            0
          );
          const pct = recs.length > 0 ? Math.round((master / recs.length) * 100) : 0;
          return [
            c.namaKelas,
            c.tahunTingkatan,
            teachers.find((t) => t.id === c.teacherId)?.nama || '-',
            clsStudents.length,
            recs.length,
            ayat,
            `${pct}%`,
          ];
        });
      return { title: 'Laporan Prestasi Mengikut Kelas', headers, rows };
    }

    if (reportType === 'guru') {
      const headers = ['ID Guru', 'Nama Guru', 'Status', 'Murid Seliaan', 'Sesi Direkod', 'Penilaian Disahkan', 'Kadar Menguasai'];
      const targetTeachers = isTeacher
        ? teachers.filter((t) => t.id === currentUser?.linkedEntityId)
        : teachers.filter((t) => filterGuru === 'all' || t.id === filterGuru);
      const rows = targetTeachers.map((t) => {
        const stdCount = students.filter((s) => s.teacherId === t.id).length;
        const recs = scopedRecords.filter((r) => r.teacherId === t.id);
        const asmCount = assessments.filter((a) => a.teacherId === t.id).length;
        const master = recs.filter(
          (r) =>
            r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
            r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
        ).length;
        const pct = recs.length > 0 ? Math.round((master / recs.length) * 100) : 0;
        return [t.teacherCode, t.nama, t.status, stdCount, recs.length, asmCount, `${pct}%`];
      });
      return { title: 'Laporan Prestasi Guru Tasmik', headers, rows };
    }

    if (reportType === 'sekolah') {
      const headers = ['Metrik Sekolah', 'Nilai Semasa', 'Perincian'];
      const master = scopedRecords.filter(
        (r) =>
          r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
          r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
      ).length;
      const perluUlang = scopedRecords.filter(
        (r) => r.status === TasmiqReadingStatus.PERLU_MENGULANG
      ).length;
      const totalAyat = scopedRecords.reduce(
        (s, r) => s + (r.reading.endAyah - r.reading.startAyah + 1),
        0
      );
      const rows: (string | number)[][] = [
        ['Jumlah Murid Berdaftar', students.length, `${students.filter((s) => s.status === 'Aktif').length} aktif`],
        ['Jumlah Guru Tasmik', teachers.length, `${teachers.filter((t) => t.status === 'Aktif').length} bertugas`],
        ['Jumlah Kelas', classes.length, 'Keseluruhan tahun persekolahan'],
        ['Jumlah Sesi Tasmik', scopedRecords.length, `${master} selesai menguasai/pembetulan`],
        ['Sesi Perlu Mengulang', perluUlang, 'Memerlukan tindakan susulan guru'],
        ['Jumlah Ayat / Ms Disemak', totalAyat, 'Sepanjang tempoh ditapis'],
        ['Penilaian 5 Aspek Disahkan', assessments.length, 'Semakan rasmi guru'],
      ];
      return { title: 'Laporan Keseluruhan Sekolah', headers, rows };
    }

    if (reportType === 'bulanan') {
      const monthMap = new Map<
        string,
        { sesi: number; menguasai: number; ulang: number; ayat: number }
      >();
      scopedRecords.forEach((r) => {
        const ym = r.sessionDate.slice(0, 7);
        const cur = monthMap.get(ym) || { sesi: 0, menguasai: 0, ulang: 0, ayat: 0 };
        cur.sesi += 1;
        if (
          r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
          r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
        ) {
          cur.menguasai += 1;
        }
        if (r.status === TasmiqReadingStatus.PERLU_MENGULANG) cur.ulang += 1;
        cur.ayat += r.reading.endAyah - r.reading.startAyah + 1;
        monthMap.set(ym, cur);
      });
      const headers = ['Bulan (YYYY-MM)', 'Jumlah Sesi', 'Selesai Menguasai', 'Perlu Mengulang', 'Jumlah Ayat/Ms', 'Kadar Menguasai'];
      const rows = Array.from(monthMap.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([bulan, v]) => [
          bulan,
          v.sesi,
          v.menguasai,
          v.ulang,
          v.ayat,
          `${v.sesi > 0 ? Math.round((v.menguasai / v.sesi) * 100) : 0}%`,
        ]);
      return { title: 'Laporan Rekod Tasmik Mengikut Bulan', headers, rows };
    }

    // 6. Murid yang memerlukan bimbingan
    const guidanceStudents = scopedStudents.filter((s) => {
      if (s.status === 'Perlu Bimbingan') return true;
      const latestRec = scopedRecords
        .filter((r) => r.studentId === s.id)
        .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))[0];
      return latestRec?.status === TasmiqReadingStatus.PERLU_MENGULANG;
    });
    const headers = ['ID Murid', 'Nama Murid', 'Kelas', 'Guru Tasmik', 'Tahap Semasa', 'Status', 'Catatan Terkini'];
    const rows = guidanceStudents.map((s) => {
      const latestRec = scopedRecords
        .filter((r) => r.studentId === s.id)
        .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))[0];
      const stg = formatStudentStageText(s, getSurahById(s.surahSemasaId).nama);
      return [
        s.studentCode,
        s.nama,
        classes.find((c) => c.id === s.classId)?.namaKelas || '-',
        teachers.find((t) => t.id === s.teacherId)?.nama || '-',
        `${stg.primary} (${stg.secondary})`,
        s.status,
        latestRec?.teacherNotes || 'Memerlukan pemantauan berkala',
      ];
    });
    return { title: 'Laporan Murid Yang Memerlukan Bimbingan', headers, rows };
  }, [
    reportType,
    scopedStudents,
    scopedRecords,
    classes,
    teachers,
    students,
    assessments,
    filterKelas,
    filterGuru,
    isTeacher,
    currentUser,
  ]);

  const paginatedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return reportData.rows.slice(start, start + pageSize);
  }, [reportData.rows, page]);

  const handleExportPDF = () => {
    exportToPDF({
      title: reportData.title,
      schoolName: schoolSettings.namaSekolah,
      subtitle:
        dateFrom || dateTo
          ? `Tempoh: ${dateFrom || 'Awal'} hingga ${dateTo || 'Terkini'}`
          : 'Tempoh: Keseluruhan Rekod',
      columns: reportData.headers,
      rows: reportData.rows,
      filename: `laporan-${reportType}-etasmiq.pdf`,
    });
    notify(`${reportData.title} berjaya dieksport ke PDF.`);
  };

  const handleExportExcel = () => {
    exportToExcel({
      sheetName: reportType.toUpperCase(),
      title: reportData.title,
      headers: reportData.headers,
      rows: reportData.rows,
      filename: `laporan-${reportType}-etasmiq.xlsx`,
    });
    notify(`${reportData.title} berjaya dieksport ke Excel.`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
            Modul Laporan Prestasi
          </h1>
          <p className="mt-1 text-sm text-[#52665E]">
            Jana 6 kategori laporan prestasi rasmi dengan eksport PDF, Excel dan cetakan terus.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD9] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5] whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak Laporan</span>
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD9] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5] whitespace-nowrap"
          >
            <FileText className="h-4 w-4 text-[#B42318]" />
            <span>Eksport PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A] whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#E6C567]" />
            <span>Eksport Excel</span>
          </button>
        </div>
      </div>

      {/* Report Category Tabs */}
      <div className="no-print flex flex-wrap gap-1.5 rounded-xl border border-[#DCE5E0] bg-white p-2">
        {REPORT_TABS.filter((t) => !t.adminOnly || role === Role.ADMIN).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setReportType(tab.id);
              setPage(1);
            }}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              reportType === tab.id
                ? 'bg-[#0B3B2E] text-white'
                : 'text-[#465B53] hover:bg-[#F3F7F5] hover:text-[#0B3B2E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-[#DCE5E0] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="block text-[11px] font-semibold text-[#4B6058]">Tarikh Mula</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full rounded-lg border border-[#D4DFD9] px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[#0B3B2E]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#4B6058]">Tarikh Akhir</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full rounded-lg border border-[#D4DFD9] px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[#0B3B2E]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#4B6058]">Kelas</label>
          <select
            value={filterKelas}
            onChange={(e) => {
              setFilterKelas(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full rounded-lg border border-[#D4DFD9] px-2.5 py-1.5 text-xs outline-none focus:border-[#0B3B2E]"
          >
            <option value="all">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.namaKelas}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#4B6058]">Guru</label>
          <select
            disabled={isTeacher}
            value={isTeacher ? currentUser?.linkedEntityId || 'all' : filterGuru}
            onChange={(e) => {
              setFilterGuru(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full rounded-lg border border-[#D4DFD9] px-2.5 py-1.5 text-xs outline-none focus:border-[#0B3B2E] disabled:bg-[#F5F8F6]"
          >
            <option value="all">Semua Guru</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nama}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#4B6058]">Murid</label>
          <select
            value={filterMurid}
            onChange={(e) => {
              setFilterMurid(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full rounded-lg border border-[#D4DFD9] px-2.5 py-1.5 text-xs outline-none focus:border-[#0B3B2E]"
          >
            <option value="all">Semua Murid</option>
            {students
              .filter((s) => !isTeacher || s.teacherId === currentUser?.linkedEntityId)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* Report Output Table */}
      <div className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
        <div className="border-b border-[#E5ECE8] px-6 py-4">
          <h2 className="font-display text-base font-bold text-[#0B3B2E]">{reportData.title}</h2>
          <p className="text-xs text-[#5B7068]">
            {schoolSettings.namaSekolah} · {reportData.rows.length} baris rekod
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5ECE8] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                {reportData.headers.map((h) => (
                  <th key={h} className="px-4 py-3.5 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF] text-xs">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={reportData.headers.length}
                    className="px-6 py-12 text-center text-sm text-[#5B7068]"
                  >
                    Tiada data laporan sepadan dengan penapis yang dipilih.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-[#F9FBFA]">
                    {row.map((cell, cIdx) => {
                      const val = String(cell);
                      return (
                        <td key={cIdx} className="px-4 py-3 text-[#243730]">
                          {val === 'Perlu Bimbingan' || val === 'Aktif' || val === 'Tidak Aktif' ? (
                            <GeneralStatusText status={val} />
                          ) : (
                            <span className={typeof cell === 'number' ? 'font-mono tabular-nums font-medium' : ''}>
                              {val}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="no-print">
          <Pagination
            currentPage={page}
            totalItems={reportData.rows.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      </div>
    </div>
  );
}
