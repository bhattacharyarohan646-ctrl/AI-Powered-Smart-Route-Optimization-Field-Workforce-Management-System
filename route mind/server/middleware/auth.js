import { getAdminAuth, getAdminDb } from '../services/firebaseAdmin.js';
import { MOCK_USERS } from '../data/mockStore.js';
import { logError } from '../utils/logger.js';

/**
 * Verify Firebase ID token in live mode (authoritative role + companyId from Firestore)
 * or demo-only mock_<uid> token in mock mode.
 * Never trusts role or companyId supplied in request body or custom headers.
 */
export async function authenticateRequest(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header.' });
  }

  const token = authHeader.slice(7).trim();
  const appMode = (process.env.APP_MODE || 'mock').toLowerCase();

  // Demo-only mock mode authentication
  if (appMode === 'mock') {
    if (!token.startsWith('mock_')) {
      return res.status(401).json({ error: 'Invalid mock authentication token.' });
    }
    const uid = token.slice(5);
    const mockUser = MOCK_USERS[uid];
    if (!mockUser) {
      return res.status(401).json({ error: 'Unknown mock user.' });
    }
    req.user = {
      uid: mockUser.uid,
      email: mockUser.email,
      name: mockUser.name,
      role: mockUser.role,
      companyId: mockUser.companyId,
      isDemo: true,
    };
    return next();
  }

  // Live mode: verify Firebase ID token and load role + companyId from Firestore
  try {
    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();
    if (!adminAuth || !adminDb) {
      return res.status(503).json({ error: 'Firebase Admin SDK is not configured on the server.' });
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    if (!userSnap.exists) {
      return res.status(403).json({ error: 'User profile not found in Firestore.' });
    }

    const userData = userSnap.data();
    req.user = {
      uid: decoded.uid,
      email: decoded.email || userData.email || '',
      name: userData.name || decoded.name || '',
      role: userData.role || 'customer',
      companyId: userData.companyId || 'default',
      isDemo: false,
    };
    return next();
  } catch (err) {
    logError('auth_verification_failed', err);
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}
