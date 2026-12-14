import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  History,
  Home,
  MessageSquareText,
  Save,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { getSurahById, QURAN_SURAHS } from '../../data/quranSurahs';
import {
  formatHomeReadingText,
  formatReadingProgressText,
  formatStudentStageText,
  getOverallGradeFromAssessments,
  IQRA_LEVELS,
  JUZUK_NUMBERS,
  ReadingCategory,
  TasmiqReadingStatus,
  TasmiqRecord,
} from '../../types/tasmik';
import { Modal } from '../ui/Modal';
import {
  AssessmentGradeText,
  GeneralStatusText,
  TasmikStatusText,
} from '../ui/StatusText';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function StudentDashboard() {
  const {
    currentUser,
    students,
    teachers,
    classes,
    tasmiqRecords,
    assessments,
    homeReadingUpdates,
    selectStudentProfile,
    addHomeReadingUpdate,
  } = useTasmik();
  const navigate = useNavigate();

  const [viewingRecord, setViewingRecord] = useState<TasmiqRecord | null>(null);
  const [searchClassId, setSearchClassId] = useState('all');
  const [searchName, setSearchName] = useState('');
  const [pickerExpanded, setPickerExpanded] = useState(false);

  const myProfile = students.find((s) => s.id === currentUser?.linkedEntityId) || null;
  const myClass = classes.find((c) => c.id === myProfile?.classId);
  const myTeacher = teachers.find((t) => t.id === myProfile?.teacherId);

  // Borang kemaskini bacaan di rumah
  const [tarikhBacaan, setTarikhBacaan] = useState(todayIsoDate());
  const [kategoriBacaan, setKategoriBacaan] = useState<ReadingCategory>('Iqra');
  const [iqraLevel, setIqraLevel] = useState<number>(1);
  const [juzukNumber, setJuzukNumber] = useState<number>(1);
  const [surahNumber, setSurahNumber] = useState<number>(0);
  const [mukaSuratMula, setMukaSuratMula] = useState<number>(1);
  const [mukaSuratAkhir, setMukaSuratAkhir] = useState<number>(1);
  const [catatanMurid, setCatatanMurid] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!myProfile) return;
    const cat: ReadingCategory = myProfile.tahapBacaan || 'Iqra';
    setKategoriBacaan(cat);
    setIqraLevel(myProfile.iqraSemasa || 1);
    setJuzukNumber(myProfile.juzukSemasa || 1);
    setSurahNumber(cat === 'Al-Quran' ? myProfile.surahSemasaId || 0 : 0);
    const startPage = Math.max(1, myProfile.mukaSuratSemasa || 1);
    setMukaSuratMula(startPage);
    setMukaSuratAkhir(startPage);
  }, [myProfile?.id]);

  const matchingStudents = useMemo(() => {
    const q = searchName.trim().toLowerCase();
    return students.filter((s) => {
      if (searchClassId !== 'all' && s.classId !== searchClassId) return false;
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
  }, [students, classes, searchClassId, searchName]);

  const myRecords = useMemo(() => {
    if (!myProfile) return [];
    return tasmiqRecords
      .filter((r) => r.studentId === myProfile.id)
      .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate));
  }, [tasmiqRecords, myProfile]);

  const myAssessments = useMemo(() => {
    if (!myProfile) return [];
    return assessments
      .filter((a) => a.studentId === myProfile.id)
      .sort((a, b) => b.tarikh.localeCompare(a.tarikh));
  }, [assessments, myProfile]);

  const myHomeUpdates = useMemo(() => {
    if (!myProfile) return [];
    return homeReadingUpdates
      .filter((u) => u.studentId === myProfile.id)
      .sort((a, b) => b.tarikhBacaan.localeCompare(a.tarikhBacaan) || b.createdAt.localeCompare(a.createdAt));
  }, [homeReadingUpdates, myProfile]);

  const latestRecordAssessment = myRecords[0] || null;
  const latestStandaloneAssessment = myAssessments[0] || null;
  const latestAssessment = useMemo(() => {
    if (
      latestRecordAssessment &&
      (!latestStandaloneAssessment ||
        latestRecordAssessment.sessionDate >= latestStandaloneAssessment.tarikh)
    ) {
      return {
        date: latestRecordAssessment.sessionDate,
        kelancaran: latestRecordAssessment.assessments.fluency,
        tajwid: latestRecordAssessment.assessments.tajwid,
        makhraj: latestRecordAssessment.assessments.makhraj,
        sebutan: latestRecordAssessment.assessments.pronunciation,
        kefasihan: latestRecordAssessment.assessments.fluencyQuality,
        catatanGuru: latestRecordAssessment.teacherNotes,
      };
    }
    if (latestStandaloneAssessment) {
      return {
        date: latestStandaloneAssessment.disahkanPada,
        kelancaran: latestStandaloneAssessment.kelancaran,
        tajwid: latestStandaloneAssessment.tajwid,
        makhraj: latestStandaloneAssessment.makhraj,
        sebutan: latestStandaloneAssessment.sebutan,
        kefasihan: latestStandaloneAssessment.kefasihan,
        catatanGuru: latestStandaloneAssessment.catatanGuru,
      };
    }
    return null;
  }, [latestRecordAssessment, latestStandaloneAssessment]);

  const surahsRead = useMemo(() => {
    const map = new Map<
      number,
      { nama: string; arab: string; count: number; minAyat: number; maxAyat: number }
    >();
    myRecords
      .filter((r) => r.reading.readingCategory !== 'Iqra')
      .forEach((r) => {
        const s = getSurahById(r.reading.surahNumber);
        const prev = map.get(r.reading.surahNumber);
        if (!prev) {
          map.set(r.reading.surahNumber, {
            nama: r.reading.surahName || s.nama,
            arab: s.namaArab,
            count: 1,
            minAyat: r.reading.startAyah,
            maxAyat: r.reading.endAyah,
          });
        } else {
          map.set(r.reading.surahNumber, {
            ...prev,
            count: prev.count + 1,
            minAyat: Math.min(prev.minAyat, r.reading.startAyah),
            maxAyat: Math.max(prev.maxAyat, r.reading.endAyah),
          });
        }
      });
    return Array.from(map.entries()).map(([id, val]) => ({ id, ...val }));
  }, [myRecords]);

  const progressData = useMemo(() => {
    let totalAyat = 0;
    return [...myRecords]
      .reverse()
      .map((r) => {
        const ayatCount = r.reading.endAyah - r.reading.startAyah + 1;
        totalAyat += ayatCount;
        return {
          tarikh: r.sessionDate.slice(5),
          ayat: ayatCount,
          kumulatif: totalAyat,
        };
      });
  }, [myRecords]);

  const masteryRate = useMemo(() => {
    if (myRecords.length === 0) return 0;
    const ok = myRecords.filter(
      (r) =>
        r.status === TasmiqReadingStatus.SELESAI_MENGUASAI ||
        r.status === TasmiqReadingStatus.SELESAI_PEMBETULAN
    ).length;
    return Math.round((ok / myRecords.length) * 100);
  }, [myRecords]);

  const handleSaveHomeReading = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!myProfile) {
      setFormError('Sila cari dan pilih nama serta kelas anda terlebih dahulu.');
      return;
    }
    if (!tarikhBacaan) {
      setFormError('Sila pilih tarikh bacaan tasmik di rumah.');
      return;
    }
    if (mukaSuratMula < 1 || mukaSuratAkhir < mukaSuratMula) {
      setFormError('Muka surat akhir mestilah sama atau lebih besar daripada muka surat mula.');
      return;
    }

    const ok = addHomeReadingUpdate({
      studentId: myProfile.id,
      tarikhBacaan,
      kategoriBacaan,
      iqraLevel: kategoriBacaan === 'Iqra' ? iqraLevel : undefined,
      juzukNumber: kategoriBacaan === 'Al-Quran' ? juzukNumber : undefined,
      surahNumber: kategoriBacaan === 'Al-Quran' && surahNumber > 0 ? surahNumber : undefined,
      mukaSuratMula,
      mukaSuratAkhir,
      catatanMurid: catatanMurid.trim() || 'Bacaan ulangan di rumah.',
    });

    if (ok) {
      setCatatanMurid('');
      setMukaSuratMula(mukaSuratAkhir);
    }
  };

  const showStudentFinder = !myProfile || pickerExpanded;

  return (
    <div className="space-y-6">
      {/* 1. Cari Nama & Kelas Murid */}
      <section className="rounded-xl border border-[#DCE5E0] bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#C59B27]" />
              <h2 className="font-display text-base font-bold text-[#0B3B2E]">
                1. Cari Nama &amp; Kelas Murid
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#52665E]">
              {myProfile
                ? `Profil aktif: ${myProfile.nama} (${myClass?.namaKelas || myProfile.tahunTingkatan})`
                : 'Pilih kelas dan cari nama anda sebelum mengemas kini bacaan Iqra\' atau Juzuk di rumah.'}
            </p>
          </div>
          {myProfile && (
            <button
              type="button"
              onClick={() => setPickerExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD9] bg-[#F8FAF9] px-3.5 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#EDF3F0] whitespace-nowrap self-start sm:self-auto"
            >
              <Search className="h-3.5 w-3.5 text-[#C59B27]" />
              <span>{pickerExpanded ? 'Tutup Carian Murid' : 'Tukar / Cari Nama Murid'}</span>
            </button>
          )}
        </div>

        {showStudentFinder && (
          <div className="mt-4 space-y-4 border-t border-[#EDF2EF] pt-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#293B34]">Pilih Kelas</label>
                <select
                  value={searchClassId}
                  onChange={(e) => setSearchClassId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-xs text-[#111C18] outline-none focus:border-[#0B3B2E]"
                >
                  <option value="all">Semua Kelas</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.namaKelas} ({c.tahunTingkatan})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#293B34]">Cari Nama Murid</label>
                <div className="relative mt-1.5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B8077]" />
                  <input
                    type="text"
                    value={searchName}
                    onChange={(e) => setSearchName(e.target.value)}
                    placeholder="Taip nama atau kelas anda..."
                    className="w-full rounded-lg border border-[#D4DFD9] bg-white py-2 pl-8 pr-3 text-xs text-[#111C18] outline-none focus:border-[#0B3B2E]"
                  />
                </div>
              </div>
            </div>

            {students.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#D4DFD9] bg-[#FAFDFB] p-6 text-center text-xs text-[#5B7068]">
                Belum ada senarai murid didaftarkan dalam sistem sesi 2027. Sila hubungi Guru Tasmik atau Penyelaras untuk mendaftar atau mengimport senarai murid terlebih dahulu.
              </div>
            ) : matchingStudents.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#D4DFD9] bg-[#FAFDFB] p-6 text-center text-xs text-[#5B7068]">
                Tiada nama murid yang sepadan dengan carian atau kelas yang dipilih.
              </div>
            ) : (
              <div className="grid max-h-[240px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {matchingStudents.map((s) => {
                  const cls = classes.find((c) => c.id === s.classId);
                  const tch = teachers.find((t) => t.id === s.teacherId);
                  const isActive = myProfile?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        selectStudentProfile(s.id);
                        setPickerExpanded(false);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left text-xs transition-colors ${
                        isActive
                          ? 'border-[#0B3B2E] bg-[#EEF5F2] ring-1 ring-[#C59B27]'
                          : 'border-[#DCE5E0] bg-white hover:border-[#8DB2A2] hover:bg-[#F8FBFA]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#0B3B2E] truncate">{s.nama}</div>
                        <div className="mt-0.5 text-[11px] text-[#5B7068] truncate">
                          {cls?.namaKelas || s.tahunTingkatan} · Guru: {tch?.nama || '-'}
                        </div>
                      </div>
                      {isActive && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B3B2E]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {myProfile && (
        <>
          {/* Header & Student Profile Banner */}
          <section className="rounded-xl border border-[#DCE5E0] bg-white p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B3B2E]">
                    Dashboard Murid · {myProfile.nama}
                  </h1>
                  <GeneralStatusText status={myProfile.status} />
                </div>
                <p className="mt-1 text-xs text-[#52665E]">
                  ID Murid: <span className="font-mono font-semibold text-[#0B3B2E]">{myProfile.studentCode}</span> · Kelas:{' '}
                  <span className="font-semibold text-[#0B3B2E]">{myClass?.namaKelas || '-'}</span> ({myProfile.tahunTingkatan})
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/sejarah-tasmik')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0F4C3A] whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <History className="h-4 w-4 text-[#E6C567]" />
                <span>LIHAT SEJARAH PENUH</span>
              </button>
            </div>
          </section>

          {/* 2. Kemaskini Bacaan Tasmik Di Rumah + Sejarah Kemaskini Di Rumah */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveHomeReading}
              className="rounded-xl border border-[#C59B27]/50 bg-white p-6 space-y-4 lg:col-span-6"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#EDF2EF] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Home className="h-4 w-4 text-[#C59B27]" />
                    <h2 className="font-display text-base font-bold text-[#0B3B2E]">
                      2. Kemaskini Bacaan Iqra&apos; / Juzuk Di Rumah
                    </h2>
                  </div>
                  <p className="mt-0.5 text-xs text-[#52665E]">
                    Rekod bacaan anda di rumah supaya guru tasmik ({myTeacher?.nama || 'Guru'}) dapat menyemak perkembangan anda.
                  </p>
                </div>
              </div>

              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#293B34]">
                    Tarikh Bacaan Tasmik *
                  </label>
                  <input
                    type="date"
                    required
                    value={tarikhBacaan}
                    onChange={(e) => setTarikhBacaan(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#293B34]">
                    Kategori Bacaan *
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setKategoriBacaan('Iqra')}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        kategoriBacaan === 'Iqra'
                          ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white'
                          : 'border-[#D4DFD9] bg-white text-[#394B44] hover:bg-[#F3F7F5]'
                      }`}
                    >
                      Iqra&apos; (1–6)
                    </button>
                    <button
                      type="button"
                      onClick={() => setKategoriBacaan('Al-Quran')}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        kategoriBacaan === 'Al-Quran'
                          ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white'
                          : 'border-[#D4DFD9] bg-white text-[#394B44] hover:bg-[#F3F7F5]'
                      }`}
                    >
                      Juzuk (1–30)
                    </button>
                  </div>
                </div>
              </div>

              {kategoriBacaan === 'Iqra' ? (
                <div>
                  <label className="block text-xs font-semibold text-[#293B34]">
                    Tahap Iqra&apos; (1–6) *
                  </label>
                  <select
                    value={iqraLevel}
                    onChange={(e) => setIqraLevel(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
                  >
                    {IQRA_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Iqra&apos; {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#293B34]">
                      Juzuk (1–30) *
                    </label>
                    <select
                      value={juzukNumber}
                      onChange={(e) => setJuzukNumber(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
                    >
                      {JUZUK_NUMBERS.map((j) => (
                        <option key={j} value={j}>
                          Juzuk {j}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#293B34]">
                      Surah (Pilihan)
                    </label>
                    <select
                      value={surahNumber}
                      onChange={(e) => setSurahNumber(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
                    >
                      <option value={0}>Ikut Juzuk / Muka Surat Sahaja</option>
                      {QURAN_SURAHS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.id}. {s.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#293B34]">
                    Dari Muka Surat *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={650}
                    required
                    value={mukaSuratMula}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value));
                      setMukaSuratMula(val);
                      if (mukaSuratAkhir < val) setMukaSuratAkhir(val);
                    }}
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#293B34]">
                    Hingga Muka Surat *
                  </label>
                  <input
                    type="number"
                    min={mukaSuratMula}
                    max={650}
                    required
                    value={mukaSuratAkhir}
                    onChange={(e) => setMukaSuratAkhir(Math.max(1, Number(e.target.value)))}
                    className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm font-mono outline-none focus:border-[#0B3B2E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#293B34]">
                  Catatan Bacaan
                </label>
                <textarea
                  rows={3}
                  value={catatanMurid}
                  onChange={(e) => setCatatanMurid(e.target.value)}
                  placeholder="Contoh: Telah membaca bersama ibu bapa di rumah. Perlukan semakan guru pada baris akhir."
                  className="mt-1.5 w-full rounded-lg border border-[#D4DFD9] px-3 py-2 text-sm outline-none focus:border-[#0B3B2E]"
                />
              </div>

              <div className="flex justify-end border-t border-[#EDF2EF] pt-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B3B2E] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0F4C3A]"
                >
                  <Save className="h-4 w-4 text-[#E6C567]" />
                  <span>Simpan Maklumat</span>
                </button>
              </div>
            </form>

            {/* Rekod Kemaskini Bacaan Di Rumah */}
            <div className="rounded-xl border border-[#DCE5E0] bg-white overflow-hidden flex flex-col lg:col-span-6">
              <div className="border-b border-[#E8EFEA] px-6 py-4">
                <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                  Rekod Bacaan Di Rumah ({myHomeUpdates.length})
                </h2>
                <p className="text-xs text-[#5B7068]">
                  Senarai kemaskini bacaan di rumah yang dihantar kepada guru tasmik anda
                </p>
              </div>
              <div className="divide-y divide-[#EDF2EF] flex-1 max-h-[420px] overflow-y-auto">
                {myHomeUpdates.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#5B7068]">
                    Belum ada kemaskini bacaan di rumah direkodkan. Isikan borang di sebelah untuk menghantar bacaan anda hari ini.
                  </div>
                ) : (
                  myHomeUpdates.map((u) => {
                    const surahName = u.surahNumber ? getSurahById(u.surahNumber).nama : undefined;
                    return (
                      <div key={u.id} className="px-6 py-3.5 text-xs space-y-1.5 hover:bg-[#F9FBFA]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#0B3B2E]">
                            {formatHomeReadingText(u, surahName)}
                          </span>
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                u.disemakGuru ? 'text-[#156C47]' : 'text-[#9A7417]'
                              }`}
                            >
                              {u.disemakGuru ? (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Telah Disemak Guru</span>
                                </>
                              ) : (
                                <>
                                  <Clock className="h-3.5 w-3.5" />
                                  <span>Menunggu Semakan</span>
                                </>
                              )}
                            </span>
                            <span className="font-mono text-[#5B7068]">{u.tarikhBacaan}</span>
                          </div>
                        </div>
                        <p className="leading-relaxed text-[#394B44]">{u.catatanMurid}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* Profile Summary Cards: Kelas, Guru, Jumlah Sesi, Tahap Semasa */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
              <div className="flex items-center justify-between text-xs text-[#556A62]">
                <span>Kelas &amp; Tahun</span>
                <BookOpen className="h-4 w-4 text-[#0B3B2E]" />
              </div>
              <div className="mt-2 font-display text-lg font-bold text-[#0B3B2E]">
                {myClass?.namaKelas || '-'}
              </div>
              <div className="mt-1 text-xs text-[#5B7068]">{myProfile.tahunTingkatan}</div>
            </div>

            <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
              <div className="flex items-center justify-between text-xs text-[#556A62]">
                <span>Guru Pembimbing Tasmik</span>
                <UserCheck className="h-4 w-4 text-[#0B3B2E]" />
              </div>
              <div className="mt-2 font-display text-base font-bold text-[#0B3B2E] line-clamp-1">
                {myTeacher?.nama || '-'}
              </div>
              <div className="mt-1 text-xs text-[#5B7068]">
                {myTeacher?.noTelefon || '-'} · {myTeacher?.teacherCode || ''}
              </div>
            </div>

            <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
              <div className="flex items-center justify-between text-xs text-[#556A62]">
                <span>Jumlah Sesi Tasmik</span>
                <ClipboardList className="h-4 w-4 text-[#C59B27]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#0B3B2E] font-mono tabular-nums">
                {myRecords.length}
              </div>
              <div className="mt-1 text-xs text-[#5B7068]">
                Kadar penguasaan: <span className="font-semibold text-[#156C47]">{masteryRate}%</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
              <div className="flex items-center justify-between text-xs text-[#556A62]">
                <span>Tahap Bacaan Semasa</span>
                <Award className="h-4 w-4 text-[#C59B27]" />
              </div>
              {(() => {
                const stg = formatStudentStageText(
                  myProfile,
                  getSurahById(myProfile.surahSemasaId).nama
                );
                return (
                  <>
                    <div className="mt-2 font-display text-lg font-bold text-[#0B3B2E]">
                      {stg.primary}
                    </div>
                    <div className="mt-1 font-mono text-xs text-[#5B7068]">{stg.secondary}</div>
                  </>
                );
              })()}
            </div>
          </section>

          {/* Progress Graph + Latest Teacher Assessment */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 lg:col-span-7">
              <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                Graf Perkembangan Bacaan Saya
              </h2>
              <p className="text-xs text-[#5B7068]">
                Jumlah kumulatif ayat al-Quran yang disemak mengikut tarikh sesi
              </p>
              <div className="mt-4 h-64 w-full">
                {progressData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-[#60756D]">
                    Belum ada rekod tasmik direkodkan.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={progressData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8EFEA" />
                      <XAxis dataKey="tarikh" tick={{ fontSize: 11, fill: '#4B6058' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#4B6058' }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="kumulatif"
                        name="Jumlah Kumulatif Ayat"
                        stroke="#0B3B2E"
                        strokeWidth={2}
                        fill="#C59B27"
                        fillOpacity={0.22}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Penilaian Guru (5 Aspek) */}
            <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                    Penilaian Guru Terkini
                  </h2>
                  <p className="text-xs text-[#5B7068]">
                    {latestAssessment
                      ? `Disahkan oleh guru pada ${latestAssessment.date}`
                      : 'Belum ada penilaian terperinci direkodkan.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/penilaian')}
                  className="text-xs font-semibold text-[#0B3B2E] hover:underline"
                >
                  Semua Penilaian
                </button>
              </div>

              {latestAssessment ? (
                <div className="mt-4 space-y-3 text-xs">
                  <div className="divide-y divide-[#EDF2EF] rounded-lg border border-[#E5ECE8]">
                    <div className="flex items-center justify-between px-3.5 py-2.5">
                      <span className="text-[#4B6058]">1. Kelancaran bacaan</span>
                      <AssessmentGradeText grade={latestAssessment.kelancaran} />
                    </div>
                    <div className="flex items-center justify-between px-3.5 py-2.5">
                      <span className="text-[#4B6058]">2. Ketepatan tajwid</span>
                      <AssessmentGradeText grade={latestAssessment.tajwid} />
                    </div>
                    <div className="flex items-center justify-between px-3.5 py-2.5">
                      <span className="text-[#4B6058]">3. Makhraj huruf</span>
                      <AssessmentGradeText grade={latestAssessment.makhraj} />
                    </div>
                    <div className="flex items-center justify-between px-3.5 py-2.5">
                      <span className="text-[#4B6058]">4. Sebutan huruf</span>
                      <AssessmentGradeText grade={latestAssessment.sebutan} />
                    </div>
                    <div className="flex items-center justify-between px-3.5 py-2.5">
                      <span className="text-[#4B6058]">5. Kefasihan bacaan</span>
                      <AssessmentGradeText grade={latestAssessment.kefasihan} />
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E5ECE8] bg-[#F8FAF9] p-3 text-xs leading-relaxed text-[#243730]">
                    <span className="font-semibold text-[#0B3B2E]">Catatan Guru: </span>
                    {latestAssessment.catatanGuru}
                  </div>
                </div>
              ) : (
                <div className="mt-8 text-center text-xs text-[#60756D]">
                  Penilaian 5 aspek oleh guru akan dipaparkan di sini setelah disahkan.
                </div>
              )}
            </div>
          </section>

          {/* Surah Telah Dibaca + Catatan Penambahbaikan Guru */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 lg:col-span-5">
              <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                Surah &amp; Ayat Telah Dibaca
              </h2>
              <p className="text-xs text-[#5B7068]">Senarai surah dan julat ayat yang direkodkan</p>
              <ul className="mt-4 divide-y divide-[#EDF2EF] text-xs">
                {surahsRead.length === 0 ? (
                  <li className="py-4 text-[#60756D]">Tiada surah direkodkan lagi.</li>
                ) : (
                  surahsRead.map((s) => (
                    <li key={s.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <span className="font-semibold text-[#0B3B2E]">
                          {s.id}. {s.nama}
                        </span>
                        <span className="ml-2 text-[#647870]">{s.arab}</span>
                      </div>
                      <div className="font-mono text-[#465B53] tabular-nums">
                        Ayat {s.minAyat}–{s.maxAyat} · {s.count} sesi
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquareText className="h-4 w-4 text-[#C59B27]" />
                  <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                    Catatan Penambahbaikan Guru
                  </h2>
                </div>
                <span className="text-xs text-[#5B7068]">Teguran &amp; cadangan terkini</span>
              </div>
              <div className="mt-4 divide-y divide-[#EDF2EF]">
                {myRecords.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#60756D]">
                    Belum ada catatan penambahbaikan daripada guru.
                  </div>
                ) : (
                  myRecords.slice(0, 4).map((r) => (
                    <div key={r.id} className="py-3 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#0B3B2E]">
                          {formatReadingProgressText(r.reading).compact}
                        </span>
                        <div className="flex items-center gap-2">
                          <TasmikStatusText status={r.status} />
                          <span className="font-mono text-[#5B7068]">{r.sessionDate}</span>
                        </div>
                      </div>
                      <p className="leading-relaxed text-[#394B44]">{r.teacherNotes}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          {/* Sejarah Bacaan Mengikut Tarikh */}
          <section className="overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
            <div className="flex items-center justify-between border-b border-[#E8EFEA] px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0B3B2E]">
                  Sejarah Bacaan Mengikut Tarikh
                </h2>
                <p className="text-xs text-[#5B7068]">Klik mana-mana sesi untuk melihat butiran 5 aspek penilaian</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/sejarah-tasmik')}
                className="text-xs font-semibold text-[#0B3B2E] hover:underline"
              >
                Buka Halaman Sejarah
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#EDF2EF] bg-[#F8FAF9] text-xs font-semibold text-[#4B6058]">
                    <th className="px-5 py-3">Tarikh</th>
                    <th className="px-4 py-3">Tahap / Bacaan</th>
                    <th className="px-4 py-3">Jenis Bacaan</th>
                    <th className="px-4 py-3">Penilaian</th>
                    <th className="px-4 py-3">Status Bacaan</th>
                    <th className="px-5 py-3">Catatan Guru</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2EF] text-xs">
                  {myRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-[#5B7068]">
                        Belum ada sejarah bacaan direkodkan.
                      </td>
                    </tr>
                  ) : (
                    myRecords.map((r) => (
                      <tr
                        key={r.id}
                        onClick={() => setViewingRecord(r)}
                        className="cursor-pointer hover:bg-[#F4F8F6]"
                      >
                        <td className="px-5 py-3 font-mono text-[#465B53] tabular-nums whitespace-nowrap">
                          {r.sessionDate}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#0B3B2E] whitespace-nowrap">
                          {formatReadingProgressText(r.reading).compact}
                        </td>
                        <td className="px-4 py-3 text-[#465B53] whitespace-nowrap">
                          {r.reading.readingType}
                        </td>
                        <td className="px-4 py-3">
                          <AssessmentGradeText grade={getOverallGradeFromAssessments(r.assessments)} />
                        </td>
                        <td className="px-4 py-3">
                          <TasmikStatusText status={r.status} />
                        </td>
                        <td className="px-5 py-3 text-[#42574F] max-w-[260px] truncate">
                          {r.teacherNotes}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Read-Only Record Detail Modal for Student */}
      <Modal
        open={Boolean(viewingRecord)}
        onClose={() => setViewingRecord(null)}
        title="Butiran Sesi & Penilaian Bacaan"
        subtitle={viewingRecord?.sessionDate}
      >
        {viewingRecord && (
          <div className="space-y-4 text-xs">
            <div className="border-b border-[#E6ECE9] pb-3">
              <div className="font-display text-base font-bold text-[#0B3B2E]">
                {formatReadingProgressText(viewingRecord.reading).title}
              </div>
              <div className="mt-1 flex items-center justify-between text-[#5B7068]">
                <span>{formatReadingProgressText(viewingRecord.reading).detail}</span>
                <TasmikStatusText status={viewingRecord.status} />
              </div>
            </div>
            <div className="divide-y divide-[#EDF2EF] rounded-lg border border-[#E5ECE8]">
              <div className="flex justify-between px-3.5 py-2">
                <span>1. Kelancaran bacaan</span>
                <AssessmentGradeText grade={viewingRecord.assessments.fluency} />
              </div>
              <div className="flex justify-between px-3.5 py-2">
                <span>2. Ketepatan tajwid</span>
                <AssessmentGradeText grade={viewingRecord.assessments.tajwid} />
              </div>
              <div className="flex justify-between px-3.5 py-2">
                <span>3. Makhraj huruf</span>
                <AssessmentGradeText grade={viewingRecord.assessments.makhraj} />
              </div>
              <div className="flex justify-between px-3.5 py-2">
                <span>4. Sebutan huruf</span>
                <AssessmentGradeText grade={viewingRecord.assessments.pronunciation} />
              </div>
              <div className="flex justify-between px-3.5 py-2">
                <span>5. Kefasihan bacaan</span>
                <AssessmentGradeText grade={viewingRecord.assessments.fluencyQuality} />
              </div>
            </div>
            <div className="rounded-lg border border-[#E5ECE8] bg-[#F8FAF9] p-3 leading-relaxed text-[#243730]">
              <span className="font-semibold text-[#0B3B2E]">Catatan Penambahbaikan Guru: </span>
              {viewingRecord.teacherNotes}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F4C3A]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
