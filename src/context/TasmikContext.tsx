import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_2027_SESSIONS,
  INITIAL_2027_USERS,
  SEED_ASSESSMENTS,
  SEED_AUDIT_LOGS,
  SEED_CLASSES,
  SEED_SESSIONS,
  SEED_SETTINGS,
  SEED_STUDENTS,
  SEED_TASMIQ_RECORDS,
  SEED_TEACHERS,
  SEED_USERS,
} from '../data/seedData';
import { getFirebaseServices, isFirebaseConfigured } from '../lib/firebase';
import {
  deleteTasmiqRecordInFirestore,
  saveTasmiqRecordToFirestore,
  subscribeScopedEntities,
  subscribeTasmiqRecords,
  updateTasmiqRecordInFirestore,
} from '../services/tasmiqFirestore';
import {
  AcademicSession,
  Assessment,
  AuditLog,
  formatHomeReadingText,
  formatReadingProgressText,
  HomeReadingUpdate,
  PRIMARY_YEAR_LEVELS,
  ReadingCategory,
  Role,
  SchoolClass,
  SchoolSettings,
  Student,
  TasmiqReadingStatus,
  TasmiqRecord,
  Teacher,
  UserAccount,
} from '../types/tasmik';

export interface BulkImportStudentInput {
  nama: string;
  noPengenalan?: string;
  classId?: string;
  className?: string;
  tahunTingkatan?: string;
  tahapBacaan?: ReadingCategory;
  iqraSemasa?: number;
  juzukSemasa?: number;
  mukaSuratSemasa?: number;
  surahSemasaId?: number;
  ayatSemasa?: number;
}

const STORAGE_KEYS = {
  USERS: 'etasmiq_2027_v1_users',
  TEACHERS: 'etasmiq_2027_v1_teachers',
  STUDENTS: 'etasmiq_2027_v1_students',
  CLASSES: 'etasmiq_2027_v1_classes',
  RECORDS: 'etasmiq_2027_v1_records',
  ASSESSMENTS: 'etasmiq_2027_v1_assessments',
  SESSIONS: 'etasmiq_2027_v1_sessions',
  SETTINGS: 'etasmiq_2027_v1_settings',
  AUDIT: 'etasmiq_2027_v1_audit',
  HOME_UPDATES: 'etasmiq_2027_v1_home_updates',
  CURRENT_USER_ID: 'etasmiq_2027_v1_current_user_id',
};

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface TasmikContextValue {
  currentUser: UserAccount | null;
  firebaseReady: boolean;
  users: UserAccount[];
  teachers: Teacher[];
  students: Student[];
  classes: SchoolClass[];
  tasmiqRecords: TasmiqRecord[];
  assessments: Assessment[];
  academicSessions: AcademicSession[];
  schoolSettings: SchoolSettings;
  auditLogs: AuditLog[];
  homeReadingUpdates: HomeReadingUpdate[];
  toasts: ToastMessage[];
  notify: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  login: (emel: string, kataLaluan: string) => { ok: boolean; error?: string };
  loginByRole: (role: Role, kataLaluan: string) => { ok: boolean; error?: string };
  logout: () => void;
  switchDemoAccount: (userId: string) => void;
  selectStudentProfile: (studentId: string) => void;
  addHomeReadingUpdate: (
    data: Omit<HomeReadingUpdate, 'id' | 'teacherId' | 'classId' | 'disemakGuru' | 'createdAt' | 'updatedAt'>
  ) => boolean;
  markHomeReadingReviewed: (updateId: string) => void;
  // Teachers
  addTeacher: (data: Omit<Teacher, 'id' | 'createdAt' | 'createdBy' | 'isDemo'>) => void;
  updateTeacher: (id: string, data: Partial<Teacher>) => void;
  deleteTeacher: (id: string) => void;
  // Students
  addStudent: (data: Omit<Student, 'id' | 'createdAt' | 'createdBy' | 'isDemo'>) => void;
  updateStudent: (id: string, data: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  importStudentsBulk: (
    items: BulkImportStudentInput[],
    options?: { overrideTeacherId?: string }
  ) => { importedCount: number; createdClassesCount: number };
  assignStudentsToTeacher: (studentIds: string[], targetClassId?: string) => number;
  // Classes
  addClass: (data: Omit<SchoolClass, 'id' | 'createdAt' | 'createdBy' | 'isDemo'>) => void;
  updateClass: (id: string, data: Partial<SchoolClass>) => void;
  deleteClass: (id: string) => void;
  // Tasmiq Records
  addTasmiqRecord: (
    data: Omit<TasmiqRecord, 'id' | 'recordId' | 'createdAt' | 'updatedAt' | 'createdBy' | 'isDemo'>,
    syncStudent?: boolean
  ) => Promise<boolean>;
  updateTasmiqRecord: (
    id: string,
    data: Partial<Omit<TasmiqRecord, 'id' | 'recordId' | 'createdAt' | 'createdBy'>>
  ) => Promise<boolean>;
  deleteTasmiqRecord: (id: string) => Promise<void>;
  // Assessments
  addAssessment: (data: Omit<Assessment, 'id' | 'createdAt' | 'createdBy' | 'isDemo'>) => void;
  updateAssessment: (id: string, data: Partial<Assessment>) => void;
  deleteAssessment: (id: string) => void;
  // Academic Sessions
  addSession: (data: Omit<AcademicSession, 'id' | 'createdAt' | 'createdBy' | 'isDemo'>) => void;
  activateSession: (id: string) => void;
  deleteSession: (id: string) => void;
  // Users
  addUser: (
    data: Omit<UserAccount, 'id' | 'createdAt' | 'createdBy' | 'isDemo' | 'terakhirLogMasuk'>
  ) => void;
  updateUser: (id: string, data: Partial<UserAccount>) => void;
  deleteUser: (id: string) => void;
  // Settings & 2027 / Demo management
  updateSchoolSettings: (data: Partial<SchoolSettings>) => void;
  clearDemoDataOnly: () => void;
  resetDemoData: () => void;
  clearAllDataFor2027: () => void;
}

const TasmikContext = createContext<TasmikContextValue | null>(null);

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function nowReadable(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function loadInitialUsers(): UserAccount[] {
  const stored = loadStorage<UserAccount[]>(STORAGE_KEYS.USERS, INITIAL_2027_USERS);
  const migrated = stored.map((u) => {
    if (u.role === Role.ADMIN && u.kataLaluan === 'admin123') {
      return { ...u, kataLaluan: 'tasmik1' };
    }
    if (u.role === Role.TEACHER && u.kataLaluan === 'guru123') {
      return { ...u, kataLaluan: 'tasmik2' };
    }
    if (u.role === Role.STUDENT && u.kataLaluan === 'murid123') {
      return { ...u, kataLaluan: 'tasmik3' };
    }
    return u;
  });

  const existingRoles = new Set(migrated.map((u) => u.role));
  const missingDefaults = INITIAL_2027_USERS.filter((d) => !existingRoles.has(d.role));
  return [...migrated, ...missingDefaults];
}

export function TasmikProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<UserAccount[]>(loadInitialUsers);
  const [teachers, setTeachers] = useState<Teacher[]>(() =>
    loadStorage(STORAGE_KEYS.TEACHERS, [])
  );
  const [students, setStudents] = useState<Student[]>(() =>
    loadStorage(STORAGE_KEYS.STUDENTS, [])
  );
  const [classes, setClasses] = useState<SchoolClass[]>(() =>
    loadStorage(STORAGE_KEYS.CLASSES, [])
  );
  const [tasmiqRecords, setTasmiqRecords] = useState<TasmiqRecord[]>(() =>
    loadStorage(STORAGE_KEYS.RECORDS, [])
  );
  const [assessments, setAssessments] = useState<Assessment[]>(() =>
    loadStorage(STORAGE_KEYS.ASSESSMENTS, [])
  );
  const [academicSessions, setAcademicSessions] = useState<AcademicSession[]>(() =>
    loadStorage(STORAGE_KEYS.SESSIONS, INITIAL_2027_SESSIONS)
  );
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(() =>
    loadStorage(STORAGE_KEYS.SETTINGS, SEED_SETTINGS)
  );
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() =>
    loadStorage(STORAGE_KEYS.AUDIT, [])
  );
  const [homeReadingUpdates, setHomeReadingUpdates] = useState<HomeReadingUpdate[]>(() =>
    loadStorage(STORAGE_KEYS.HOME_UPDATES, [])
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
    if (!saved || saved === 'LOGGED_OUT') return null;
    return saved;
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const firebaseReady = isFirebaseConfigured();

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }, [users]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(teachers));
  }, [teachers]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
  }, [students]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(classes));
  }, [classes]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(tasmiqRecords));
  }, [tasmiqRecords]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ASSESSMENTS, JSON.stringify(assessments));
  }, [assessments]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(academicSessions));
  }, [academicSessions]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(schoolSettings));
  }, [schoolSettings]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AUDIT, JSON.stringify(auditLogs));
  }, [auditLogs]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.HOME_UPDATES, JSON.stringify(homeReadingUpdates));
  }, [homeReadingUpdates]);
  useEffect(() => {
    if (currentUserId) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, currentUserId);
    } else {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, 'LOGGED_OUT');
    }
  }, [currentUserId]);

  const currentUser = users.find((u) => u.id === currentUserId) ?? null;

  // Real-time Firestore subscription when Firebase Auth + Firestore are configured
  useEffect(() => {
    if (!firebaseReady || !currentUser) return;
    const { auth } = getFirebaseServices();
    if (!auth?.currentUser) return;

    const unsubscribeRecords = subscribeTasmiqRecords(
      currentUser.role,
      currentUser.linkedEntityId,
      (remoteRecords) => {
        if (remoteRecords.length > 0) {
          setTasmiqRecords(remoteRecords);
        }
      },
      () => {
        // Keep current cached records if permission/network issue arises
      }
    );

    const unsubscribeEntities = subscribeScopedEntities(
      currentUser.role,
      currentUser.linkedEntityId,
      {
        onStudents: (items) => {
          if (items.length > 0) setStudents(items as unknown as Student[]);
        },
        onTeachers: (items) => {
          if (items.length > 0) setTeachers(items as unknown as Teacher[]);
        },
        onClasses: (items) => {
          if (items.length > 0) setClasses(items as unknown as SchoolClass[]);
        },
        onAssessments: (items) => {
          if (items.length > 0) setAssessments(items as unknown as Assessment[]);
        },
      }
    );

    return () => {
      unsubscribeRecords();
      unsubscribeEntities();
    };
  }, [firebaseReady, currentUser?.id, currentUser?.role, currentUser?.linkedEntityId]);

  const notify = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const recordAudit = (
    action: AuditLog['action'],
    module: string,
    summary: string,
    actorOverride?: UserAccount
  ) => {
    const actor = actorOverride || currentUser;
    if (!actor) return;
    const entry: AuditLog = {
      id: makeId('aud'),
      timestamp: nowReadable(),
      actorName: actor.nama,
      actorRole: actor.role,
      action,
      module,
      summary,
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 150));
  };

  const login = (emel: string, kataLaluan: string) => {
    const found = users.find(
      (u) => u.emel.trim().toLowerCase() === emel.trim().toLowerCase() && u.kataLaluan === kataLaluan
    );
    if (!found) {
      return { ok: false, error: 'Emel atau kata laluan tidak sah.' };
    }
    if (found.status !== 'Aktif') {
      return { ok: false, error: 'Akaun ini tidak aktif. Sila hubungi Pentadbir sekolah.' };
    }
    const ts = nowReadable();
    setUsers((prev) => prev.map((u) => (u.id === found.id ? { ...u, terakhirLogMasuk: ts } : u)));
    setCurrentUserId(found.id);
    recordAudit('LOG MASUK', 'Pengesahan', `${found.nama} log masuk (${found.role}).`, found);
    notify(`Selamat datang, ${found.nama}`, 'success');
    return { ok: true };
  };

  const loginByRole = (role: Role, kataLaluan: string) => {
    const trimmedPass = kataLaluan.trim();
    if (!trimmedPass) {
      return { ok: false, error: 'Sila masukkan kata laluan anda.' };
    }
    const candidates = users.filter((u) => u.role === role && u.kataLaluan === trimmedPass);
    if (candidates.length === 0) {
      return {
        ok: false,
        error: 'Kata laluan tidak sah bagi peranan yang dipilih.',
      };
    }
    const found = candidates.find((u) => u.status === 'Aktif');
    if (!found) {
      return { ok: false, error: 'Akaun ini tidak aktif. Sila hubungi Pentadbir sekolah.' };
    }
    const ts = nowReadable();
    setUsers((prev) => prev.map((u) => (u.id === found.id ? { ...u, terakhirLogMasuk: ts } : u)));
    setCurrentUserId(found.id);
    recordAudit('LOG MASUK', 'Pengesahan', `${found.nama} log masuk sebagai ${found.role}.`, found);
    notify(`Selamat datang, ${found.nama}`, 'success');
    return { ok: true };
  };

  const logout = () => {
    setCurrentUserId(null);
    notify('Anda telah log keluar daripada sistem.', 'info');
  };

  const switchDemoAccount = (userId: string) => {
    const found = users.find((u) => u.id === userId);
    if (!found || found.status !== 'Aktif') {
      notify('Akaun tidak ditemui atau tidak aktif.', 'error');
      return;
    }
    setCurrentUserId(found.id);
    recordAudit('LOG MASUK', 'Tukar Akaun Demo', `Bertukar kepada ${found.nama} (${found.role}).`, found);
    notify(`Ditukar kepada akaun ${found.nama}`, 'info');
  };

  const selectStudentProfile = (studentId: string) => {
    if (!currentUser || currentUser.role !== Role.STUDENT) return;
    const foundStudent = students.find((s) => s.id === studentId);
    if (!foundStudent) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? { ...u, linkedEntityId: foundStudent.id }
          : u
      )
    );
    notify(`Profil murid dipilih: ${foundStudent.nama}`, 'info');
  };

  const addHomeReadingUpdate = (
    data: Omit<HomeReadingUpdate, 'id' | 'teacherId' | 'classId' | 'disemakGuru' | 'createdAt' | 'updatedAt'>
  ): boolean => {
    const targetStudent = students.find((s) => s.id === data.studentId);
    if (!targetStudent) {
      notify('Sila pilih nama dan kelas murid terlebih dahulu.', 'error');
      return false;
    }
    if (data.mukaSuratAkhir < data.mukaSuratMula) {
      notify('Muka surat akhir mestilah sama atau lebih besar daripada muka surat mula.', 'error');
      return false;
    }

    const stamp = nowIso();
    const item: HomeReadingUpdate = {
      ...data,
      id: makeId('hru'),
      teacherId: targetStudent.teacherId,
      classId: targetStudent.classId,
      disemakGuru: false,
      createdAt: stamp,
      updatedAt: stamp,
    };

    setHomeReadingUpdates((prev) => [item, ...prev]);

    // Segerakkan tahap bacaan semasa murid supaya guru terus nampak kemajuan terkini
    const isIqra = data.kategoriBacaan === 'Iqra';
    setStudents((prev) =>
      prev.map((s) =>
        s.id === targetStudent.id
          ? {
              ...s,
              tahapBacaan: data.kategoriBacaan,
              iqraSemasa: isIqra ? data.iqraLevel || s.iqraSemasa || 1 : s.iqraSemasa,
              juzukSemasa: isIqra ? s.juzukSemasa : data.juzukNumber || s.juzukSemasa,
              surahSemasaId: !isIqra && data.surahNumber ? data.surahNumber : s.surahSemasaId,
              mukaSuratSemasa: data.mukaSuratAkhir,
            }
          : s
      )
    );

    recordAudit(
      'TAMBAH',
      'Bacaan Di Rumah',
      `${targetStudent.nama} mengemas kini bacaan di rumah (${formatHomeReadingText(item)}).`
    );
    notify('Maklumat bacaan di rumah berjaya disimpan untuk semakan guru tasmik.', 'success');
    return true;
  };

  const markHomeReadingReviewed = (updateId: string) => {
    if (!currentUser || currentUser.role === Role.STUDENT) {
      notify('Hanya guru atau pentadbir dibenarkan mengesahkan semakan.', 'error');
      return;
    }
    const stamp = nowIso();
    setHomeReadingUpdates((prev) =>
      prev.map((u) => (u.id === updateId ? { ...u, disemakGuru: true, updatedAt: stamp } : u))
    );
    notify('Status bacaan di rumah ditandakan telah disemak.', 'success');
  };

  // Teachers CRUD (Admin only)
  const addTeacher = (data: Omit<Teacher, 'id' | 'createdAt' | 'createdBy' | 'isDemo'>) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir dibenarkan menambah rekod guru.', 'error');
      return;
    }
    const item: Teacher = {
      ...data,
      id: makeId('tch'),
      createdAt: nowIso(),
      createdBy: currentUser.nama,
      isDemo: false,
    };
    setTeachers((prev) => [item, ...prev]);
    recordAudit('TAMBAH', 'Pengurusan Guru', `Menambah guru: ${data.nama} (${data.teacherCode}).`);
    notify(`Guru ${data.nama} berjaya ditambah.`);
  };

  const updateTeacher = (id: string, data: Partial<Teacher>) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir dibenarkan mengemas kini guru.', 'error');
      return;
    }
    setTeachers((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
    recordAudit('KEMAS KINI', 'Pengurusan Guru', `Mengemas kini maklumat guru ID ${id}.`);
    notify('Maklumat guru berjaya dikemas kini.');
  };

  const deleteTeacher = (id: string) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir dibenarkan memadam guru.', 'error');
      return;
    }
    const target = teachers.find((t) => t.id === id);
    setTeachers((prev) => prev.filter((t) => t.id !== id));
    recordAudit('PADAM', 'Pengurusan Guru', `Memadam guru: ${target?.nama || id}.`);
    notify('Rekod guru berjaya dipadam.');
  };

  // Students CRUD (Admin only)
  const addStudent = (data: Omit<Student, 'id' | 'createdAt' | 'createdBy' | 'isDemo'>) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir dibenarkan mendaftar murid.', 'error');
      return;
    }
    const item: Student = {
      ...data,
      id: makeId('std'),
      createdAt: nowIso(),
      createdBy: currentUser.nama,
      isDemo: false,
    };
    setStudents((prev) => [item, ...prev]);
    recordAudit('TAMBAH', 'Pengurusan Murid', `Mendaftar murid baharu: ${data.nama}.`);
    notify(`Murid ${data.nama} berjaya ditambah.`);
  };

  const updateStudent = (id: string, data: Partial<Student>) => {
    if (currentUser?.role === Role.STUDENT) {
      notify('Murid tidak dibenarkan mengubah rekod murid.', 'error');
      return;
    }
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
    recordAudit('KEMAS KINI', 'Pengurusan Murid', `Mengemas kini profil/agihan murid ID ${id}.`);
    notify('Maklumat murid berjaya dikemas kini.');
  };

  const ensureTeacherEntityForCurrentUser = (): string => {
    if (!currentUser) return '';
    if (currentUser.role !== Role.TEACHER) {
      return currentUser.linkedEntityId || '';
    }
    if (
      currentUser.linkedEntityId &&
      teachers.some((t) => t.id === currentUser.linkedEntityId)
    ) {
      return currentUser.linkedEntityId;
    }

    const newTeacherId = currentUser.linkedEntityId || makeId('tch');
    const maxCodeNum = teachers.reduce((max, t) => {
      const m = t.teacherCode.match(/(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    const newTeacher: Teacher = {
      id: newTeacherId,
      teacherCode: `GR-${String(maxCodeNum + 1).padStart(3, '0')}`,
      nama: currentUser.nama,
      emel: currentUser.emel,
      noTelefon: currentUser.noTelefon || '-',
      status: 'Aktif',
      createdAt: nowIso(),
      createdBy: currentUser.nama,
      isDemo: false,
    };
    setTeachers((prev) => (prev.some((t) => t.id === newTeacherId) ? prev : [newTeacher, ...prev]));
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, linkedEntityId: newTeacherId } : u))
    );
    return newTeacherId;
  };

  const importStudentsBulk = (
    items: BulkImportStudentInput[],
    options?: { overrideTeacherId?: string }
  ): { importedCount: number; createdClassesCount: number } => {
    if (!currentUser || currentUser.role === Role.STUDENT) {
      notify('Murid tidak dibenarkan mengimport maklumat murid.', 'error');
      return { importedCount: 0, createdClassesCount: 0 };
    }
    const validItems = items.filter((item) => item.nama.trim().length > 0);
    if (validItems.length === 0) {
      notify('Sila pilih sekurang-kurangnya seorang murid untuk diimport.', 'error');
      return { importedCount: 0, createdClassesCount: 0 };
    }

    const effectiveTeacherId =
      currentUser.role === Role.TEACHER
        ? ensureTeacherEntityForCurrentUser()
        : options?.overrideTeacherId || '';

    const stamp = nowIso();
    const createdClasses: SchoolClass[] = [];

    const resolveClass = (
      classId?: string,
      className?: string,
      tahunTingkatan?: string
    ): { id: string; tahun: string } => {
      if (classId) {
        const existingById = classes.find((c) => c.id === classId);
        if (existingById) {
          return {
            id: existingById.id,
            tahun: tahunTingkatan || existingById.tahunTingkatan,
          };
        }
      }
      const cleanName = (className || '').trim();
      const inferredTahun =
        tahunTingkatan && (PRIMARY_YEAR_LEVELS as readonly string[]).includes(tahunTingkatan)
          ? tahunTingkatan
          : 'Tahun 1';

      if (!cleanName) {
        return { id: '', tahun: inferredTahun };
      }

      const pool = [...classes, ...createdClasses];
      const matched = pool.find(
        (c) => c.namaKelas.trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (matched) {
        return { id: matched.id, tahun: tahunTingkatan || matched.tahunTingkatan };
      }

      const newClass: SchoolClass = {
        id: makeId('cls'),
        namaKelas: cleanName,
        tahunTingkatan: inferredTahun,
        teacherId: effectiveTeacherId,
        createdAt: stamp,
        createdBy: currentUser.nama,
        isDemo: false,
      };
      createdClasses.push(newClass);
      return { id: newClass.id, tahun: newClass.tahunTingkatan };
    };

    let nextStudentNum = students.reduce((max, s) => {
      const m = s.studentCode.match(/(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);

    const newStudents: Student[] = validItems.map((item) => {
      nextStudentNum += 1;
      const resolvedClass = resolveClass(item.classId, item.className, item.tahunTingkatan);
      const isIqra = (item.tahapBacaan || 'Iqra') === 'Iqra';
      return {
        id: makeId('std'),
        studentCode: `MRD-${String(nextStudentNum).padStart(3, '0')}`,
        nama: item.nama.trim(),
        noPengenalan: (item.noPengenalan || '').trim() || '-',
        tahunTingkatan: resolvedClass.tahun,
        classId: resolvedClass.id,
        teacherId: effectiveTeacherId,
        tahapBacaan: isIqra ? 'Iqra' : 'Al-Quran',
        iqraSemasa: isIqra ? Math.min(6, Math.max(1, item.iqraSemasa || 1)) : undefined,
        mukaSuratSemasa: Math.max(1, item.mukaSuratSemasa || 1),
        juzukSemasa: isIqra ? 1 : Math.min(30, Math.max(1, item.juzukSemasa || 1)),
        surahSemasaId: Math.min(114, Math.max(1, item.surahSemasaId || 1)),
        ayatSemasa: Math.max(1, item.ayatSemasa || 1),
        status: 'Aktif',
        createdAt: stamp,
        createdBy: currentUser.nama,
        isDemo: false,
      };
    });

    if (createdClasses.length > 0) {
      setClasses((prev) => [...createdClasses, ...prev]);
    }
    setStudents((prev) => [...newStudents, ...prev]);
    recordAudit(
      'TAMBAH',
      'Import Pukal Murid',
      `Mengimport ${newStudents.length} murid${
        createdClasses.length > 0 ? ` dan ${createdClasses.length} kelas baharu` : ''
      }.`
    );
    notify(
      `${newStudents.length} murid berjaya diimport ke dalam senarai seliaan anda.`,
      'success'
    );
    return {
      importedCount: newStudents.length,
      createdClassesCount: createdClasses.length,
    };
  };

  const assignStudentsToTeacher = (studentIds: string[], targetClassId?: string): number => {
    if (!currentUser || currentUser.role === Role.STUDENT) {
      notify('Akses ditolak.', 'error');
      return 0;
    }
    if (studentIds.length === 0) return 0;
    const effectiveTeacherId =
      currentUser.role === Role.TEACHER ? ensureTeacherEntityForCurrentUser() : '';
    const targetCls = targetClassId ? classes.find((c) => c.id === targetClassId) : undefined;
    const idSet = new Set(studentIds);

    setStudents((prev) =>
      prev.map((s) => {
        if (!idSet.has(s.id)) return s;
        return {
          ...s,
          teacherId: effectiveTeacherId || s.teacherId,
          classId: targetCls ? targetCls.id : s.classId,
          tahunTingkatan: targetCls ? targetCls.tahunTingkatan : s.tahunTingkatan,
        };
      })
    );
    recordAudit(
      'KEMAS KINI',
      'Agihan Murid Guru',
      `Memilih ${studentIds.length} murid untuk ditasmik oleh ${currentUser.nama}.`
    );
    notify(`${studentIds.length} murid telah ditambah ke senarai tasmik anda.`, 'success');
    return studentIds.length;
  };

  const deleteStudent = (id: string) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir dibenarkan memadam murid.', 'error');
      return;
    }
    const target = students.find((s) => s.id === id);
    setStudents((prev) => prev.filter((s) => s.id !== id));
    setTasmiqRecords((prev) => prev.filter((r) => r.studentId !== id));
    setAssessments((prev) => prev.filter((a) => a.studentId !== id));
    recordAudit('PADAM', 'Pengurusan Murid', `Memadam murid: ${target?.nama || id}.`);
    notify('Rekod murid berjaya dipadam.');
  };

  // Classes CRUD (Admin only)
  const addClass = (data: Omit<SchoolClass, 'id' | 'createdAt' | 'createdBy' | 'isDemo'>) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir dibenarkan menambah kelas.', 'error');
      return;
    }
    const item: SchoolClass = {
      ...data,
      id: makeId('cls'),
      createdAt: nowIso(),
      createdBy: currentUser.nama,
      isDemo: false,
    };
    setClasses((prev) => [item, ...prev]);
    recordAudit('TAMBAH', 'Pengurusan Kelas', `Menambah kelas: ${data.namaKelas}.`);
    notify(`Kelas ${data.namaKelas} berjaya ditambah.`);
  };

  const updateClass = (id: string, data: Partial<SchoolClass>) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir dibenarkan mengemas kini kelas.', 'error');
      return;
    }
    setClasses((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
    recordAudit('KEMAS KINI', 'Pengurusan Kelas', `Mengemas kini maklumat kelas ID ${id}.`);
    notify('Maklumat kelas berjaya dikemas kini.');
  };

  const deleteClass = (id: string) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir dibenarkan memadam kelas.', 'error');
      return;
    }
    const target = classes.find((c) => c.id === id);
    setClasses((prev) => prev.filter((c) => c.id !== id));
    recordAudit('PADAM', 'Pengurusan Kelas', `Memadam kelas: ${target?.namaKelas || id}.`);
    notify('Rekod kelas berjaya dipadam.');
  };

  // Tasmiq Records CRUD (Admin + Teacher for assigned students)
  const addTasmiqRecord = async (
    data: Omit<TasmiqRecord, 'id' | 'recordId' | 'createdAt' | 'updatedAt' | 'createdBy' | 'isDemo'>,
    syncStudent = true
  ): Promise<boolean> => {
    if (!currentUser || currentUser.role === Role.STUDENT) {
      notify('Murid tidak dibenarkan mencipta rekod tasmik.', 'error');
      return false;
    }

    const targetStudent = students.find((s) => s.id === data.studentId);
    if (!targetStudent) {
      notify('Murid yang dipilih tidak ditemui.', 'error');
      return false;
    }

    // Strict RBAC check: teacher can only record assigned students
    if (
      currentUser.role === Role.TEACHER &&
      targetStudent.teacherId !== currentUser.linkedEntityId
    ) {
      notify('Akses ditolak: Anda hanya dibenarkan merekod murid di bawah seliaan anda.', 'error');
      return false;
    }

    const newId = makeId('tsk');
    const stamp = nowIso();
    const item: TasmiqRecord = {
      ...data,
      id: newId,
      recordId: newId,
      teacherId:
        currentUser.role === Role.TEACHER
          ? currentUser.linkedEntityId || data.teacherId
          : data.teacherId,
      createdAt: stamp,
      updatedAt: stamp,
      createdBy: currentUser.nama,
      isDemo: false,
    };

    try {
      if (firebaseReady) {
        await saveTasmiqRecordToFirestore(item);
      }
      setTasmiqRecords((prev) => [item, ...prev]);

      if (syncStudent) {
        const isIqraRecord = data.reading.readingCategory === 'Iqra';
        setStudents((prev) =>
          prev.map((s) =>
            s.id === data.studentId
              ? {
                  ...s,
                  tahapBacaan: isIqraRecord ? 'Iqra' : 'Al-Quran',
                  iqraSemasa: isIqraRecord
                    ? data.reading.iqraLevel || s.iqraSemasa || 1
                    : s.iqraSemasa,
                  mukaSuratSemasa:
                    data.reading.pageEnd ?? data.reading.pageStart ?? s.mukaSuratSemasa,
                  juzukSemasa: isIqraRecord
                    ? s.juzukSemasa
                    : data.reading.juzukNumber || s.juzukSemasa,
                  surahSemasaId: isIqraRecord ? s.surahSemasaId : data.reading.surahNumber,
                  ayatSemasa: isIqraRecord ? s.ayatSemasa : data.reading.endAyah,
                  status:
                    data.status === TasmiqReadingStatus.PERLU_MENGULANG
                      ? 'Perlu Bimbingan'
                      : s.status === 'Perlu Bimbingan' &&
                        data.status === TasmiqReadingStatus.SELESAI_MENGUASAI
                      ? 'Aktif'
                      : s.status,
                }
              : s
          )
        );
      }

      const summaryReading = formatReadingProgressText(data.reading).compact;
      recordAudit(
        'TAMBAH',
        'Rekod Tasmik',
        `Merekod borang tasmik digital (${summaryReading}) bagi ${targetStudent.nama}.`
      );
      notify(`Rekod tasmik bagi ${targetStudent.nama} berjaya disimpan.`);
      return true;
    } catch {
      notify('Gagal menyimpan rekod tasmik ke pangkalan data Firestore.', 'error');
      return false;
    }
  };

  const updateTasmiqRecord = async (
    id: string,
    data: Partial<Omit<TasmiqRecord, 'id' | 'recordId' | 'createdAt' | 'createdBy'>>
  ): Promise<boolean> => {
    if (!currentUser || currentUser.role === Role.STUDENT) {
      notify('Murid tidak dibenarkan mengubah rekod tasmik.', 'error');
      return false;
    }

    const existing = tasmiqRecords.find((r) => r.id === id);
    if (!existing) {
      notify('Rekod tasmik tidak ditemui.', 'error');
      return false;
    }

    if (
      currentUser.role === Role.TEACHER &&
      existing.teacherId !== currentUser.linkedEntityId
    ) {
      notify('Akses ditolak: Anda hanya dibenarkan mengemas kini rekod seliaan anda.', 'error');
      return false;
    }

    const stamp = nowIso();
    try {
      if (firebaseReady) {
        await updateTasmiqRecordInFirestore(existing.recordId || id, data);
      }
      setTasmiqRecords((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...data, updatedAt: stamp } : r))
      );
      recordAudit('KEMAS KINI', 'Rekod Tasmik', `Mengemas kini rekod tasmik ID ${id}.`);
      notify('Rekod tasmik berjaya dikemas kini.');
      return true;
    } catch {
      notify('Gagal mengemas kini rekod tasmik di Firestore.', 'error');
      return false;
    }
  };

  const deleteTasmiqRecord = async (id: string): Promise<void> => {
    if (!currentUser || currentUser.role === Role.STUDENT) {
      notify('Murid tidak dibenarkan memadam rekod tasmik.', 'error');
      return;
    }
    const existing = tasmiqRecords.find((r) => r.id === id);
    if (
      currentUser.role === Role.TEACHER &&
      existing &&
      existing.teacherId !== currentUser.linkedEntityId
    ) {
      notify('Akses ditolak: Anda hanya boleh memadam rekod seliaan anda.', 'error');
      return;
    }
    try {
      if (firebaseReady && existing) {
        await deleteTasmiqRecordInFirestore(existing.recordId || id);
      }
      setTasmiqRecords((prev) => prev.filter((r) => r.id !== id));
      recordAudit('PADAM', 'Rekod Tasmik', `Memadam rekod tasmik ID ${id}.`);
      notify('Rekod tasmik telah dipadam.');
    } catch {
      notify('Gagal memadam rekod tasmik di Firestore.', 'error');
    }
  };

  // Assessments CRUD (Admin + Teacher; Student read-only)
  const addAssessment = (data: Omit<Assessment, 'id' | 'createdAt' | 'createdBy' | 'isDemo'>) => {
    if (currentUser?.role === Role.STUDENT) {
      notify('Murid tidak dibenarkan merekod atau mengubah penilaian guru.', 'error');
      return;
    }
    const item: Assessment = {
      ...data,
      id: makeId('asm'),
      createdAt: nowIso(),
      createdBy: currentUser?.nama || 'Guru',
      isDemo: false,
    };
    setAssessments((prev) => [item, ...prev]);
    const studentName = students.find((s) => s.id === data.studentId)?.nama || data.studentId;
    recordAudit(
      'TAMBAH',
      'Penilaian Bacaan',
      `Mengesahkan penilaian 5 aspek bacaan bagi ${studentName}.`
    );
    notify('Penilaian bacaan berjaya direkod dan disahkan.');
  };

  const updateAssessment = (id: string, data: Partial<Assessment>) => {
    if (currentUser?.role === Role.STUDENT) {
      notify('Murid tidak dibenarkan mengubah penilaian guru.', 'error');
      return;
    }
    setAssessments((prev) => prev.map((a) => (a.id === id ? { ...a, ...data } : a)));
    recordAudit('KEMAS KINI', 'Penilaian Bacaan', `Mengemas kini penilaian ID ${id}.`);
    notify('Penilaian bacaan berjaya dikemas kini.');
  };

  const deleteAssessment = (id: string) => {
    if (currentUser?.role !== Role.ADMIN && currentUser?.role !== Role.TEACHER) {
      notify('Akses ditolak.', 'error');
      return;
    }
    setAssessments((prev) => prev.filter((a) => a.id !== id));
    recordAudit('PADAM', 'Penilaian Bacaan', `Memadam rekod penilaian ID ${id}.`);
    notify('Rekod penilaian telah dipadam.');
  };

  // Academic Sessions (Admin only)
  const addSession = (data: Omit<AcademicSession, 'id' | 'createdAt' | 'createdBy' | 'isDemo'>) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir dibenarkan mengurus sesi akademik.', 'error');
      return;
    }
    const item: AcademicSession = {
      ...data,
      id: makeId('ses'),
      createdAt: nowIso(),
      createdBy: currentUser.nama,
      isDemo: false,
    };
    setAcademicSessions((prev) =>
      data.aktif
        ? [item, ...prev.map((s) => ({ ...s, aktif: false }))]
        : [item, ...prev]
    );
    recordAudit('TAMBAH', 'Sesi Akademik', `Menambah sesi akademik ${data.namaSesi}.`);
    notify(`Sesi ${data.namaSesi} berjaya ditambah.`);
  };

  const activateSession = (id: string) => {
    if (currentUser?.role !== Role.ADMIN) return;
    const target = academicSessions.find((s) => s.id === id);
    setAcademicSessions((prev) => prev.map((s) => ({ ...s, aktif: s.id === id })));
    recordAudit('KEMAS KINI', 'Sesi Akademik', `Mengaktifkan ${target?.namaSesi || id}.`);
    notify(`Sesi aktif ditukar kepada ${target?.namaSesi}.`);
  };

  const deleteSession = (id: string) => {
    if (currentUser?.role !== Role.ADMIN) return;
    const target = academicSessions.find((s) => s.id === id);
    if (target?.aktif) {
      notify('Tidak boleh memadam sesi akademik yang sedang aktif.', 'error');
      return;
    }
    setAcademicSessions((prev) => prev.filter((s) => s.id !== id));
    recordAudit('PADAM', 'Sesi Akademik', `Memadam sesi ${target?.namaSesi || id}.`);
    notify('Sesi akademik dipadam.');
  };

  // Users CRUD (Admin only, prevent self role escalation)
  const addUser = (
    data: Omit<UserAccount, 'id' | 'createdAt' | 'createdBy' | 'isDemo' | 'terakhirLogMasuk'>
  ) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir dibenarkan mengurus akaun pengguna.', 'error');
      return;
    }
    const item: UserAccount = {
      ...data,
      id: makeId('usr'),
      terakhirLogMasuk: 'Belum log masuk',
      createdAt: nowIso(),
      createdBy: currentUser.nama,
      isDemo: false,
    };
    setUsers((prev) => [item, ...prev]);
    recordAudit('TAMBAH', 'Pengurusan Pengguna', `Menambah pengguna ${data.nama} (${data.role}).`);
    notify(`Akaun ${data.nama} berjaya didaftarkan.`);
  };

  const updateUser = (id: string, data: Partial<UserAccount>) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Anda tidak dibenarkan menukar peranan atau mengedit pengguna lain.', 'error');
      return;
    }
    if (id === currentUser.id && data.role && data.role !== currentUser.role) {
      notify('Pengguna tidak dibenarkan menaikkan atau menukar peranan sendiri.', 'error');
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...data } : u)));
    recordAudit('KEMAS KINI', 'Pengurusan Pengguna', `Mengemas kini akaun pengguna ID ${id}.`);
    notify('Maklumat pengguna berjaya dikemas kini.');
  };

  const deleteUser = (id: string) => {
    if (currentUser?.role !== Role.ADMIN) return;
    if (id === currentUserId) {
      notify('Anda tidak boleh memadam akaun sendiri.', 'error');
      return;
    }
    const target = users.find((u) => u.id === id);
    if (target?.role === Role.ADMIN && users.filter((u) => u.role === Role.ADMIN).length <= 1) {
      notify('Sekurang-kurangnya satu Pentadbir mesti dikekalkan.', 'error');
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== id));
    recordAudit('PADAM', 'Pengurusan Pengguna', `Memadam akaun pengguna ${target?.nama || id}.`);
    notify('Akaun pengguna telah dipadam.');
  };

  const updateSchoolSettings = (data: Partial<SchoolSettings>) => {
    if (currentUser?.role !== Role.ADMIN) {
      notify('Hanya Pentadbir boleh mengubah tetapan sekolah.', 'error');
      return;
    }
    setSchoolSettings((prev) => ({ ...prev, ...data }));
    recordAudit('TETAPAN', 'Tetapan Sekolah', 'Mengemas kini konfigurasi tetapan sekolah.');
    notify('Tetapan sekolah berjaya disimpan.');
  };

  const clearDemoDataOnly = () => {
    if (currentUser?.role !== Role.ADMIN) return;
    setTeachers((prev) => prev.filter((t) => !t.isDemo));
    setStudents((prev) => prev.filter((s) => !s.isDemo));
    setClasses((prev) => prev.filter((c) => !c.isDemo));
    setTasmiqRecords((prev) => prev.filter((r) => !r.isDemo));
    setAssessments((prev) => prev.filter((a) => !a.isDemo));
    setUsers((prev) => prev.filter((u) => !u.isDemo || u.id === currentUser.id));
    recordAudit('TETAPAN', 'Data Demonstrasi', 'Membersihkan rekod berlabel data demonstrasi.');
    notify('Semua data demonstrasi telah dibersihkan (data sebenar dikekalkan).', 'info');
  };

  const resetDemoData = () => {
    setUsers(SEED_USERS);
    setTeachers(SEED_TEACHERS);
    setStudents(SEED_STUDENTS);
    setClasses(SEED_CLASSES);
    setTasmiqRecords(SEED_TASMIQ_RECORDS);
    setAssessments(SEED_ASSESSMENTS);
    setAcademicSessions(SEED_SESSIONS);
    setSchoolSettings({ ...SEED_SETTINGS, tunjukDataDemonstrasi: true });
    setAuditLogs(SEED_AUDIT_LOGS);
    setCurrentUserId(SEED_USERS[0].id);
    notify('Data contoh sekolah rendah (Tahun 1–5, Iqra & Juzuk) dimuatkan.', 'info');
  };

  const clearAllDataFor2027 = () => {
    if (currentUser?.role !== Role.ADMIN) return;
    setTeachers([]);
    setStudents([]);
    setClasses([]);
    setTasmiqRecords([]);
    setAssessments([]);
    setAcademicSessions(INITIAL_2027_SESSIONS);
    setSchoolSettings({ ...SEED_SETTINGS, tunjukDataDemonstrasi: false });
    setUsers(INITIAL_2027_USERS);
    setAuditLogs([]);
    setHomeReadingUpdates([]);
    setCurrentUserId(INITIAL_2027_USERS[0].id);
    notify('Semua data telah dikosongkan. Sistem sedia digunakan oleh Penyelaras untuk Sesi 2027.', 'success');
  };

  // Visibility toggle for demo records if admin disables showDemo
  const visibleTeachers = schoolSettings.tunjukDataDemonstrasi
    ? teachers
    : teachers.filter((t) => !t.isDemo);
  const visibleStudents = schoolSettings.tunjukDataDemonstrasi
    ? students
    : students.filter((s) => !s.isDemo);
  const visibleClasses = schoolSettings.tunjukDataDemonstrasi
    ? classes
    : classes.filter((c) => !c.isDemo);
  const visibleRecords = schoolSettings.tunjukDataDemonstrasi
    ? tasmiqRecords
    : tasmiqRecords.filter((r) => !r.isDemo);
  const visibleAssessments = schoolSettings.tunjukDataDemonstrasi
    ? assessments
    : assessments.filter((a) => !a.isDemo);

  return (
    <TasmikContext.Provider
      value={{
        currentUser,
        firebaseReady,
        users,
        teachers: visibleTeachers,
        students: visibleStudents,
        classes: visibleClasses,
        tasmiqRecords: visibleRecords,
        assessments: visibleAssessments,
        academicSessions,
        schoolSettings,
        auditLogs,
        homeReadingUpdates,
        toasts,
        notify,
        dismissToast,
        login,
        loginByRole,
        logout,
        switchDemoAccount,
        selectStudentProfile,
        addHomeReadingUpdate,
        markHomeReadingReviewed,
        addTeacher,
        updateTeacher,
        deleteTeacher,
        addStudent,
        updateStudent,
        deleteStudent,
        importStudentsBulk,
        assignStudentsToTeacher,
        addClass,
        updateClass,
        deleteClass,
        addTasmiqRecord,
        updateTasmiqRecord,
        deleteTasmiqRecord,
        addAssessment,
        updateAssessment,
        deleteAssessment,
        addSession,
        activateSession,
        deleteSession,
        addUser,
        updateUser,
        deleteUser,
        updateSchoolSettings,
        clearDemoDataOnly,
        resetDemoData,
        clearAllDataFor2027,
      }}
    >
      {children}
    </TasmikContext.Provider>
  );
}

export function useTasmik(): TasmikContextValue {
  const ctx = useContext(TasmikContext);
  if (!ctx) throw new Error('useTasmik mesti digunakan di dalam TasmikProvider');
  return ctx;
}
