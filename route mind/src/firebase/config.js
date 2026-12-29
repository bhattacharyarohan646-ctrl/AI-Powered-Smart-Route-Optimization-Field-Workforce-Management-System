import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, enableMultiTabIndexedDbPersistence } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getMessaging, isSupported } from 'firebase/messaging';
import { isMockMode } from '../constants/app';

/**
 * Firebase configuration.
 * Reads from environment variables. In mock mode, the app uses
 * a local mock data layer so no real Firebase credentials are required.
 */

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const requiredFirebaseConfig = [
  firebaseConfig.apiKey,
  firebaseConfig.authDomain,
  firebaseConfig.projectId,
  firebaseConfig.storageBucket,
  firebaseConfig.messagingSenderId,
  firebaseConfig.appId,
];
const hasFirebaseConfig = requiredFirebaseConfig.every(
  (value) => typeof value === 'string' && value.trim() && value.trim() !== '...'
);

export const isFirebaseConfigured = !isMockMode && hasFirebaseConfig;

let app = null;
let auth = null;
let db = null;
let storage = null;
let messaging = null;

/**
 * Initialize Firebase safely. Returns null in mock mode.
 */
export function initFirebase() {
  if (!isFirebaseConfigured) return null;
  if (app && db && auth) return app;

  try {
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
    enableMultiTabIndexedDbPersistence(db).catch((error) => {
      if (error.code !== 'failed-precondition' && error.code !== 'unimplemented') {
        console.warn('Firestore offline persistence could not be enabled.', error);
      }
    });
    return app;
  } catch (error) {
    console.warn('Firebase initialization failed', error);
    return null;
  }
}

// Auto-initialize if configured
if (isFirebaseConfigured) {
  initFirebase();
}

export const getFirebaseAuth = () => {
  if (!auth && isFirebaseConfigured) initFirebase();
  return auth;
};


export const getFirestoreDB = () => {
  if (!isFirebaseConfigured) return null;

  if (!db) {
    initFirebase();
  }

  // Defensive fallback: if a Firebase app exists but the Firestore instance
  // was not captured (e.g. initialization ran elsewhere), obtain it directly.
  // This guarantees callers always receive a valid Firestore instance (never
  // null/undefined) whenever Firebase is configured, so collection()/doc()
  // are never handed an invalid object.
  if (!db && getApps().length > 0) {
    db = getFirestore(getApp());
  }

  return db;
};


export const getFirebaseStorage = () => {
  if (!storage && isFirebaseConfigured) initFirebase();
  return storage;
};

/**
 * Initialize messaging (only if supported)
 */
export async function initMessaging() {
  if (!isFirebaseConfigured) return null;
  if (!app) initFirebase();
  try {
    const supported = await isSupported();
    if (supported && !messaging && app) {
      messaging = getMessaging(app);
    }
    return messaging;
  } catch {
    return null;
  }
}

export const getMessagingInstance = () => messaging;

export function assertFirebaseReady() {
  if (!isFirebaseConfigured) throw new Error('Firebase is not configured for this environment.');
  if (!app || !db || !auth) initFirebase();
  return { app, auth, db, storage };
}

export default firebaseConfig;
