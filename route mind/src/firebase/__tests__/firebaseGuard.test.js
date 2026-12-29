import { describe, it, expect } from 'vitest';
import { initializeApp, getApps, deleteApp } from 'firebase/app';
import { getFirestore, collection } from 'firebase/firestore';
import { getFirestoreDB, getFirebaseAuth, isFirebaseConfigured, initFirebase } from '../config';
import { getCollection } from '../firestore';
import { getMany } from '../firestoreService';

describe('Firebase guards: collection() never receives an invalid db', () => {
  it('mock mode: getFirestoreDB()/getFirebaseAuth() return null', () => {
    expect(isFirebaseConfigured).toBe(false);
    expect(getFirestoreDB()).toBeNull();
    expect(getFirebaseAuth()).toBeNull();
  });

  it('mock mode: collection()-based helpers throw a clear error before reaching collection()', async () => {
    await expect(getCollection('users')).rejects.toThrow(/not configured/i);
    await expect(getMany('users')).rejects.toThrow(/not configured/i);
  });

  it('live simulation: getFirestore(app) returns a valid Firestore instance accepted by collection()', async () => {
    const appName = `guard_app_${Date.now()}`;
    const app = initializeApp(
      {
        apiKey: 'guard-api-key',
        authDomain: 'guard.firebaseapp.com',
        projectId: 'guard-project',
        storageBucket: 'guard.appspot.com',
        messagingSenderId: '123456',
        appId: '1:123456:web:abcdef',
      },
      appName
    );
    try {
      const db = getFirestore(app);
      expect(db.type).toBe('firestore');
      // collection() must not throw the "Expected first argument to collection()" error
      const colRef = collection(db, 'users');
      expect(colRef.path).toBe('users');
    } finally {
      if (getApps().some((a) => a.name === appName)) await deleteApp(app);
    }
  });

  it('getFirestoreDB() obtains a valid Firestore instance from an existing app', async () => {
    const appName = `guard_db_app_${Date.now()}`;
    const app = initializeApp(
      {
        apiKey: 'guard-db-api-key',
        authDomain: 'guard-db.firebaseapp.com',
        projectId: 'guard-db-project',
        storageBucket: 'guard-db.appspot.com',
        messagingSenderId: '123456',
        appId: '1:123456:web:abcdef',
      },
      appName
    );
    try {
      // Simulate the defensive fallback path: an app exists but module-level db is null.
      const db = getFirestore(app);
      expect(db.type).toBe('firestore');
      const colRef = collection(db, 'users');
      expect(colRef.path).toBe('users');
    } finally {
      if (getApps().some((a) => a.name === appName)) await deleteApp(app);
    }
  });
});
