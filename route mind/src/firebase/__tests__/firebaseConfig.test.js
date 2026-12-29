import { describe, it, expect } from 'vitest';
import { initializeApp, getApps, deleteApp } from 'firebase/app';
import { getFirestore, collection } from 'firebase/firestore';
import { getFirestoreDB, getFirebaseAuth, isFirebaseConfigured } from '../config';
import { getCollection } from '../firestore';
import { getMany } from '../firestoreService';

describe('Firebase Configuration & Firestore Safety', () => {
  it('throws a clear mock-mode error before calling collection() when Firebase is not active', async () => {
    if (!isFirebaseConfigured) {
      expect(getFirestoreDB()).toBeNull();
      expect(getFirebaseAuth()).toBeNull();
      await expect(getCollection('users')).rejects.toThrow(/not configured/i);
      await expect(getMany('users')).rejects.toThrow(/not configured/i);
    }
  });

  it('produces a valid Firestore instance accepted by modular collection() when initialized', async () => {
    const appName = `test_app_${Date.now()}`;
    const app = initializeApp(
      {
        apiKey: 'test-api-key',
        authDomain: 'test.firebaseapp.com',
        projectId: 'test-project',
        storageBucket: 'test.appspot.com',
        messagingSenderId: '123456',
        appId: '1:123456:web:abcdef',
      },
      appName
    );
    try {
      const db = getFirestore(app);
      expect(db.type).toBe('firestore');
      const colRef = collection(db, 'users');
      expect(colRef.path).toBe('users');
    } finally {
      if (getApps().some((a) => a.name === appName)) {
        await deleteApp(app);
      }
    }
  });
});
