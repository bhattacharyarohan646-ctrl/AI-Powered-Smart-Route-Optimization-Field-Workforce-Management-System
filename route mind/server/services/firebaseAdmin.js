import fs from 'node:fs';
import admin from 'firebase-admin';

let initialized = false;

export function getFirebaseAdmin() {
  if (initialized && admin.apps.length > 0) {
    return admin;
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw || !raw.trim()) {
    return null;
  }

  let credentialObj;
  try {
    if (raw.trim().startsWith('{')) {
      credentialObj = JSON.parse(raw);
    } else if (fs.existsSync(raw.trim())) {
      credentialObj = JSON.parse(fs.readFileSync(raw.trim(), 'utf8'));
    } else {
      return null;
    }
  } catch {
    throw new Error('Invalid FIREBASE_SERVICE_ACCOUNT configuration.');
  }

  if (admin.apps.length === 0) {
    admin.initializeApp({
      credential: admin.credential.cert(credentialObj),
    });
  }
  initialized = true;
  return admin;
}

export function getAdminAuth() {
  const adm = getFirebaseAdmin();
  return adm ? adm.auth() : null;
}

export function getAdminDb() {
  const adm = getFirebaseAdmin();
  return adm ? adm.firestore() : null;
}
