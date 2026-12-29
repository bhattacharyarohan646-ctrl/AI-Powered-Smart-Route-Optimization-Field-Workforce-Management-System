import { auth } from '../../firebase';
import { isMockMode } from '../../constants/app';

export function getChatApiBaseUrl() {
  const configured = import.meta.env?.VITE_CHAT_API_URL;
  return String(configured || 'http://localhost:5000').replace(/\/+$/, '');
}

async function getAuthHeader(user) {
  if (isMockMode) {
    const uid = user?.uid || 'usr_customer_001';
    return `Bearer mock_${uid}`;
  }
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('You must be signed in to use the AI Assistant.');
  }
  const idToken = await currentUser.getIdToken();
  return `Bearer ${idToken}`;
}

async function postJson(path, body, user, timeoutMs = 25000) {
  const baseUrl = getChatApiBaseUrl();
  const authHeader = await getAuthHeader(user);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `Assistant server error (HTTP ${res.status}).`);
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('AI Assistant request timed out. Please try again.');
    }
    if (err.message === 'Failed to fetch') {
      throw new Error('AI Assistant backend is unavailable. Start the /server service and try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function sendChatMessage({ message, history = [], user }) {
  return postJson('/api/chat', { message, history }, user);
}

export function confirmProposal({ confirmationToken, user }) {
  return postJson('/api/chat/confirm', { confirmationToken }, user, 15000);
}

export function cancelProposal({ confirmationToken, user }) {
  return postJson('/api/chat/cancel', { confirmationToken }, user, 10000);
}
