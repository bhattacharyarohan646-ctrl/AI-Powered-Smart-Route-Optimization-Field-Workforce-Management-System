import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  updatePassword,
  sendEmailVerification,
  GoogleAuthProvider,
  signInWithPopup,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import { getFirebaseAuth, isFirebaseConfigured, assertFirebaseReady } from './config';
import { getErrorMessage } from '../utils/errorHandler';

/**
 * Firebase Authentication service layer.
 * All functions gracefully fall back in mock mode (handled by auth context).
 */

export async function signUp({ email, password, name }) {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase not configured. Running in mock mode.');
  }
  const auth = assertFirebaseReady().auth || getFirebaseAuth();
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  if (name) {
    await updateProfile(userCredential.user, { displayName: name });
  }
  await sendEmailVerification(userCredential.user);
  return userCredential.user;
}

export async function login({ email, password }) {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase not configured. Running in mock mode.');
  }
  const auth = assertFirebaseReady().auth || getFirebaseAuth();
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
}

export async function loginWithGoogle(remember = true) {
  if (!isFirebaseConfigured) throw new Error('Firebase not configured. Running in mock mode.');
  const auth = assertFirebaseReady().auth || getFirebaseAuth();
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
  const credential = await signInWithPopup(auth, new GoogleAuthProvider());
  return credential.user;
}

export async function setSessionPersistence(remember = true) {
  if (!isFirebaseConfigured) return;
  const auth = assertFirebaseReady().auth || getFirebaseAuth();
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
}

export async function logout() {
  if (!isFirebaseConfigured) return;
  const auth = assertFirebaseReady().auth || getFirebaseAuth();
  await signOut(auth);
}

export async function resetPassword(email) {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase not configured. Running in mock mode.');
  }
  const auth = assertFirebaseReady().auth || getFirebaseAuth();
  await sendPasswordResetEmail(auth, email);
}

export async function changeUserPassword(newPassword) {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase not configured. Running in mock mode.');
  }
  const auth = assertFirebaseReady().auth || getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) throw new Error('No authenticated user');
  await updatePassword(user, newPassword);
}

export async function updateUserProfile(updates) {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase not configured. Running in mock mode.');
  }
  const auth = assertFirebaseReady().auth || getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) throw new Error('No authenticated user');
  await updateProfile(user, updates);
  return user;
}

export function onAuthStateChange(callback) {
  if (!isFirebaseConfigured) {
    // In mock mode, callback with null
    callback(null);
    return () => {};
  }
  const auth = assertFirebaseReady().auth || getFirebaseAuth();
  return onAuthStateChanged(auth, (user) => callback(user));
}

export { getErrorMessage };
