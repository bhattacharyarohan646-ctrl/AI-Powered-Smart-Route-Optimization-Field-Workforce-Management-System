import {
  ref,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { getFirebaseStorage, isFirebaseConfigured } from './config';

/**
 * Firebase Storage service layer for file uploads
 */

const requireStorage = () => {
  if (!isFirebaseConfigured) {
    throw new Error('Storage not configured. Running in mock mode.');
  }
  return getFirebaseStorage();
};

const safeSegment = (value) => String(value || '').replace(/[^a-zA-Z0-9_-]/g, '');
const safeFileName = (name) => String(name || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_');

export const storagePaths = Object.freeze({
  profile: (uid, file) => `profiles/${safeSegment(uid)}/${safeFileName(file.name || file)}`,
  customer: (uid, file) => `customers/${safeSegment(uid)}/${safeFileName(file.name || file)}`,
  proof: (driverId, deliveryId, file) => `proofs/${safeSegment(driverId)}/${safeSegment(deliveryId)}/${safeFileName(file.name || file)}`,
  vehicle: (vehicleId, file) => `vehicles/${safeSegment(vehicleId)}/${safeFileName(file.name || file)}`,
  signature: (driverId, deliveryId, file) => `signatures/${safeSegment(driverId)}/${safeSegment(deliveryId)}/${safeFileName(file.name || file)}`,
});

/**
 * Upload a file to a specific path
 * @param {File} file
 * @param {string} path - e.g. 'proofs/userId/image.jpg'
 * @param {Function} onProgress - callback(percent)
 * @returns {Promise<string>} download URL
 */
export async function uploadFile(file, path, onProgress) {
  const storage = requireStorage();
  const fileRef = ref(storage, path);

  if (onProgress) {
    const task = uploadBytesResumable(fileRef, file);
    return new Promise((resolve, reject) => {
      task.on(
        'state_changed',
        (snapshot) => {
          const percent =
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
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

export async function deleteFile(path) {
  const storage = requireStorage();
  await deleteObject(ref(storage, path));
}

export { getDownloadURL, ref };
