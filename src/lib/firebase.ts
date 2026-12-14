import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';

export const FIRESTORE_COLLECTIONS = {
  USERS: 'users',
  TEACHERS: 'teachers',
  STUDENTS: 'students',
  CLASSES: 'classes',
  TASMIQ_RECORDS: 'tasmiqRecords',
  ASSESSMENTS: 'assessments',
  ACADEMIC_SESSIONS: 'academicSessions',
  SCHOOL_SETTINGS: 'schoolSettings',
} as const;

export interface FirebaseEnvConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  databaseId: string;
}

export function getFirebaseEnvConfig(): FirebaseEnvConfig {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
    databaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || '(default)',
  };
}

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseEnvConfig();
  return Boolean(cfg.apiKey && cfg.projectId && cfg.appId);
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseServices(): {
  configured: boolean;
  app: FirebaseApp | null;
  auth: Auth | null;
  db: Firestore | null;
} {
  if (!isFirebaseConfigured()) {
    return { configured: false, app: null, auth: null, db: null };
  }
  const cfg = getFirebaseEnvConfig();
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
  }
  if (!authInstance && appInstance) {
    authInstance = getAuth(appInstance);
  }
  if (!dbInstance && appInstance) {
    dbInstance = getFirestore(appInstance, cfg.databaseId);
  }
  return { configured: true, app: appInstance, auth: authInstance, db: dbInstance };
}
