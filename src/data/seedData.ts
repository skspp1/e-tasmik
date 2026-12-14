import { getSurahById } from './quranSurahs';
import {
  AcademicSession,
  Assessment,
  AssessmentGrade,
  AuditLog,
  ReadingType,
  Role,
  SchoolClass,
  SchoolSettings,
  Student,
  TasmiqReadingStatus,
  TasmiqRecord,
  Teacher,
  UserAccount,
} from '../types/tasmik';

const DEMO_CREATED_AT = '2027-01-04T08:00:00Z';
const DEMO_BY = 'Sistem (Data Contoh)';

// Konfigurasi lalai Sesi 2027 (bersih & sedia untuk Penyelaras)
export const SEED_SETTINGS: SchoolSettings = {
  id: 'school-main',
  namaSekolah: 'SK Sri Pulai Perdana',
  kodSekolah: 'JBA8032',
  alamat: 'Jalan Pulai Perdana 2, Taman Sri Pulai Perdana, 81300 Skudai, Johor',
  noTelefonSekolah: '07-5204410',
  sasaranJuzukTahunan: 5,
  tunjukDataDemonstrasi: false,
  createdAt: DEMO_CREATED_AT,
  createdBy: 'Sistem e-Tasmik',
  isDemo: false,
};

export const INITIAL_2027_SESSIONS: AcademicSession[] = [
  {
    id: 'ses-2027',
    namaSesi: 'Sesi Akademik 2027',
    tarikhMula: '2027-01-04',
    tarikhTamat: '2027-11-26',
    aktif: true,
    createdAt: DEMO_CREATED_AT,
    createdBy: 'Sistem e-Tasmik',
    isDemo: false,
  },
];

// Akaun awal lalai Sesi 2027 (Pentadbir, Guru Tasmik & Murid; data kelas/murid/rekod bermula kosong)
export const INITIAL_2027_USERS: UserAccount[] = [
  {
    id: 'usr-admin-2027',
    nama: 'Penyelaras / Pentadbir SK Sri Pulai Perdana',
    emel: 'penyelaras@skspp.edu.my',
    kataLaluan: 'tasmik1',
    role: Role.ADMIN,
    noTelefon: '07-5204410',
    status: 'Aktif',
    terakhirLogMasuk: 'Sedia digunakan (Sesi 2027)',
    createdAt: DEMO_CREATED_AT,
    createdBy: 'Sistem e-Tasmik',
    isDemo: false,
  },
  {
    id: 'usr-guru-2027',
    nama: 'Guru Tasmik SK Sri Pulai Perdana',
    emel: 'guru@skspp.edu.my',
    kataLaluan: 'tasmik2',
    role: Role.TEACHER,
    noTelefon: '07-5204410',
    status: 'Aktif',
    terakhirLogMasuk: 'Sedia digunakan (Sesi 2027)',
    createdAt: DEMO_CREATED_AT,
    createdBy: 'Sistem e-Tasmik',
    isDemo: false,
  },
  {
    id: 'usr-murid-2027',
    nama: 'Murid SK Sri Pulai Perdana',
    emel: 'murid@skspp.edu.my',
    kataLaluan: 'tasmik3',
    role: Role.STUDENT,
    noTelefon: '07-5204410',
    status: 'Aktif',
    terakhirLogMasuk: 'Sedia digunakan (Sesi 2027)',
    createdAt: DEMO_CREATED_AT,
    createdBy: 'Sistem e-Tasmik',
    isDemo: false,
  },
];

// Data contoh sekolah rendah (hanya dimuatkan jika Pentadbir memilih "Pulihkan Data Contoh" di Tetapan)
export const SEED_SESSIONS: AcademicSession[] = [
  {
    id: 'ses-2027',
    namaSesi: 'Sesi Akademik 2027',
    tarikhMula: '2027-01-04',
    tarikhTamat: '2027-11-26',
    aktif: true,
    createdAt: DEMO_CREATED_AT,
    createdBy: DEMO_BY,
    isDemo: true,
  },
];

export const SEED_TEACHERS: Teacher[] = [
  {
    id: 'tch-1',
    teacherCode: 'GR-001',
    nama: 'Ustaz Ahmad Firdaus bin Mansor',
    emel: 'firdaus@etasmiq.edu.my',
    noTelefon: '013-7812240',
    status: 'Aktif',
    createdAt: DEMO_CREATED_AT,
    createdBy: DEMO_BY,
    isDemo: true,
  },
  {
    id: 'tch-2',
    teacherCode: 'GR-002',
    nama: 'Ustazah Nurul Huda binti Ismail',
    emel: 'nurulhuda@etasmiq.edu.my',
    noTelefon: '012-6649123',
    status: 'Aktif',
    createdAt: DEMO_CREATED_AT,
    createdBy: DEMO_BY,
    isDemo: true,
  },
  {
    id: 'tch-3',
    teacherCode: 'GR-003',
    nama: 'Ustaz Muhammad Hafizuddin bin Azhar',
    emel: 'hafizuddin@etasmiq.edu.my',
    noTelefon: '017-5503491',
    status: 'Aktif',
    createdAt: DEMO_CREATED_AT,
    createdBy: DEMO_BY,
    isDemo: true,
  },
];

export const SEED_CLASSES: SchoolClass[] = [
  {
    id: 'cls-1',
    namaKelas: '1 Al-Bukhari',
    tahunTingkatan: 'Tahun 1',
    teacherId: 'tch-1',
    createdAt: DEMO_CREATED_AT,
    createdBy: DEMO_BY,
    isDemo: true,
  },
  {
    id: 'cls-2',
    namaKelas: '3 Muslim',
    tahunTingkatan: 'Tahun 3',
    teacherId: 'tch-2',
    createdAt: DEMO_CREATED_AT,
    createdBy: DEMO_BY,
    isDemo: true,
  },
  {
    id: 'cls-3',
    namaKelas: '5 At-Tirmizi',
    tahunTingkatan: 'Tahun 5',
    teacherId: 'tch-3',
    createdAt: DEMO_CREATED_AT,
    createdBy: DEMO_BY,
    isDemo: true,
  },
];

const STUDENT_NAMES_DEMO = [
  'Muhammad Danial Hakim bin Roslan',
  'Nurul Iman Syahirah binti Zulkifli',
  'Ahmad Muaz bin Khairul Anuar',
  'Fatimah Az-Zahra binti Kamaruddin',
  'Wan Muhammad Rayyan bin Wan Azman',
  'Siti Mariam Husna binti Sulaiman',
  'Harith Iskandar bin Mohd Nazri',
  'Aina Sofea binti Ahmad Tajuddin',
  'Muhammad Luqman Al-Hakim bin Fauzi',
  'Damia Qaisara binti Mohd Shariff',
  'Amirul Mukminin bin Zainuddin',
  'Hana Humaira binti Abd Rahman',
];

const SURAH_ROTATION = [78, 87, 93, 96, 105, 112, 1, 67, 36, 18, 2, 114];

export const SEED_STUDENTS: Student[] = STUDENT_NAMES_DEMO.map((nama, idx) => {
  const num = idx + 1;
  const classIndex = Math.floor(idx / 4);
  const classObj = SEED_CLASSES[classIndex];
  const teacherObj = SEED_TEACHERS[idx % SEED_TEACHERS.length];
  const isIqra = classIndex === 0;
  const surahId = SURAH_ROTATION[idx % SURAH_ROTATION.length];
  const surahInfo = getSurahById(surahId);
  const needsGuidance = idx % 5 === 3;

  return {
    id: `std-${num}`,
    studentCode: `MRD-${String(num).padStart(3, '0')}`,
    nama,
    noPengenalan: `200${(idx % 6) + 1}1${(idx % 8) + 1}-01-${String(5100 + idx * 17)}`,
    tahunTingkatan: classObj.tahunTingkatan,
    classId: classObj.id,
    teacherId: teacherObj.id,
    tahapBacaan: isIqra ? 'Iqra' : 'Al-Quran',
    iqraSemasa: isIqra ? (idx % 6) + 1 : undefined,
    mukaSuratSemasa: isIqra ? 8 + idx * 3 : 12 + idx * 5,
    juzukSemasa: isIqra ? 1 : Math.min(30, surahInfo.juzukUtama),
    surahSemasaId: surahId,
    ayatSemasa: Math.min(((idx * 3) % 10) + 1, surahInfo.jumlahAyat),
    status: needsGuidance ? 'Perlu Bimbingan' : 'Aktif',
    createdAt: DEMO_CREATED_AT,
    createdBy: DEMO_BY,
    isDemo: true,
  };
});

export const SEED_USERS: UserAccount[] = [
  INITIAL_2027_USERS[0],
  ...SEED_TEACHERS.map((t, idx) => ({
    id: `usr-tch-${idx + 1}`,
    nama: t.nama,
    emel: t.emel,
    kataLaluan: 'tasmik2',
    role: Role.TEACHER,
    noTelefon: t.noTelefon,
    status: t.status,
    linkedEntityId: t.id,
    terakhirLogMasuk: '2027-01-04 07:45',
    createdAt: DEMO_CREATED_AT,
    createdBy: DEMO_BY,
    isDemo: true,
  })),
  ...SEED_STUDENTS.map((s, idx) => ({
    id: `usr-std-${idx + 1}`,
    nama: s.nama,
    emel: `murid${idx + 1}@etasmiq.edu.my`,
    kataLaluan: 'tasmik3',
    role: Role.STUDENT,
    noTelefon: `011-${String(2000000 + idx * 1357)}`,
    status: 'Aktif' as const,
    linkedEntityId: s.id,
    terakhirLogMasuk: '2027-01-04 15:10',
    createdAt: DEMO_CREATED_AT,
    createdBy: DEMO_BY,
    isDemo: true,
  })),
];

export const SEED_TASMIQ_RECORDS: TasmiqRecord[] = SEED_STUDENTS.map((student, idx) => {
  const teacher = SEED_TEACHERS.find((t) => t.id === student.teacherId) || SEED_TEACHERS[0];
  const dateStr = `2027-01-${String(5 + idx).padStart(2, '0')}`;
  const isIqra = student.tahapBacaan === 'Iqra';
  const surahInfo = getSurahById(student.surahSemasaId);
  const id = `tsk-${idx + 1}`;
  const status =
    idx % 5 === 3
      ? TasmiqReadingStatus.PERLU_MENGULANG
      : idx % 3 === 1
      ? TasmiqReadingStatus.SELESAI_PEMBETULAN
      : TasmiqReadingStatus.SELESAI_MENGUASAI;

  return {
    id,
    recordId: id,
    studentId: student.id,
    teacherId: teacher.id,
    classId: student.classId,
    sessionDate: dateStr,
    reading: {
      readingCategory: isIqra ? 'Iqra' : 'Al-Quran',
      iqraLevel: isIqra ? student.iqraSemasa || 1 : undefined,
      juzukNumber: isIqra ? undefined : student.juzukSemasa,
      pageStart: student.mukaSuratSemasa || 1,
      pageEnd: (student.mukaSuratSemasa || 1) + 1,
      surahNumber: surahInfo.id,
      surahName: surahInfo.nama,
      startAyah: 1,
      endAyah: Math.min(5, surahInfo.jumlahAyat),
      readingType: isIqra ? ReadingType.IQRA_BAHARU : ReadingType.TILAWAH,
    },
    assessments: {
      fluency: AssessmentGrade.BAIK,
      tajwid: AssessmentGrade.BAIK,
      makhraj: AssessmentGrade.BAIK,
      pronunciation: AssessmentGrade.BAIK,
      fluencyQuality: AssessmentGrade.BAIK,
    },
    status,
    teacherNotes: isIqra
      ? `Menguasai sebutan huruf dan baris pada Iqra' ${student.iqraSemasa || 1}.`
      : 'Bacaan lancar dengan bimbingan tajwid dan waqaf.',
    sessionId: 'ses-2027',
    createdAt: `${dateStr}T09:00:00Z`,
    updatedAt: `${dateStr}T09:15:00Z`,
    createdBy: teacher.nama,
    isDemo: true,
  };
});

export const SEED_ASSESSMENTS: Assessment[] = [];

export const SEED_AUDIT_LOGS: AuditLog[] = [];
