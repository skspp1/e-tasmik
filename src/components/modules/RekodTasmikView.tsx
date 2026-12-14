import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye,
  FileSpreadsheet,
  FileText,
  History,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { getSurahById, QURAN_SURAHS } from '../../data/quranSurahs';
import {
  formatReadingProgressText,
  getOverallGradeFromAssessments,
  ReadingCategory,
  Role,
  TasmiqReadingStatus,
  TasmiqRecord,
} from '../../types/tasmik';
import { exportToExcel, exportToPDF } from '../../utils/exportReports';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { Pagination } from '../ui/Pagination';
import { AssessmentGradeText, TasmikStatusText } from '../ui/StatusText';
import { BorangTasmikDigital } from './BorangTasmikDigital';

interface RekodTasmikViewProps {
  externalAddTrigger: number;
  preselectedStudentId?: string;
}

export function RekodTasmikView({
  externalAddTrigger,
  preselectedStudentId,
}: RekodTasmikViewProps) {
  const {
    currentUser,
    tasmiqRecords,
    students,
    teachers,
    classes,
    deleteTasmiqRecord,
    notify,
  } = useTasmik();

  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [filterTarikh, setFilterTarikh] = useState('');
  const [filterKelas, setFilterKelas] = useState('all');
  const [filterMurid, setFilterMurid] = useState('all');
  const [filterKategori, setFilterKategori] = useState<'all' | ReadingCategory>('all');
  const [filterSurah, setFilterSurah] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [formMode, setFormMode] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TasmiqRecord | null>(null);
  const [viewingRecord, setViewingRecord] = useState<TasmiqRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<TasmiqRecord | null>(null);

  const role = currentUser?.role || Role.STUDENT;

  const scopedStudents = useMemo(() => {
    if (role === Role.ADMIN) return students;
    if (role === Role.TEACHER) {
      return students.filter((s) => s.teacherId === currentUser?.linkedEntityId);
    }
    return students.filter((s) => s.id === currentUser?.linkedEntityId);
  }, [students, role, currentUser]);

  const scopedRecords = useMemo(() => {
    const sorted = [...tasmiqRecords].sort((a, b) =>
      b.sessionDate.localeCompare(a.sessionDate)
    );
    if (role === Role.ADMIN) return sorted;
    if (role === Role.TEACHER) {
      return sorted.filter((r) => r.teacherId === currentUser?.linkedEntityId);
    }
    return sorted.filter((r) => r.studentId === currentUser?.linkedEntityId);
  }, [tasmiqRecords, role, currentUser]);

  useEffect(() => {
    if (externalAddTrigger > 0 && role !== Role.STUDENT) {
      setEditingRecord(null);
      setFormMode(true);
    }
  }, [externalAddTrigger, role]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedRecords.filter((r) => {
      if (filterTarikh && r.sessionDate !== filterTarikh) return false;
      if (filterKelas !== 'all' && r.classId !== filterKelas) return false;
      if (filterMurid !== 'all' && r.studentId !== filterMurid) return false;
      if (
        filterKategori !== 'all' &&
        (r.reading.readingCategory || 'Al-Quran') !== filterKategori
      ) {
        return false;
      }
      if (filterSurah !== 'all' && r.reading.surahNumber !== Number(filterSurah)) return false;
      if (filterStatus !== 'all' && r.status !== filterStatus) return false;
      if (q) {
        const sName = students.find((s) => s.id === r.studentId)?.nama.toLowerCase() || '';
        const tName = teachers.find((t) => t.id === r.teacherId)?.nama.toLowerCase() || '';
        const cName = classes.find((c) => c.id === r.classId)?.namaKelas.toLowerCase() || '';
        const readingText = formatReadingProgressText(r.reading);
        return (
          sName.includes(q) ||
          tName.includes(q) ||
          cName.includes(q) ||
          readingText.title.toLowerCase().includes(q) ||
          readingText.detail.toLowerCase().includes(q) ||
          r.teacherNotes.toLowerCase().includes(q) ||
          r.sessionDate.includes(q)
        );
      }
      return true;
    });
  }, [
    scopedRecords,
    students,
    teachers,
    classes,
    search,
    filterTarikh,
    filterKelas,
    filterMurid,
    filterKategori,
    filterSurah,
    filterStatus,
  ]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setFormMode(true);
  };

  const handleOpenEdit = (record: TasmiqRecord) => {
    setEditingRecord(record);
    setFormMode(true);
  };

  const handleViewStudentHistory = (studentId?: string) => {
    if (studentId) {
      navigate(`/sejarah-tasmik/${studentId}`);
    } else {
      navigate('/sejarah-tasmik');
    }
  };

  const handleExportPDF = () => {
    exportToPDF({
      title: 'Rekod Tasmik Bacaan Iqra & Al-Quran',
      subtitle: `Jumlah Rekod: ${filtered.length} sesi`,
      columns: [
        'Tarikh',
        'Nama Murid',
        'Kelas',
        'Guru',
        'Bacaan (Iqra / Juzuk / Surah)',
        'Keputusan',
        'Penilaian',
      ],
      rows: filtered.map((r) => [
        r.sessionDate,
        students.find((s) => s.id === r.studentId)?.nama || '-',
        classes.find((c) => c.id === r.classId)?.namaKelas || '-',
        teachers.find((t) => t.id === r.teacherId)?.nama || '-',
        formatReadingProgressText(r.reading).compact,
        r.status,
        getOverallGradeFromAssessments(r.assessments),
      ]),
      filename: 'rekod-tasmik-sekolah.pdf',
    });
    notify('Fail PDF rekod tasmik berjaya dimuat turun.');
  };

  const handleExportExcel = () => {
    exportToExcel({
      sheetName: 'Rekod Tasmik',
      title: 'Rekod Tasmik Bacaan Iqra & Al-Quran',
      headers: [
        'ID Rekod',
        'Tarikh Sesi',
        'Nama Murid',
        'Kelas',
        'Nama Guru',
        'Kategori',
        "Iqra' (1-6)",
        'Juzuk (1-30)',
        'Muka Surat',
        'Nama Surah',
        'Ayat Mula',
        'Ayat Akhir',
        'Jenis Bacaan',
        'Kelancaran',
        'Tajwid',
        'Makhraj',
        'Sebutan',
        'Kefasihan',
        'Keputusan Tasmik',
        'Catatan Guru',
      ],
      rows: filtered.map((r) => {
        const cat = r.reading.readingCategory || 'Al-Quran';
        const msStr =
          r.reading.pageStart !== undefined
            ? r.reading.pageEnd && r.reading.pageEnd !== r.reading.pageStart
              ? `${r.reading.pageStart}-${r.reading.pageEnd}`
              : `${r.reading.pageStart}`
            : '-';
        return [
          r.recordId,
          r.sessionDate,
          students.find((s) => s.id === r.studentId)?.nama || '-',
          classes.find((c) => c.id === r.classId)?.namaKelas || '-',
          teachers.find((t) => t.id === r.teacherId)?.nama || '-',
          cat,
          cat === 'Iqra' ? r.reading.iqraLevel || 1 : '-',
          cat === 'Al-Quran' ? r.reading.juzukNumber || getSurahById(r.reading.surahNumber).juzukUtama : '-',
          msStr,
          cat === 'Al-Quran' ? r.reading.surahName : '-',
          cat === 'Al-Quran' ? r.reading.startAyah : '-',
          cat === 'Al-Quran' ? r.reading.endAyah : '-',
          r.reading.readingType,
          r.assessments.fluency,
          r.assessments.tajwid,
          r.assessments.makhraj,
          r.assessments.pronunciation,
          r.assessments.fluencyQuality,
          r.status,
          r.teacherNotes,
        ];
      }),
      filename: 'rekod-tasmik-sekolah.xlsx',
    });
    notify('Fail Excel rekod tasmik berjaya dimuat turun.');
  };

  if (formMode && role !== Role.STUDENT) {
    return (
      <BorangTasmikDigital
        editingRecord={editingRecord}
        initialStudentId={
          preselectedStudentId || (filterMurid !== 'all' ? filterMurid : undefined)
        }
        onCancel={() => {
          setFormMode(false);
          setEditingRecord(null);
        }}
        onSaved={() => {
          setFormMode(false);
          setEditingRecord(null);
        }}
        onViewHistory={(stdId) => handleViewStudentHistory(stdId)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
            {role === Role.STUDENT
              ? 'Sejarah Rekod Tasmik Saya'
              : 'Rekod Tasmik Digital Guru'}
          </h1>
          <p className="mt-1 text-sm text-[#52665E]">
            {role === Role.STUDENT
              ? 'Rekod bacaan al-Quran anda yang telah disahkan oleh guru tasmik.'
              : 'Borang rekod tasmik 5 bahagian, penilaian 5 aspek dan sejarah bacaan murid.'}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleViewStudentHistory(filterMurid !== 'all' ? filterMurid : undefined)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C59B27] bg-[#FBF7EA] px-3.5 py-2 text-xs font-bold text-[#0B3B2E] hover:bg-[#F5ECD2] whitespace-nowrap"
          >
            <History className="h-3.5 w-3.5 text-[#9A7417]" />
            <span>LIHAT SEJARAH</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5 text-[#0B3B2E]" />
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
          {role !== Role.STUDENT && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F4C3A] whitespace-nowrap"
            >
              <Plus className="h-4 w-4 text-[#E6C567]" />
              <span>TAMBAH REKOD</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters: Carian, Tarikh, Kelas, Murid, Surah, Keputusan */}
      <div className="no-print rounded-xl border border-[#DCE5E0] bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8077]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari murid, surah, guru atau catatan..."
              className="w-full rounded-lg border border-[#D4DFD9] bg-white py-2 pl-9 pr-3 text-xs text-[#111C18] outline-none focus:border-[#0B3B2E]"
            />
          </div>

          <input
            type="date"
            value={filterTarikh}
            onChange={(e) => {
              setFilterTarikh(e.target.value);
              setPage(1);
            }}
            aria-label="Tapis mengikut tarikh"
            className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 font-mono text-xs text-[#21352D] outline-none focus:border-[#0B3B2E]"
          />

          {role !== Role.STUDENT && (
            <select
              value={filterKelas}
              onChange={(e) => {
                setFilterKelas(e.target.value);
                setPage(1);
              }}
              aria-label="Tapis mengikut kelas"
              className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
            >
              <option value="all">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.namaKelas}
                </option>
              ))}
            </select>
          )}

          {role !== Role.STUDENT && (
            <select
              value={filterMurid}
              onChange={(e) => {
                setFilterMurid(e.target.value);
                setPage(1);
              }}
              aria-label="Tapis mengikut murid"
              className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
            >
              <option value="all">Semua Murid</option>
              {scopedStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F5F3] p-1">
            {[
              'all',
              TasmiqReadingStatus.SELESAI_MENGUASAI,
              TasmiqReadingStatus.SELESAI_PEMBETULAN,
              TasmiqReadingStatus.PERLU_MENGULANG,
              TasmiqReadingStatus.BELUM_SELESAI,
            ].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setFilterStatus(st);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filterStatus === st
                    ? 'bg-white font-semibold text-[#0B3B2E] shadow-xs'
                    : 'text-[#52665E] hover:text-[#0B3B2E]'
                }`}
              >
                {st === 'all' ? 'Semua Keputusan' : st}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterKategori}
              onChange={(e) => {
                setFilterKategori(e.target.value as 'all' | ReadingCategory);
                setPage(1);
              }}
              aria-label="Tapis kategori bacaan"
              className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-1.5 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
            >
              <option value="all">Semua Kategori</option>
              <option value="Iqra">Iqra&apos; (1–6)</option>
              <option value="Al-Quran">Al-Quran (Juzuk 1–30)</option>
            </select>

            <select
              value={filterSurah}
              onChange={(e) => {
                setFilterSurah(e.target.value);
                setPage(1);
              }}
              aria-label="Tapis mengikut surah"
              className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-1.5 text-xs font-medium text-[#21352D] outline-none focus:border-[#0B3B2E]"
            >
              <option value="all">Semua Surah (114)</option>
              {QURAN_SURAHS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id}. {s.nama}
                </option>
              ))}
            </select>

            {(filterTarikh || filterKelas !== 'all' || filterMurid !== 'all' || filterKategori !== 'all' || filterSurah !== 'all' || filterStatus !== 'all' || search) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFilterTarikh('');
                  setFilterKelas('all');
                  setFilterMurid('all');
                  setFilterKategori('all');
                  setFilterSurah('all');
                  setFilterStatus('all');
                  setPage(1);
                }}
                className="text-xs font-semibold text-[#0B3B2E] hover:underline whitespace-nowrap"
              >
                Set Semula Penapis
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5ECE8] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                <th className="px-5 py-3.5 whitespace-nowrap">Tarikh</th>
                <th className="px-4 py-3.5">Murid &amp; Kelas</th>
                <th className="px-4 py-3.5">Guru</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Tahap / Bacaan</th>
                <th className="px-4 py-3.5">Keputusan Tasmik</th>
                <th className="px-4 py-3.5">Penilaian (5 Aspek)</th>
                <th className="px-4 py-3.5">Catatan Guru</th>
                <th className="px-5 py-3.5 text-right whitespace-nowrap">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF] text-xs">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-[#5B7068]">
                    Tiada rekod tasmik yang sepadan dijumpai.
                  </td>
                </tr>
              ) : (
                paginated.map((r) => {
                  const student = students.find((s) => s.id === r.studentId);
                  const teacher = teachers.find((t) => t.id === r.teacherId);
                  const cls = classes.find((c) => c.id === r.classId);
                  const readingInfo = formatReadingProgressText(r.reading);
                  const overallGrade = getOverallGradeFromAssessments(r.assessments);
                  return (
                    <tr key={r.id} className="hover:bg-[#F9FBFA]">
                      <td className="px-5 py-3.5 font-mono text-[#3F534B] tabular-nums whitespace-nowrap">
                        {r.sessionDate}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#111C18]">{student?.nama || '-'}</div>
                        <div className="text-[11px] text-[#60756D]">
                          {cls?.namaKelas || '-'} · {r.reading.readingType}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#3F534B]">{teacher?.nama || '-'}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-medium text-[#0B3B2E]">{readingInfo.title}</div>
                        <div className="font-mono text-[11px] text-[#60756D] tabular-nums">
                          {readingInfo.detail}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <TasmikStatusText status={r.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <AssessmentGradeText grade={overallGrade} />
                        <div className="mt-0.5 text-[11px] text-[#60756D]">
                          Lancar: {r.assessments.fluency} · Tajwid: {r.assessments.tajwid}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#42574F] max-w-[200px]">
                        <p className="line-clamp-2">{r.teacherNotes}</p>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingRecord(r)}
                            title="Lihat Butiran 5 Aspek"
                            className="rounded-lg p-2 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleViewStudentHistory(r.studentId)}
                            title="Lihat Sejarah Murid"
                            className="rounded-lg p-2 text-[#9A7417] hover:bg-[#FBF7EA]"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          {role !== Role.STUDENT && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(r)}
                                title="Kemas Kini Rekod"
                                className="rounded-lg p-2 text-[#465B53] hover:bg-[#EDF3F0] hover:text-[#0B3B2E]"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingRecord(r)}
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

      {/* View Record Detail Modal */}
      <Modal
        open={Boolean(viewingRecord)}
        onClose={() => setViewingRecord(null)}
        title="Butiran Penuh Rekod Tasmik"
        subtitle={viewingRecord ? `${viewingRecord.sessionDate} · ID: ${viewingRecord.recordId}` : ''}
        maxWidthClass="max-w-xl"
      >
        {viewingRecord && (
          <div className="space-y-4 text-xs">
            <div>
              <h3 className="font-display text-base font-bold text-[#0B3B2E]">
                {students.find((s) => s.id === viewingRecord.studentId)?.nama || '-'}
              </h3>
              <p className="text-[#5B7068]">
                {classes.find((c) => c.id === viewingRecord.classId)?.namaKelas || '-'} · Guru:{' '}
                {teachers.find((t) => t.id === viewingRecord.teacherId)?.nama || '-'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 border-y border-[#E6ECE9] py-4">
              <div>
                <span className="text-[#5B7068]">Tahap &amp; Bacaan</span>
                <p className="mt-0.5 font-semibold text-[#111C18]">
                  {formatReadingProgressText(viewingRecord.reading).title} ·{' '}
                  {formatReadingProgressText(viewingRecord.reading).detail}
                </p>
              </div>
              <div>
                <span className="text-[#5B7068]">Jenis Bacaan</span>
                <p className="mt-0.5 font-medium text-[#111C18]">
                  {viewingRecord.reading.readingType}
                </p>
              </div>
              <div>
                <span className="text-[#5B7068]">Keputusan Tasmik</span>
                <div className="mt-0.5">
                  <TasmikStatusText status={viewingRecord.status} />
                </div>
              </div>
              <div>
                <span className="text-[#5B7068]">Penilaian Keseluruhan</span>
                <div className="mt-0.5">
                  <AssessmentGradeText
                    grade={getOverallGradeFromAssessments(viewingRecord.assessments)}
                  />
                </div>
              </div>
            </div>

            <div>
              <span className="font-semibold text-[#0B3B2E]">Penilaian Guru (5 Aspek Bacaan)</span>
              <div className="mt-2 divide-y divide-[#EDF2EF] rounded-lg border border-[#E5ECE8]">
                <div className="flex items-center justify-between px-3.5 py-2">
                  <span>1. Kelancaran bacaan</span>
                  <AssessmentGradeText grade={viewingRecord.assessments.fluency} />
                </div>
                <div className="flex items-center justify-between px-3.5 py-2">
                  <span>2. Ketepatan tajwid</span>
                  <AssessmentGradeText grade={viewingRecord.assessments.tajwid} />
                </div>
                <div className="flex items-center justify-between px-3.5 py-2">
                  <span>3. Makhraj huruf</span>
                  <AssessmentGradeText grade={viewingRecord.assessments.makhraj} />
                </div>
                <div className="flex items-center justify-between px-3.5 py-2">
                  <span>4. Sebutan huruf</span>
                  <AssessmentGradeText grade={viewingRecord.assessments.pronunciation} />
                </div>
                <div className="flex items-center justify-between px-3.5 py-2">
                  <span>5. Kefasihan bacaan</span>
                  <AssessmentGradeText grade={viewingRecord.assessments.fluencyQuality} />
                </div>
              </div>
            </div>

            <div>
              <span className="font-semibold text-[#0B3B2E]">Catatan Guru</span>
              <p className="mt-1.5 rounded-lg border border-[#E5ECE8] bg-[#F8FAF9] p-3 text-sm leading-relaxed text-[#243730]">
                {viewingRecord.teacherNotes}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const stdId = viewingRecord.studentId;
                  setViewingRecord(null);
                  handleViewStudentHistory(stdId);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C59B27] bg-[#FBF7EA] px-3.5 py-2 text-xs font-bold text-[#0B3B2E] hover:bg-[#F5ECD2]"
              >
                <History className="h-3.5 w-3.5 text-[#9A7417]" />
                <span>LIHAT SEJARAH MURID</span>
              </button>
              <div className="flex items-center gap-2">
                {role !== Role.STUDENT && (
                  <button
                    type="button"
                    onClick={() => {
                      const rec = viewingRecord;
                      setViewingRecord(null);
                      handleOpenEdit(rec);
                    }}
                    className="rounded-lg border border-[#D4DFD9] px-3.5 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
                  >
                    KEMAS KINI
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewingRecord(null)}
                  className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A]"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingRecord)}
        onClose={() => setDeletingRecord(null)}
        onConfirm={() => deletingRecord && deleteTasmiqRecord(deletingRecord.id)}
        title="Padam Rekod Tasmik?"
        description="Adakah anda pasti mahu memadam rekod tasmik ini daripada senarai?"
      />
    </div>
  );
}
