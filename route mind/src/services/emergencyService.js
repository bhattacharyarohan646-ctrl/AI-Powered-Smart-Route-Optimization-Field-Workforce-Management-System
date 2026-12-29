/**
 * Emergency / SOS service. Raises audited emergency documents in Firestore,
 * fans out admin notifications, and keeps live GPS fixes attached to the
 * active emergency so responders see the latest position.
 */
import { serverTimestamp } from 'firebase/firestore';
import { COLLECTIONS } from '../constants/firebase';
import { firestoreService } from '../firebase/firestoreService';
import { where, orderBy, limit } from '../firebase/firestore';

const EMERGENCIES = 'emergencies';

export const EMERGENCY_TYPES = [
  { value: 'accident', label: 'Accident' },
  { value: 'medical', label: 'Medical' },
  { value: 'vehicle', label: 'Vehicle breakdown' },
  { value: 'security', label: 'Security / threat' },
  { value: 'other', label: 'Other' },
];

/** Raise an SOS and notify every admin (recipientRole broadcast). */
export async function raiseEmergency({ uid, name, role, type = 'other', message = '', location = null }) {
  if (!uid) throw new Error('You must be signed in to raise an SOS.');
  const emergency = await firestoreService.create(EMERGENCIES, {
    raisedByUid: uid,
    raisedByName: name || '',
    role: role || '',
    type,
    message,
    lat: location?.lat ?? null,
    lng: location?.lng ?? null,
    accuracy: location?.accuracy ?? null,
    lastFixAt: location ? new Date().toISOString() : null,
    acknowledgedBy: null,
    acknowledgedAt: null,
    resolvedAt: null,
    resolutionNotes: '',
  }, { status: 'active' });

  // Fan-out notification to admins (rules allow role-broadcast creates).
  await firestoreService.create(COLLECTIONS.NOTIFICATIONS, {
    recipientId: null,
    recipientRole: 'admin',
    title: '🚨 Emergency SOS raised',
    message: `${name || 'A team member'} reported a ${type} emergency${location ? ' — live GPS attached' : ''}.`,
    type: 'emergency',
    priority: 'critical',
    emergencyId: emergency.id,
    read: false,
  }).catch(() => {});

  return emergency;
}

/** Attach the latest GPS fix to an active emergency (live share). */
export function pushEmergencyFix(emergencyId, location) {
  return firestoreService.update(EMERGENCIES, emergencyId, {
    lat: location.lat,
    lng: location.lng,
    accuracy: location.accuracy ?? null,
    lastFixAt: new Date().toISOString(),
  });
}

export const acknowledgeEmergency = (emergency, adminUid) =>
  firestoreService.update(EMERGENCIES, emergency.id, {
    status: 'acknowledged',
    acknowledgedBy: adminUid,
    acknowledgedAt: serverTimestamp(),
  });

export const resolveEmergency = (emergency, adminUid, notes = '') =>
  firestoreService.update(EMERGENCIES, emergency.id, {
    status: 'resolved',
    resolvedAt: serverTimestamp(),
    resolutionNotes: notes,
    resolvedBy: adminUid,
  });

export function subscribeEmergencies(onData, onError) {
  return firestoreService.subscribeQuery(
    EMERGENCIES,
    [where('isDeleted', '==', false), orderBy('createdAt', 'desc'), limit(50)],
    onData,
    onError
  );
}

export const subscribeMyEmergencies = (uid, onData, onError) =>
  subscribeEmergencies((all) => onData(all.filter((e) => e.raisedByUid === uid)), onError);

export default {
  EMERGENCY_TYPES, raiseEmergency, pushEmergencyFix, acknowledgeEmergency,
  resolveEmergency, subscribeEmergencies, subscribeMyEmergencies,
};
