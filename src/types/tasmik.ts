export enum Role {
  ADMIN = 'admin',
  TEACHER = 'teacher',
  STUDENT = 'student',
}

export enum TasmiqReadingStatus {
  SELESAI_MENGUASAI = 'Selesai dan menguasai',
  SELESAI_PEMBETULAN = 'Selesai dengan pembetulan',
  PERLU_MENGULANG = 'Perlu mengulang',
  BELUM_SELESAI = 'Belum selesai',
}

export enum AssessmentGrade {
  CEMERLANG = 'Cemerlang',
  BAIK = 'Baik',
  MEMUASKAN = 'Memuaskan',
  PERLU_BIMBINGAN = 'Perlu bimbingan',
}

export enum ReadingType {
  IQRA_BAHARU = "Bacaan Iqra'",
  TILAWAH = 'Tilawah Al-Quran',
  HAFAZAN_BAHARU = 'Hafazan Baharu',
  MURAJAAH = 'Murajaah / Ulangan',
}

export type ReadingCategory = 'Iqra' | 'Al-Quran';

export const PRIMARY_YEAR_LEVELS = [
  'Prasekolah',
  'Tahun 1',
  'Tahun 2',
  'Tahun 3',
  'Tahun 4',
  'Tahun 5',
  'Tahun 6',
] as const;

export const IQRA_LEVELS = [1, 2, 3, 4, 5, 6] as const;
export const JUZUK_NUMBERS = Array.from({ length: 30 }, (_, i) => i + 1);

export interface BaseAuditMeta {
  id: string;
  createdAt: string;
  createdBy: string;
  isDemo: boolean;
}

export interface SurahInfo {
  id: number;
  nama: string;
  namaArab: string;
  jumlahAyat: number;
  juzukUtama: number;
}

export interface UserAccount extends BaseAuditMeta {
  nama: string;
  emel: string;
  kataLaluan: string;
  role: Role;
  noTelefon: string;
  status: 'Aktif' | 'Tidak Aktif';
  linkedEntityId?: string;
  terakhirLogMasuk: string;
}

export interface Teacher extends BaseAuditMeta {
  teacherCode: string;
  nama: string;
  emel: string;
  noTelefon: string;
  status: 'Aktif' | 'Tidak Aktif';
}

export interface Student extends BaseAuditMeta {
  studentCode: string;
  nama: string;
  noPengenalan: string;
  tahunTingkatan: string;
  classId: string;
  teacherId: string;
  tahapBacaan?: ReadingCategory;
  iqraSemasa?: number; // 1-6
  mukaSuratSemasa?: number; // Muka surat Iqra atau Al-Quran
  juzukSemasa: number; // 1-30
  surahSemasaId: number;
  ayatSemasa: number;
  status: 'Aktif' | 'Perlu Bimbingan' | 'Tidak Aktif';
}

export interface SchoolClass extends BaseAuditMeta {
  namaKelas: string;
  tahunTingkatan: string;
  teacherId: string;
}

export interface TasmiqReadingDetail {
  readingCategory?: ReadingCategory;
  iqraLevel?: number; // 1-6
  juzukNumber?: number; // 1-30
  pageStart?: number; // Muka surat mula
  pageEnd?: number; // Muka surat akhir
  surahNumber: number;
  surahName: string;
  startAyah: number;
  endAyah: number;
  readingType: ReadingType;
}

export interface TasmiqAssessmentsDetail {
  fluency: AssessmentGrade;
  tajwid: AssessmentGrade;
  makhraj: AssessmentGrade;
  pronunciation: AssessmentGrade;
  fluencyQuality: AssessmentGrade;
}

export interface TasmiqRecord extends BaseAuditMeta {
  recordId: string;
  studentId: string;
  teacherId: string;
  classId: string;
  sessionDate: string;
  reading: TasmiqReadingDetail;
  assessments: TasmiqAssessmentsDetail;
  status: TasmiqReadingStatus;
  teacherNotes: string;
  updatedAt: string;
  sessionId: string;
}

export interface Assessment extends BaseAuditMeta {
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
  disahkanPada: string;
}

export interface AcademicSession extends BaseAuditMeta {
  namaSesi: string;
  tarikhMula: string;
  tarikhTamat: string;
  aktif: boolean;
}

export interface SchoolSettings extends BaseAuditMeta {
  namaSekolah: string;
  kodSekolah: string;
  alamat: string;
  noTelefonSekolah: string;
  sasaranJuzukTahunan: number;
  tunjukDataDemonstrasi: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: Role;
  action: 'TAMBAH' | 'KEMAS KINI' | 'PADAM' | 'LOG MASUK' | 'TETAPAN';
  module: string;
  summary: string;
}

export function getOverallGradeFromAssessments(
  assessments: TasmiqAssessmentsDetail
): AssessmentGrade {
  const scores: Record<AssessmentGrade, number> = {
    [AssessmentGrade.CEMERLANG]: 4,
    [AssessmentGrade.BAIK]: 3,
    [AssessmentGrade.MEMUASKAN]: 2,
    [AssessmentGrade.PERLU_BIMBINGAN]: 1,
  };
  const values = [
    assessments.fluency,
    assessments.tajwid,
    assessments.makhraj,
    assessments.pronunciation,
    assessments.fluencyQuality,
  ];
  const avg = values.reduce((sum, g) => sum + (scores[g] || 2), 0) / values.length;
  if (avg >= 3.6) return AssessmentGrade.CEMERLANG;
  if (avg >= 2.75) return AssessmentGrade.BAIK;
  if (avg >= 1.8) return AssessmentGrade.MEMUASKAN;
  return AssessmentGrade.PERLU_BIMBINGAN;
}

export function formatReadingProgressText(reading: TasmiqReadingDetail): {
  title: string;
  detail: string;
  compact: string;
} {
  if (reading.readingCategory === 'Iqra') {
    const level = reading.iqraLevel || 1;
    const msStart = reading.pageStart ?? 1;
    const msEnd = reading.pageEnd ?? msStart;
    const msLabel = msStart === msEnd ? `Ms ${msStart}` : `Ms ${msStart}–${msEnd}`;
    return {
      title: `Iqra' ${level}`,
      detail: `Muka Surat ${msStart === msEnd ? msStart : `${msStart}–${msEnd}`} · ${reading.readingType}`,
      compact: `Iqra' ${level} (${msLabel})`,
    };
  }

  const juzukPart = reading.juzukNumber ? `Juzuk ${reading.juzukNumber}` : '';
  const pagePart =
    reading.pageStart !== undefined
      ? reading.pageEnd && reading.pageEnd !== reading.pageStart
        ? `Ms ${reading.pageStart}–${reading.pageEnd}`
        : `Ms ${reading.pageStart}`
      : '';
  const prefixParts = [juzukPart, pagePart].filter(Boolean).join(' · ');
  const ayatRange = `Ayat ${reading.startAyah}–${reading.endAyah}`;
  return {
    title: `${reading.surahNumber}. ${reading.surahName}`,
    detail: `${prefixParts ? `${prefixParts} · ` : ''}${ayatRange} · ${reading.readingType}`,
    compact: `${prefixParts ? `${prefixParts} · ` : ''}${reading.surahName} (${reading.startAyah}–${reading.endAyah})`,
  };
}

export function formatStudentStageText(student: Student, surahName: string): {
  primary: string;
  secondary: string;
} {
  if (student.tahapBacaan === 'Iqra') {
    return {
      primary: `Iqra' ${student.iqraSemasa || 1}`,
      secondary: `Muka Surat ${student.mukaSuratSemasa || 1}`,
    };
  }
  const msText = student.mukaSuratSemasa ? ` · Ms ${student.mukaSuratSemasa}` : '';
  return {
    primary: `Juzuk ${student.juzukSemasa}${msText}`,
    secondary: `${surahName} (Ayat ${student.ayatSemasa})`,
  };
}

export interface HomeReadingUpdate {
  id: string;
  studentId: string;
  teacherId: string;
  classId: string;
  tarikhBacaan: string;
  kategoriBacaan: ReadingCategory;
  iqraLevel?: number;
  juzukNumber?: number;
  surahNumber?: number;
  mukaSuratMula: number;
  mukaSuratAkhir: number;
  catatanMurid: string;
  disemakGuru: boolean;
  createdAt: string;
  updatedAt: string;
}

export function formatHomeReadingText(update: HomeReadingUpdate, surahName?: string): string {
  const pagePart =
    update.mukaSuratMula === update.mukaSuratAkhir
      ? `Ms ${update.mukaSuratMula}`
      : `Ms ${update.mukaSuratMula}–${update.mukaSuratAkhir}`;

  if (update.kategoriBacaan === 'Iqra') {
    return `Iqra' ${update.iqraLevel || 1} · ${pagePart}`;
  }

  const surahPart = surahName ? ` (${surahName})` : '';
  return `Juzuk ${update.juzukNumber || 1}${surahPart} · ${pagePart}`;
}

