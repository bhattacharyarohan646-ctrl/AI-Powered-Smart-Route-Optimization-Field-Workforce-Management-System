/**
 * RouteMind AI — Enterprise Firebase Storage Service Layer.
 *
 * Provides a clean, reusable API for uploading, downloading, and deleting
 * files in Firebase Storage with organized folder paths:
 *   profiles/  customers/  proofs/  documents/  vehicles/  signatures/
 *
 * Includes progress callbacks, safe path sanitization, and error handling.
 */
import {
  ref,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  listAll,
} from 'firebase/storage';
import { getFirebaseStorage, isFirebaseConfigured } from './config';
import { STORAGE_PATHS } from '../constants/firebase';

const requireStorage = () => {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase Storage is not configured. Set VITE_APP_MODE=live and provide Firebase keys.');
  }
  const storage = getFirebaseStorage();
  if (!storage) throw new Error('Firebase Storage is not initialized.');
  return storage;
};

const safeSegment = (value) => String(value || '').replace(/[^a-zA-Z0-9_-]/g, '');
const safeFileName = (name) => String(name || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_');

/**
 * Pre-built storage path builders.
 */
export const storagePaths = Object.freeze({
  profile: (uid, file) => `${STORAGE_PATHS.PROFILE_IMAGES}/${safeSegment(uid)}/${safeFileName(file.name || file)}`,
  customer: (uid, file) => `${STORAGE_PATHS.CUSTOMER_IMAGES}/${safeSegment(uid)}/${safeFileName(file.name || file)}`,
  proof: (driverId, deliveryId, file) =>
    `${STORAGE_PATHS.PROOF_OF_DELIVERY}/${safeSegment(driverId)}/${safeSegment(deliveryId)}/${safeFileName(file.name || file)}`,
  vehicle: (vehicleId, file) => `${STORAGE_PATHS.VEHICLE_IMAGES}/${safeSegment(vehicleId)}/${safeFileName(file.name || file)}`,
  document: (uid, file) => `${STORAGE_PATHS.DOCUMENTS}/${safeSegment(uid)}/${safeFileName(file.name || file)}`,
  signature: (driverId, deliveryId, file) =>
    `${STORAGE_PATHS.SIGNATURE_IMAGES}/${safeSegment(driverId)}/${safeSegment(deliveryId)}/${safeFileName(file.name || file)}`,
});

/**
 * Upload a file to a specific storage path.
 *
 * @param {File|Blob} file
 * @param {string} path - e.g. 'profiles/uid/photo.jpg'
 * @param {Function} [onProgress] - callback(percent 0-100)
 * @returns {Promise<string>} download URL
 */
export async function uploadFile(file, path, onProgress) {
  const storage = requireStorage();
  const fileRef = ref(storage, path);

  if (typeof onProgress === 'function') {
    const task = uploadBytesResumable(fileRef, file);
    return new Promise((resolve, reject) => {
      task.on(
        'state_changed',
        (snapshot) => {
          const percent = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          onProgress(percent);
        },
        (error) => reject(error),
        async () => {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        }
      );
    });
  }

  await uploadBytes(fileRef, file);
  return getDownloadURL(fileRef);
}

/**
 * Upload a file using a pre-built path builder.
 *
 * @param {File} file
 * @param {string} kind - one of 'profile'|'customer'|'proof'|'vehicle'|'document'|'signature'
 * @param {object} ids - { uid, driverId, deliveryId, vehicleId }
 * @param {Function} [onProgress]
 * @returns {Promise<string>} download URL
 */
export async function uploadByKind(file, kind, ids = {}, onProgress) {
  const builder = storagePaths[kind];
  if (!builder) throw new Error(`Unknown storage kind: ${kind}`);
  const path = builder(ids.uid || ids.driverId || ids.vehicleId, file);
  return uploadFile(file, path, onProgress);
}

/**
 * Get the download URL for an existing file path.
 * @param {string} path
 * @returns {Promise<string>}
 */
export async function getFileUrl(path) {
  const storage = requireStorage();
  return getDownloadURL(ref(storage, path));
}

/**
 * Delete a file at a given path.
 * @param {string} path
 */
export async function deleteFile(path) {
  const storage = requireStorage();
  await deleteObject(ref(storage, path));
}

/**
 * List all files under a folder prefix.
 * @param {string} prefix - e.g. 'proofs/driverId'
 * @returns {Promise<Array<{name: string, fullPath: string, url: string}>>}
 */
export async function listFiles(prefix) {
  const storage = requireStorage();
  const folderRef = ref(storage, prefix);
  const result = await listAll(folderRef);
  const items = await Promise.all(
    result.items.map(async (item) => ({
      name: item.name,
      fullPath: item.fullPath,
      url: await getDownloadURL(item),
    }))
  );
  return items;
}

export const storageService = {
  storagePaths,
  uploadFile,
  uploadByKind,
  getFileUrl,
  deleteFile,
  listFiles,
};

export default storageService;