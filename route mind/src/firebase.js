import { getFirebaseAuth, getFirestoreDB, isFirebaseConfigured, initFirebase } from './firebase/config';

if (isFirebaseConfigured) {
  initFirebase();
}

export const auth = getFirebaseAuth();
export const db = getFirestoreDB();

export default { auth, db };
