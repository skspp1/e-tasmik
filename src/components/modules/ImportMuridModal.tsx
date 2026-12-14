import React, { useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  Square,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { BulkImportStudentInput, useTasmik } from '../../context/TasmikContext';
import {
  IQRA_LEVELS,
  JUZUK_NUMBERS,
  PRIMARY_YEAR_LEVELS,
  ReadingCategory,
} from '../../types/tasmik';
import {
  downloadStudentImportTemplateExcel,
  ParsedImportStudentRow,
  parseStudentsFromFile,
} from '../../utils/importStudents';
import { Modal } from '../ui/Modal';

interface ImportMuridModalProps {
  open: boolean;
  onClose: () => void;
}

type ModalTab = 'file' | 'existing';

export function ImportMuridModal({ open, onClose }: ImportMuridModalProps) {
  const {
    currentUser,
    students,
    classes,
    importStudentsBulk,
    assignStudentsToTeacher,
    notify,
  } = useTasmik();

  const [tab, setTab] = useState<ModalTab>('file');
  const [fileName, setFileName] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [rows, setRows] = useState<ParsedImportStudentRow[]>([]);
  const [rowSearch, setRowSearch] = useState('');

  // Target class selection for file import: 'from-file' | '__new__' | existing classId
  const [targetClassMode, setTargetClassMode] = useState<string>('from-file');
  const [newClassName, setNewClassName] = useState('');
  const [newClassYear, setNewClassYear] = useState<string>('Tahun 1');

  // Existing students selection tab
  const [existingClassFilter, setExistingClassFilter] = useState<string>('all');
  const [existingSearch, setExistingSearch] = useState('');
  const [selectedExistingIds, setSelectedExistingIds] = useState<string[]>([]);
  const [assignClassTarget, setAssignClassTarget] = useState<string>('keep');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const teacherEntityId = currentUser?.linkedEntityId || '';

  const resetModalState = () => {
    setFileName('');
    setParseError(null);
    setRows([]);
    setRowSearch('');
    setTargetClassMode('from-file');
    setNewClassName('');
    setNewClassYear('Tahun 1');
    setSelectedExistingIds([]);
    setExistingSearch('');
    setExistingClassFilter('all');
    setAssignClassTarget('keep');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    resetModalState();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setParseError(null);
    setFileName(file.name);
    try {
      const parsed = await parseStudentsFromFile(file);
      if (parsed.length === 0) {
        setParseError(
          'Tiada nama murid ditemui dalam fail ini. Sila pastikan fail mengandungi jadual atau senarai nama murid.'
        );
        setRows([]);
      } else {
        setRows(parsed);
      }
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'Gagal membaca fail yang dimuat naik.'
      );
      setRows([]);
    } finally {
      setParsing(false);
    }
  };

  const handleAddManualRow = () => {
    const fallbackClass =
      targetClassMode !== 'from-file' && targetClassMode !== '__new__'
        ? classes.find((c) => c.id === targetClassMode)
        : undefined;
    setRows((prev) => [
      ...prev,
      {
        rowKey: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        selected: true,
        nama: '',
        className:
          targetClassMode === '__new__'
            ? newClassName
            : fallbackClass?.namaKelas || '',
        tahunTingkatan:
          targetClassMode === '__new__'
            ? newClassYear
            : fallbackClass?.tahunTingkatan || 'Tahun 1',
        noPengenalan: '',
        tahapBacaan: 'Iqra',
        iqraSemasa: 1,
        juzukSemasa: 1,
        mukaSuratSemasa: 1,
      },
    ]);
  };

  const updateRow = (rowKey: string, patch: Partial<ParsedImportStudentRow>) => {
    setRows((prev) => prev.map((r) => (r.rowKey === rowKey ? { ...r, ...patch } : r)));
  };

  const removeRow = (rowKey: string) => {
    setRows((prev) => prev.filter((r) => r.rowKey !== rowKey));
  };

  const filteredRows = useMemo(() => {
    const q = rowSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.nama.toLowerCase().includes(q) ||
        r.className.toLowerCase().includes(q) ||
        r.tahunTingkatan.toLowerCase().includes(q)
    );
  }, [rows, rowSearch]);

  const selectedRowsCount = rows.filter((r) => r.selected && r.nama.trim().length > 0).length;
  const allFilteredSelected =
    filteredRows.length > 0 && filteredRows.every((r) => r.selected);

  const toggleSelectAllFiltered = () => {
    const targetKeys = new Set(filteredRows.map((r) => r.rowKey));
    const nextVal = !allFilteredSelected;
    setRows((prev) =>
      prev.map((r) => (targetKeys.has(r.rowKey) ? { ...r, selected: nextVal } : r))
    );
  };

  const handleConfirmFileImport = () => {
    if (targetClassMode === '__new__' && !newClassName.trim()) {
      notify('Sila masukkan nama kelas baharu yang ingin dicipta.', 'error');
      return;
    }

    const chosenRows = rows.filter((r) => r.selected && r.nama.trim().length > 0);
    if (chosenRows.length === 0) {
      notify('Sila pilih sekurang-kurangnya seorang murid yang mempunyai nama.', 'error');
      return;
    }

    const selectedClassObj =
      targetClassMode !== 'from-file' && targetClassMode !== '__new__'
        ? classes.find((c) => c.id === targetClassMode)
        : undefined;

    const payload: BulkImportStudentInput[] = chosenRows.map((r) => {
      let classId: string | undefined;
      let className: string | undefined;
      let tahunTingkatan = r.tahunTingkatan;

      if (targetClassMode === '__new__') {
        className = newClassName.trim();
        tahunTingkatan = newClassYear;
      } else if (selectedClassObj) {
        classId = selectedClassObj.id;
        tahunTingkatan = selectedClassObj.tahunTingkatan;
      } else {
        className = r.className.trim();
      }

      return {
        nama: r.nama.trim(),
        noPengenalan: r.noPengenalan.trim(),
        classId,
        className,
        tahunTingkatan,
        tahapBacaan: r.tahapBacaan,
        iqraSemasa: r.iqraSemasa,
        juzukSemasa: r.juzukSemasa,
        mukaSuratSemasa: r.mukaSuratSemasa,
      };
    });

    const result = importStudentsBulk(payload);
    if (result.importedCount > 0) {
      handleClose();
    }
  };

  // Existing school students available for teacher selection
  const filteredExistingStudents = useMemo(() => {
    const q = existingSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (existingClassFilter !== 'all' && s.classId !== existingClassFilter) return false;
      if (q) {
        const clsName = classes.find((c) => c.id === s.classId)?.namaKelas.toLowerCase() || '';
        return (
          s.nama.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          clsName.includes(q)
        );
      }
      return true;
    });
  }, [students, classes, existingClassFilter, existingSearch]);

  const toggleExistingStudent = (id: string) => {
    setSelectedExistingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllExisting = () => {
    const visibleIds = filteredExistingStudents.map((s) => s.id);
    const allChosen = visibleIds.length > 0 && visibleIds.every((id) => selectedExistingIds.includes(id));
    if (allChosen) {
      setSelectedExistingIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedExistingIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleConfirmExistingAssign = () => {
    if (selectedExistingIds.length === 0) {
      notify('Sila pilih sekurang-kurangnya seorang murid.', 'error');
      return;
    }
    const targetCls = assignClassTarget === 'keep' ? undefined : assignClassTarget;
    assignStudentsToTeacher(selectedExistingIds, targetCls);
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import & Pilih Murid Tasmik (Word / Excel)"
      subtitle="Muat naik senarai murid daripada fail Word (.docx) atau Excel (.xlsx/.xls/.csv), kemudian pilih kelas dan nama murid yang anda tasmik."
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-5">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E6ECE9] pb-3">
          <button
            type="button"
            onClick={() => setTab('file')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'file'
                ? 'bg-[#0B3B2E] text-white'
                : 'border border-[#D4DFD9] bg-white text-[#32463E] hover:bg-[#F3F7F5]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import Pukal Fail Word / Excel</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('existing')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'existing'
                ? 'bg-[#0B3B2E] text-white'
                : 'border border-[#D4DFD9] bg-white text-[#32463E] hover:bg-[#F3F7F5]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Pilih Murid &amp; Kelas Sedia Ada ({students.length})</span>
          </button>
        </div>

        {tab === 'file' ? (
          <div className="space-y-5">
            {/* Step 1: Upload File + Template */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-dashed border-[#8DB2A2] bg-[#F8FBF9] p-4 lg:col-span-7">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0B3B2E]">
                      <FileSpreadsheet className="h-4 w-4 text-[#156C47]" />
                      <FileText className="h-4 w-4 text-[#1D4ED8]" />
                      <span>1. Muat Naik Fail Excel atau Word</span>
                    </div>
                    <p className="text-[11px] text-[#52665E]">
                      Menyokong jadual atau senarai dalam format <span className="font-mono font-semibold">.xlsx, .xls, .csv, .docx</span>.
                    </p>
                    {fileName && (
                      <p className="text-[11px] font-medium text-[#156C47]">
                        Fail dipilih: {fileName} ({rows.length} baris dikesan)
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv,.docx,.txt"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={parsing}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A] disabled:opacity-60"
                    >
                      <Upload className="h-3.5 w-3.5 text-[#E6C567]" />
                      <span>{parsing ? 'Membaca Fail...' : 'Pilih Fail'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={downloadStudentImportTemplateExcel}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
                    >
                      <Download className="h-3.5 w-3.5 text-[#C59B27]" />
                      <span>Templat Excel</span>
                    </button>
                  </div>
                </div>
                {parseError && (
                  <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {parseError}
                  </p>
                )}
              </div>

              {/* Step 2: Select Class for Tasmik */}
              <div className="rounded-xl border border-[#DCE5E0] bg-white p-4 space-y-3 lg:col-span-5">
                <label className="block text-xs font-semibold text-[#0B3B2E]">
                  2. Pilih Kelas Yang Ditasmik
                </label>
                <select
                  value={targetClassMode}
                  onChange={(e) => setTargetClassMode(e.target.value)}
                  className="w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs text-[#111C18] outline-none focus:border-[#0B3B2E]"
                >
                  <option value="from-file">
                    Ikut lajur kelas dalam fail (cipta automatik jika belum ada)
                  </option>
                  <option value="__new__">+ Cipta Kelas Baharu Untuk Kumpulan Ini</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.namaKelas} ({c.tahunTingkatan})
                    </option>
                  ))}
                </select>

                {targetClassMode === '__new__' && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Contoh: 2 Al-Farabi"
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                      className="rounded-lg border border-[#D4DFD9] px-3 py-1.5 text-xs outline-none focus:border-[#0B3B2E]"
                    />
                    <select
                      value={newClassYear}
                      onChange={(e) => setNewClassYear(e.target.value)}
                      className="rounded-lg border border-[#D4DFD9] px-3 py-1.5 text-xs outline-none focus:border-[#0B3B2E]"
                    >
                      {PRIMARY_YEAR_LEVELS.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* Step 3: Preview & Choose Student Names */}
            <div className="rounded-xl border border-[#DCE5E0] bg-white overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-[#E6ECE9] bg-[#F8FAF9] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-[#0B3B2E]">
                    3. Pilih Nama Murid Yang Anda Tasmik ({selectedRowsCount} daripada {rows.length} dipilih)
                  </h3>
                  <p className="text-[11px] text-[#5B7068]">
                    Tandakan murid dalam kumpulan tasmik anda sahaja dan semak kelas atau tahap bacaan sebelum simpan.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B8077]" />
                    <input
                      type="text"
                      value={rowSearch}
                      onChange={(e) => setRowSearch(e.target.value)}
                      placeholder="Cari nama dalam fail..."
                      className="w-44 rounded-lg border border-[#D4DFD9] bg-white py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-[#0B3B2E]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={toggleSelectAllFiltered}
                    disabled={filteredRows.length === 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFD9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B3B2E] hover:bg-[#F3F7F5] disabled:opacity-50"
                  >
                    {allFilteredSelected ? (
                      <CheckSquare className="h-3.5 w-3.5 text-[#0B3B2E]" />
                    ) : (
                      <Square className="h-3.5 w-3.5 text-[#6B8077]" />
                    )}
                    <span>{allFilteredSelected ? 'Nyahpilih Semua' : 'Pilih Semua'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddManualRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C59B27] bg-[#FBF7EA] px-2.5 py-1.5 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F5ECD2]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Baris</span>
                  </button>
                </div>
              </div>

              {rows.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#5B7068]">
                  Muat naik fail Word (<span className="font-mono">.docx</span>) atau Excel (<span className="font-mono">.xlsx</span>) di atas, atau klik <strong>Tambah Baris</strong> untuk memasukkan senarai nama murid secara terus.
                </div>
              ) : (
                <div className="max-h-[340px] overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 z-10 border-b border-[#E5ECE8] bg-[#F3F7F5] text-[11px] font-semibold text-[#4B6058]">
                      <tr>
                        <th className="w-10 px-3 py-2.5 text-center">Pilih</th>
                        <th className="min-w-[190px] px-3 py-2.5">Nama Murid</th>
                        <th className="min-w-[130px] px-3 py-2.5">Kelas</th>
                        <th className="min-w-[110px] px-3 py-2.5">Tahun</th>
                        <th className="min-w-[110px] px-3 py-2.5">Kategori</th>
                        <th className="min-w-[105px] px-3 py-2.5">Iqra&apos; / Juzuk</th>
                        <th className="w-20 px-3 py-2.5">M/S</th>
                        <th className="w-10 px-2 py-2.5"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2EF]">
                      {filteredRows.map((r) => {
                        const fixedClass =
                          targetClassMode !== 'from-file' && targetClassMode !== '__new__'
                            ? classes.find((c) => c.id === targetClassMode)
                            : undefined;

                        return (
                          <tr
                            key={r.rowKey}
                            className={r.selected ? 'bg-white' : 'bg-[#F9FBFA] opacity-65'}
                          >
                            <td className="px-3 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={r.selected}
                                onChange={(e) =>
                                  updateRow(r.rowKey, { selected: e.target.checked })
                                }
                                className="h-4 w-4 accent-[#0B3B2E]"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={r.nama}
                                placeholder="Nama penuh murid"
                                onChange={(e) =>
                                  updateRow(r.rowKey, { nama: e.target.value })
                                }
                                className="w-full rounded border border-[#D4DFD9] px-2.5 py-1 text-xs outline-none focus:border-[#0B3B2E]"
                              />
                            </td>
                            <td className="px-3 py-2">
                              {targetClassMode === 'from-file' ? (
                                <input
                                  type="text"
                                  value={r.className}
                                  placeholder="Contoh: 1 Al-Bukhari"
                                  onChange={(e) =>
                                    updateRow(r.rowKey, { className: e.target.value })
                                  }
                                  className="w-full rounded border border-[#D4DFD9] px-2.5 py-1 text-xs outline-none focus:border-[#0B3B2E]"
                                />
                              ) : (
                                <span className="font-medium text-[#0B3B2E]">
                                  {targetClassMode === '__new__'
                                    ? newClassName || '(Kelas Baharu)'
                                    : fixedClass?.namaKelas || '-'}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2">
                              <select
                                value={
                                  targetClassMode === '__new__'
                                    ? newClassYear
                                    : fixedClass
                                    ? fixedClass.tahunTingkatan
                                    : r.tahunTingkatan
                                }
                                disabled={targetClassMode !== 'from-file'}
                                onChange={(e) =>
                                  updateRow(r.rowKey, { tahunTingkatan: e.target.value })
                                }
                                className="w-full rounded border border-[#D4DFD9] bg-white px-2 py-1 text-xs outline-none focus:border-[#0B3B2E] disabled:bg-[#F5F8F6]"
                              >
                                {PRIMARY_YEAR_LEVELS.map((yr) => (
                                  <option key={yr} value={yr}>
                                    {yr}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-3 py-2">
                              <select
                                value={r.tahapBacaan}
                                onChange={(e) =>
                                  updateRow(r.rowKey, {
                                    tahapBacaan: e.target.value as ReadingCategory,
                                  })
                                }
                                className="w-full rounded border border-[#D4DFD9] bg-white px-2 py-1 text-xs outline-none focus:border-[#0B3B2E]"
                              >
                                <option value="Iqra">Iqra&apos;</option>
                                <option value="Al-Quran">Al-Quran</option>
                              </select>
                            </td>
                            <td className="px-3 py-2">
                              {r.tahapBacaan === 'Iqra' ? (
                                <select
                                  value={r.iqraSemasa}
                                  onChange={(e) =>
                                    updateRow(r.rowKey, { iqraSemasa: Number(e.target.value) })
                                  }
                                  className="w-full rounded border border-[#D4DFD9] bg-white px-2 py-1 text-xs font-mono outline-none focus:border-[#0B3B2E]"
                                >
                                  {IQRA_LEVELS.map((lvl) => (
                                    <option key={lvl} value={lvl}>
                                      Iqra&apos; {lvl}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <select
                                  value={r.juzukSemasa}
                                  onChange={(e) =>
                                    updateRow(r.rowKey, { juzukSemasa: Number(e.target.value) })
                                  }
                                  className="w-full rounded border border-[#D4DFD9] bg-white px-2 py-1 text-xs font-mono outline-none focus:border-[#0B3B2E]"
                                >
                                  {JUZUK_NUMBERS.map((j) => (
                                    <option key={j} value={j}>
                                      Juzuk {j}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={1}
                                max={650}
                                value={r.mukaSuratSemasa}
                                onChange={(e) =>
                                  updateRow(r.rowKey, {
                                    mukaSuratSemasa: Math.max(1, Number(e.target.value)),
                                  })
                                }
                                className="w-full rounded border border-[#D4DFD9] px-2 py-1 text-xs font-mono outline-none focus:border-[#0B3B2E]"
                              />
                            </td>
                            <td className="px-2 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => removeRow(r.rowKey)}
                                title="Buang baris"
                                className="rounded p-1 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6ECE9] pt-4">
              <p className="text-xs text-[#52665E]">
                Semua murid yang dipilih akan didaftarkan di bawah seliaan{' '}
                <strong className="text-[#0B3B2E]">{currentUser?.nama}</strong>.
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-lg border border-[#D4DFD9] px-4 py-2 text-xs font-semibold text-[#394B44] hover:bg-[#F3F7F5]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmFileImport}
                  disabled={selectedRowsCount === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A] disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5 text-[#E6C567]" />
                  <span>Import {selectedRowsCount} Murid Dipilih</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Tab 2: Pick existing students & class */
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B8077]" />
                <input
                  type="text"
                  value={existingSearch}
                  onChange={(e) => setExistingSearch(e.target.value)}
                  placeholder="Cari nama atau ID murid..."
                  className="w-full rounded-lg border border-[#D4DFD9] py-2 pl-8 pr-3 text-xs outline-none focus:border-[#0B3B2E]"
                />
              </div>
              <select
                value={existingClassFilter}
                onChange={(e) => setExistingClassFilter(e.target.value)}
                className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs outline-none focus:border-[#0B3B2E]"
              >
                <option value="all">Semua Kelas Sedia Ada</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.namaKelas} ({c.tahunTingkatan})
                  </option>
                ))}
              </select>
              <select
                value={assignClassTarget}
                onChange={(e) => setAssignClassTarget(e.target.value)}
                className="rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs outline-none focus:border-[#0B3B2E]"
              >
                <option value="keep">Kekalkan kelas asal murid</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Tetapkan ke kelas: {c.namaKelas}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#DCE5E0]">
              <div className="flex items-center justify-between border-b border-[#E5ECE8] bg-[#F8FAF9] px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#0B3B2E]">
                  {selectedExistingIds.length} murid dipilih untuk ditasmik
                </span>
                <button
                  type="button"
                  onClick={toggleSelectAllExisting}
                  disabled={filteredExistingStudents.length === 0}
                  className="font-semibold text-[#0B3B2E] hover:underline disabled:opacity-50"
                >
                  Pilih / Nyahpilih Semua Dalam Paparan
                </button>
              </div>
              {filteredExistingStudents.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#5B7068]">
                  Tiada murid sedia ada dalam sistem lagi. Gunakan tab <strong>Import Pukal Fail Word / Excel</strong> untuk memuat naik senarai murid baharu.
                </div>
              ) : (
                <div className="max-h-[300px] divide-y divide-[#EDF2EF] overflow-y-auto">
                  {filteredExistingStudents.map((s) => {
                    const cls = classes.find((c) => c.id === s.classId);
                    const isMine = teacherEntityId && s.teacherId === teacherEntityId;
                    const checked = selectedExistingIds.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className="flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-[#F9FBFA]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleExistingStudent(s.id)}
                            className="h-4 w-4 accent-[#0B3B2E]"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[#111C18] truncate">{s.nama}</div>
                            <div className="text-[11px] text-[#5B7068]">
                              {s.studentCode} · {cls?.namaKelas || 'Tiada kelas'} ({s.tahunTingkatan})
                            </div>
                          </div>
                        </div>
                        {isMine && (
                          <span className="shrink-0 font-semibold text-[#156C47]">
                            Sudah di bawah seliaan anda
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 border-t border-[#E6ECE9] pt-4">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-[#D4DFD9] px-4 py-2 text-xs font-semibold text-[#394B44] hover:bg-[#F3F7F5]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmExistingAssign}
                disabled={selectedExistingIds.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A] disabled:opacity-50"
              >
                <Users className="h-3.5 w-3.5 text-[#E6C567]" />
                <span>Simpan Pilihan ({selectedExistingIds.length})</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
