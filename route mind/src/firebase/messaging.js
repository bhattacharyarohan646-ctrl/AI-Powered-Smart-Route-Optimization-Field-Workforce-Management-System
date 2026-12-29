import { getToken, onMessage } from 'firebase/messaging';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { getFirebaseAuth, getFirestoreDB, getMessagingInstance, initMessaging } from './config';

/**
 * Firebase Cloud Messaging service layer
 */

export async function requestNotificationPermission() {
  try {
    const messaging = await initMessaging();
    if (!messaging) return null;

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return null;

    const currentToken = await getToken(messaging);
    await saveMessagingToken(currentToken);
    return currentToken;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('FCM token request failed:', error);
    return null;
  }
}

async function saveMessagingToken(token) {
  const db = getFirestoreDB();
  const user = getFirebaseAuth()?.currentUser;
  if (!db || !user || !token) return;
  const reference = doc(db, 'users', user.uid);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists()) return;
    transaction.update(reference, {
      fcmTokens: [...new Set([...(snapshot.data().fcmTokens || []), token])].slice(-5),
      updatedAt: serverTimestamp(),
      version: (snapshot.data().version || 0) + 1,
    });
  });
}

export function onForegroundMessage(callback) {
  const messaging = getMessagingInstance();
  if (!messaging) return () => {};
  return onMessage(messaging, (payload) => callback(payload));
}
