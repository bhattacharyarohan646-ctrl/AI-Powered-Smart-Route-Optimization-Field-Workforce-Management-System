/**
 * Firestore schema helpers for RouteMind AI.
 * Enforces the enterprise base document structure:
 *   createdAt, updatedAt, createdBy, status, isDeleted, version
 * Uses Firestore server timestamps.
 */
import { serverTimestamp, increment } from 'firebase/firestore';
import { getFirebaseAuth } from './config';
import { DOCUMENT_STATUS, IMMUTABLE_FIELDS } from '../constants/firebase';

/**
 * Get the current authenticated user's UID.
 * @returns {string|null}
 */
export function currentUserId() {
  return getFirebaseAuth()?.currentUser?.uid || null;
}

/**
 * Build a new audited document payload with the enterprise base fields.
 * @param {object} data - business fields
 * @param {object} [options]
 * @param {string} [options.status] - initial status (default 'active')
 * @param {string} [options.createdBy] - actor UID (defaults to current user)
 * @returns {object} audited document
 */
export function createAuditedDocument(data = {}, { status = DOCUMENT_STATUS.ACTIVE, createdBy = currentUserId() } = {}) {
  if (!createdBy) throw new Error('An authenticated user is required to create a document.');
  return {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdBy,
    status,
    isDeleted: false,
    version: 1,
  };
}

/**
 * Build an audited update payload. Immutable fields (createdAt, createdBy)
 * are stripped so they can never be overwritten. Version is incremented.
 * @param {object} data - fields to update
 * @param {object} [options]
 * @param {number} [options.version] - current version (defaults to 1)
 * @returns {object} audited update payload
 */
export function createAuditedUpdate(data = {}, { version } = {}) {
  const payload = { ...data };
  IMMUTABLE_FIELDS.forEach((field) => delete payload[field]);
  delete payload.version;
  return {
    ...payload,
    updatedAt: serverTimestamp(),
    version: increment(1),
  };
}

/**
 * Build a soft-delete payload (retains auditability, prevents destructive deletes).
 * @param {object} [options]
 * @param {number} [options.version]
 * @returns {object} soft-delete payload
 */
export function createSoftDeletePayload({ version = 1 } = {}) {
  return createAuditedUpdate(
    { isDeleted: true, status: DOCUMENT_STATUS.DELETED },
    { version }
  );
}

/**
 * Validate that a document has the required base fields.
 * @param {object} doc
 * @returns {boolean}
 */
export function isValidAuditedDocument(doc) {
  if (!doc || typeof doc !== 'object') return false;
  return (
    doc.createdAt != null &&
    doc.updatedAt != null &&
    typeof doc.createdBy === 'string' &&
    typeof doc.status === 'string' &&
    typeof doc.isDeleted === 'boolean' &&
    Number.isFinite(doc.version)
  );
}

/**
 * Strip internal/audit fields from a document before returning to the UI.
 * @param {object} doc
 * @returns {object} sanitized document
 */
export function sanitizeDocument(doc = {}) {
  const { createdAt, updatedAt, createdBy, version, isDeleted, ...rest } = doc;
  return rest;
}

export default {
  currentUserId,
  createAuditedDocument,
  createAuditedUpdate,
  createSoftDeletePayload,
  isValidAuditedDocument,
  sanitizeDocument,
};