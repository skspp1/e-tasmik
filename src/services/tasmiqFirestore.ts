import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS, getFirebaseServices } from '../lib/firebase';
import { Role, TasmiqRecord } from '../types/tasmik';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const { auth } = getFirebaseServices();
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error:', serialized);
  throw new Error(serialized);
}

export async function testFirestoreConnection(): Promise<boolean> {
  const { configured, db } = getFirebaseServices();
  if (!configured || !db) return false;
  try {
    await getDocFromServer(doc(db, FIRESTORE_COLLECTIONS.SCHOOL_SETTINGS, 'school-main'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Sila semak sambungan konfigurasi Firebase anda.');
    }
    return false;
  }
}

function normalizeTimestamp(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

export function subscribeTasmiqRecords(
  role: Role,
  linkedEntityId: string | undefined,
  onRecords: (records: TasmiqRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { configured, db, auth } = getFirebaseServices();
  if (!configured || !db || !auth?.currentUser) {
    return () => {};
  }

  const colRef = collection(db, FIRESTORE_COLLECTIONS.TASMIQ_RECORDS);
  let q = query(colRef, orderBy('sessionDate', 'desc'), limit(150));

  if (role === Role.TEACHER && linkedEntityId) {
    q = query(
      colRef,
      where('teacherId', '==', linkedEntityId),
      orderBy('sessionDate', 'desc'),
      limit(150)
    );
  } else if (role === Role.STUDENT && linkedEntityId) {
    q = query(
      colRef,
      where('studentId', '==', linkedEntityId),
      orderBy('sessionDate', 'desc'),
      limit(150)
    );
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: TasmiqRecord[] = snapshot.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        const reading = (raw.reading as TasmiqRecord['reading']) || {
          surahNumber: 1,
          surahName: 'Al-Fatihah',
          startAyah: 1,
          endAyah: 7,
          readingType: 'Hafazan Baharu',
        };
        const assessments = (raw.assessments as TasmiqRecord['assessments']) || {
          fluency: 'Baik',
          tajwid: 'Baik',
          makhraj: 'Baik',
          pronunciation: 'Baik',
          fluencyQuality: 'Baik',
        };
        return {
          id: d.id,
          recordId: String(raw.recordId || d.id),
          studentId: String(raw.studentId || ''),
          teacherId: String(raw.teacherId || ''),
          classId: String(raw.classId || ''),
          sessionDate: String(raw.sessionDate || ''),
          reading,
          assessments,
          status: raw.status as TasmiqRecord['status'],
          teacherNotes: String(raw.teacherNotes || ''),
          createdBy: String(raw.createdBy || ''),
          createdAt: normalizeTimestamp(raw.createdAt),
          updatedAt: normalizeTimestamp(raw.updatedAt),
          sessionId: String(raw.sessionId || 'ses-2027'),
          isDemo: Boolean(raw.isDemo),
        };
      });
      onRecords(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, FIRESTORE_COLLECTIONS.TASMIQ_RECORDS);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeScopedEntities(
  role: Role,
  linkedEntityId: string | undefined,
  callbacks: {
    onStudents?: (items: Record<string, unknown>[]) => void;
    onTeachers?: (items: Record<string, unknown>[]) => void;
    onClasses?: (items: Record<string, unknown>[]) => void;
    onAssessments?: (items: Record<string, unknown>[]) => void;
  }
): () => void {
  const { configured, db, auth } = getFirebaseServices();
  if (!configured || !db || !auth?.currentUser) {
    return () => {};
  }

  const unsubs: (() => void)[] = [];

  if (callbacks.onTeachers) {
    const qTeachers = query(collection(db, FIRESTORE_COLLECTIONS.TEACHERS), limit(100));
    unsubs.push(
      onSnapshot(
        qTeachers,
        (snap) => callbacks.onTeachers?.(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        () => {}
      )
    );
  }

  if (callbacks.onClasses) {
    const qClasses = query(collection(db, FIRESTORE_COLLECTIONS.CLASSES), limit(100));
    unsubs.push(
      onSnapshot(
        qClasses,
        (snap) => callbacks.onClasses?.(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        () => {}
      )
    );
  }

  if (callbacks.onStudents) {
    const stdCol = collection(db, FIRESTORE_COLLECTIONS.STUDENTS);
    const qStudents =
      role === Role.TEACHER && linkedEntityId
        ? query(stdCol, where('teacherId', '==', linkedEntityId), limit(150))
        : role === Role.STUDENT && linkedEntityId
        ? query(stdCol, where('id', '==', linkedEntityId), limit(5))
        : query(stdCol, limit(200));

    unsubs.push(
      onSnapshot(
        qStudents,
        (snap) => callbacks.onStudents?.(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        () => {}
      )
    );
  }

  if (callbacks.onAssessments) {
    const asmCol = collection(db, FIRESTORE_COLLECTIONS.ASSESSMENTS);
    const qAsm =
      role === Role.TEACHER && linkedEntityId
        ? query(asmCol, where('teacherId', '==', linkedEntityId), limit(150))
        : role === Role.STUDENT && linkedEntityId
        ? query(asmCol, where('studentId', '==', linkedEntityId), limit(150))
        : query(asmCol, limit(200));

    unsubs.push(
      onSnapshot(
        qAsm,
        (snap) => callbacks.onAssessments?.(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        () => {}
      )
    );
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function saveTasmiqRecordToFirestore(
  record: TasmiqRecord
): Promise<boolean> {
  const { configured, db, auth } = getFirebaseServices();
  if (!configured || !db || !auth?.currentUser) return false;

  const docPath = `${FIRESTORE_COLLECTIONS.TASMIQ_RECORDS}/${record.recordId}`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.TASMIQ_RECORDS, record.recordId), {
      recordId: record.recordId,
      studentId: record.studentId,
      teacherId: record.teacherId,
      classId: record.classId,
      sessionDate: record.sessionDate,
      reading: record.reading,
      assessments: record.assessments,
      status: record.status,
      teacherNotes: record.teacherNotes,
      sessionId: record.sessionId,
      createdBy: auth.currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateTasmiqRecordInFirestore(
  recordId: string,
  updates: Partial<
    Pick<
      TasmiqRecord,
      'studentId' | 'teacherId' | 'classId' | 'sessionDate' | 'reading' | 'assessments' | 'status' | 'teacherNotes'
    >
  >
): Promise<boolean> {
  const { configured, db, auth } = getFirebaseServices();
  if (!configured || !db || !auth?.currentUser) return false;

  const docPath = `${FIRESTORE_COLLECTIONS.TASMIQ_RECORDS}/${recordId}`;
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.TASMIQ_RECORDS, recordId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteTasmiqRecordInFirestore(recordId: string): Promise<boolean> {
  const { configured, db, auth } = getFirebaseServices();
  if (!configured || !db || !auth?.currentUser) return false;

  const docPath = `${FIRESTORE_COLLECTIONS.TASMIQ_RECORDS}/${recordId}`;
  try {
    await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.TASMIQ_RECORDS, recordId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
