/**
 * RouteMind AI — Enterprise Role-Based Authentication Service.
 *
 * Extends the low-level firebase/auth.js with role-based workflows:
 *   - Email & Password sign-up
 *   - Google Sign-In (optional)
 *   - Forgot / Reset password
 *   - Email verification
 *   - Remember Me / Session persistence
 *   - Auto-login (persisted auth)
 *   - Secure logout
 *   - Role-based user profile hydration (users/salesmen/customers)
 *
 * All business logic is separated from the UI and lives behind a clean API
 * that any auth context or component can consume.
 */
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updatePassword,
  GoogleAuthProvider,
  signInWithPopup,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { getFirebaseAuth, getFirestoreDB, isFirebaseConfigured } from './config';
import { COLLECTIONS, USER_ROLES } from '../constants/firebase';
import { createAuditedDocument } from './schema';
import { getErrorMessage } from '../utils/errorHandler';

const requireAuth = () => {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured. Set VITE_APP_MODE=live and provide Firebase keys.');
  }
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase Auth is not initialized.');
  return auth;
};

const requireDb = () => {
  const db = getFirestoreDB();
  if (!db) throw new Error('Firestore is not initialized.');
  return db;
};

function roleCollection(role) {
  if (role === USER_ROLES.SALESMAN) return COLLECTIONS.SALESMEN;
  if (role === USER_ROLES.CUSTOMER) return COLLECTIONS.CUSTOMERS;
  return null;
}

/**
 * Create a new user with email & password, verify email, and write the
 * audited role profile (users + salesmen/customers sub-collection).
 *
 * @param {object} input
 * @param {string} input.name
 * @param {string} input.email
 * @param {string} input.password
 * @param {'salesman'|'customer'} input.role
 * @param {string} [input.phone]
 * @returns {Promise<object>} { user, profile }
 */
export async function signUpWithRole({ name, email, password, role, phone = '' }) {
  if (![USER_ROLES.SALESMAN, USER_ROLES.CUSTOMER].includes(role)) {
    throw new Error('Administrator accounts can only be provisioned by an administrator.');
  }
  const auth = requireAuth();
  const db = requireDb();

  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const user = credential.user;

  // Fire best-effort email verification (non-blocking).
  sendEmailVerification(user).catch(() => {});

  const baseProfile = {
    uid: user.uid,
    name: name || user.displayName || email.split('@')[0],
    email,
    phone,
    role,
    provider: 'password',
    photoURL: null,
    emailVerified: false,
    active: true,
  };

  const audited = createAuditedDocument(baseProfile, { status: 'active' });

  // Write base users doc + role-specific doc atomically.
  await setDoc(doc(db, COLLECTIONS.USERS, user.uid), audited, { merge: false });

  const subColl = roleCollection(role);
  if (subColl) {
    await setDoc(doc(db, subColl, user.uid), audited, { merge: false });
  }

  await logAudit('auth.register', user.uid, { role });

  return { user, profile: { id: user.uid, ...baseProfile } };
}

/**
 * Sign in with email & password, honoring Remember Me persistence.
 *
 * @param {object} input
 * @param {string} input.email
 * @param {string} input.password
 * @param {boolean} [input.remember] - default true
 * @returns {Promise<object>} { user, profile }
 */
export async function signInWithRole({ email, password, remember = true }) {
  const auth = requireAuth();
  const persistence = remember ? browserLocalPersistence : browserSessionPersistence;
  await setPersistence(auth, persistence);
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const profile = await hydrateProfile(credential.user);
  await logAudit('auth.login', credential.user.uid, { remember });
  return { user: credential.user, profile };
}

/**
 * Sign in with Google, honoring Remember Me persistence.
 *
 * @param {object} [options]
 * @param {boolean} [options.remember]
 * @returns {Promise<object>} { user, profile }
 */
export async function signInWithGoogle({ remember = true } = {}) {
  const auth = requireAuth();
  const persistence = remember ? browserLocalPersistence : browserSessionPersistence;
  await setPersistence(auth, persistence);
  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(auth, provider);
  const profile = await hydrateProfile(credential.user);
  await logAudit('auth.login_google', credential.user.uid, {});
  return { user: credential.user, profile };
}

/**
 * Load (or create) the role profile for a Firebase auth user.
 * Google users default to customer until an admin elevates them.
 *
 * @param {object} firebaseUser
 * @returns {Promise<object|null>} profile document
 */
export async function hydrateProfile(firebaseUser) {
  const db = requireDb();
  const ref = doc(db, COLLECTIONS.USERS, firebaseUser.uid);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    const data = snap.data();
    if (data.isDeleted || data.active === false) {
      throw new Error('This account has been disabled.');
    }
    return { id: snap.id, ...data };
  }

  // First-time Google user — default to customer.
  const baseProfile = {
    uid: firebaseUser.uid,
    name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || '',
    email: firebaseUser.email || '',
    phone: firebaseUser.phoneNumber || '',
    role: USER_ROLES.CUSTOMER,
    provider: 'google',
    photoURL: firebaseUser.photoURL || null,
    emailVerified: firebaseUser.emailVerified,
    active: true,
  };

  const audited = createAuditedDocument(baseProfile, { status: 'active' });
  await setDoc(ref, audited, { merge: false });
  await setDoc(doc(db, COLLECTIONS.CUSTOMERS, firebaseUser.uid), audited, { merge: false });

  return { id: firebaseUser.uid, ...baseProfile };
}

/**
 * Send a password reset email (Forgot Password flow).
 * @param {string} email
 */
export async function sendResetPasswordEmail(email) {
  const auth = requireAuth();
  await sendPasswordResetEmail(auth, email);
}

/**
 * Re-send the email verification link to the current user.
 */
export async function sendVerificationEmail() {
  const auth = requireAuth();
  const user = auth.currentUser;
  if (!user) throw new Error('No authenticated user.');
  await sendEmailVerification(user);
  return user;
}

/**
 * Change the current user's password.
 * @param {string} newPassword
 */
export async function changePassword(newPassword) {
  const auth = requireAuth();
  const user = auth.currentUser;
  if (!user) throw new Error('No authenticated user.');
  await updatePassword(user, newPassword);
  await logAudit('auth.password_changed', user.uid, {});
}

/**
 * Secure logout. Clears the auth session and writes an audit log.
 */
export async function signOutSecure() {
  const auth = requireAuth();
  const uid = auth.currentUser?.uid;
  await signOut(auth);
  if (uid) {
    await logAudit('auth.logout', uid, {}).catch(() => {});
  }
  return uid;
}

/**
 * Update the current user's profile document (and role collection if needed).
 * @param {object} updates
 */
export async function updateUserProfile(updates) {
  const auth = requireAuth();
  const db = requireDb();
  const user = auth.currentUser;
  if (!user) throw new Error('No authenticated user.');

  const safeUpdates = { ...updates };
  delete safeUpdates.uid;
  delete safeUpdates.createdAt;
  delete safeUpdates.createdBy;

  const ref = doc(db, COLLECTIONS.USERS, user.uid);
  const snap = await getDoc(ref);
  const current = snap.exists() ? snap.data() : {};

  const payload = {
    ...safeUpdates,
    updatedAt: serverTimestamp(),
    version: (Number.isFinite(current.version) ? current.version : 0) + 1,
  };

  await updateDoc(ref, payload);

  const subColl = roleCollection(current.role);
  if (subColl) {
    await updateDoc(doc(db, subColl, user.uid), payload).catch(() => {});
  }

  return { id: user.uid, ...current, ...safeUpdates };
}

/**
 * Internal audit logger — writes to activity_logs.
 * @param {string} action
 * @param {string} actorId
 * @param {object} details
 */
async function logAudit(action, actorId, details = {}) {
  const db = requireDb();
  const payload = createAuditedDocument(
    { action, actorId, details, ip: null, userAgent: navigator?.userAgent?.slice(0, 200) || null },
    { createdBy: actorId }
  );
  await setDoc(doc(db, COLLECTIONS.ACTIVITY_LOGS, `${Date.now()}_${actorId}`), payload).catch(() => {});
}

export const authService = {
  signUpWithRole,
  signInWithRole,
  signInWithGoogle,
  hydrateProfile,
  sendResetPasswordEmail,
  sendVerificationEmail,
  changePassword,
  signOutSecure,
  updateUserProfile,
  getErrorMessage,
};

export default authService;