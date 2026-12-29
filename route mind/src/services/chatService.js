/**
 * Real-time Team Chat service over Cloud Firestore with robust offline / mock fallback support.
 * Supports 1:1 direct threads, group conversations, company isolation, message pagination,
 * typing indicators, read receipts, and real userPresence tracking.
 */
import { serverTimestamp } from 'firebase/firestore';
import { firestoreService } from '../firebase/firestoreService';
import { storageService } from '../firebase/storageService';
import { where, limit } from '../firebase/firestore';
import { isFirebaseConfigured } from '../firebase/config';

const CONVERSATIONS = 'conversations';
const MESSAGES = 'messages';
const PRESENCE = 'userPresence';
const TYPING_TTL_MS = 5000;
const TYPING_THROTTLE_MS = 2500;

export const conversationIdFor = (a, b) => [a, b].filter(Boolean).sort().join('__');

const LOCAL_STORAGE_CHAT_KEY = 'routemind_chat_store';
const getLocalChatStore = () => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_CHAT_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      conversations: parsed.conversations || {},
      messages: parsed.messages || {},
      presence: parsed.presence || {},
    };
  } catch {
    return { conversations: {}, messages: {}, presence: {} };
  }
};
const saveLocalChatStore = (store) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_CHAT_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
};

export function clearLocalChatStore() {
  try {
    localStorage.removeItem(LOCAL_STORAGE_CHAT_KEY);
  } catch {
    // ignore
  }
}

const localListeners = new Set();
const notifyLocalListeners = () => {
  localListeners.forEach((fn) => {
    try { fn(); } catch { /* ignore */ }
  });
};

const lastTypingWrite = new Map();

function getTimeMs(val) {
  if (!val) return 0;
  if (typeof val.toMillis === 'function') return val.toMillis();
  if (typeof val.toDate === 'function') return val.toDate().getTime();
  if (val.seconds) return val.seconds * 1000;
  const d = new Date(val).getTime();
  return Number.isNaN(d) ? 0 : d;
}

function sameCompany(conv, companyId) {
  if (!companyId || !conv?.companyId) return true;
  return conv.companyId === companyId;
}

/** Get-or-create a 1:1 conversation between two authenticated users in the same company. */
export async function ensureConversation(me, other) {
  if (!me?.uid || !other?.uid) throw new Error('Both participants are required.');
  const meCompany = me.companyId || 'comp_routemind';
  if (other.companyId && other.companyId !== meCompany) {
    throw new Error('Cannot start conversation across different companies.');
  }
  const id = conversationIdFor(me.uid, other.uid);

  if (isFirebaseConfigured) {
    try {
      const existing = await firestoreService.getById(CONVERSATIONS, id).catch(() => null);
      if (existing) {
        if (!sameCompany(existing, meCompany)) {
          throw new Error('Unauthorized cross-company conversation access.');
        }
        return { id, me, other, ...existing };
      }
      await firestoreService.setById(CONVERSATIONS, id, {
        type: 'direct',
        companyId: meCompany,
        createdBy: me.uid,
        participants: [me.uid, other.uid],
        profiles: {
          [me.uid]: { name: me.name || '', role: me.role || '' },
          [other.uid]: { name: other.name || '', role: other.role || '' },
        },
        lastMessage: '',
        lastMessageAt: serverTimestamp(),
        unread: { [me.uid]: 0, [other.uid]: 0 },
        typing: {},
      });
      return { id, type: 'direct', companyId: meCompany, me, other };
    } catch (err) {
      if (/cross-company|Unauthorized/i.test(err.message)) throw err;
      console.warn('Firestore ensureConversation fallback:', err);
    }
  }

  const store = getLocalChatStore();
  if (!store.conversations[id]) {
    store.conversations[id] = {
      id,
      type: 'direct',
      companyId: meCompany,
      createdBy: me.uid,
      participants: [me.uid, other.uid],
      profiles: {
        [me.uid]: { name: me.name || '', role: me.role || '' },
        [other.uid]: { name: other.name || '', role: other.role || '' },
      },
      lastMessage: '',
      lastMessageAt: new Date().toISOString(),
      unread: { [me.uid]: 0, [other.uid]: 0 },
      typing: {},
    };
    saveLocalChatStore(store);
    notifyLocalListeners();
  }
  return { id, me, other, ...store.conversations[id] };
}

/** Create a group conversation with authorized same-company team members. */
export async function createGroupConversation({ creator, groupName, members = [] }) {
  if (!creator?.uid) throw new Error('Creator is required.');
  const cleanName = String(groupName || '').trim();
  if (!cleanName) throw new Error('Group name is required.');
  if (creator.role === 'customer') {
    throw new Error('Customers cannot create internal team group conversations.');
  }

  const companyId = creator.companyId || 'comp_routemind';
  const validMembers = members.filter((m) => {
    if (!m?.uid && !m?.id) return false;
    if (m.companyId && m.companyId !== companyId) {
      throw new Error(`Cannot add external user ${m.name || m.uid} from another company.`);
    }
    return true;
  });

  const participantSet = new Set([creator.uid, ...validMembers.map((m) => m.uid || m.id)]);
  const participants = Array.from(participantSet);
  if (participants.length < 2) {
    throw new Error('Select at least one other member for a group chat.');
  }

  const profiles = {
    [creator.uid]: { name: creator.name || 'Creator', role: creator.role || '' },
  };
  const unread = { [creator.uid]: 0 };
  validMembers.forEach((m) => {
    const mUid = m.uid || m.id;
    profiles[mUid] = { name: m.name || mUid, role: m.role || 'member' };
    unread[mUid] = 0;
  });

  const id = `grp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  if (isFirebaseConfigured) {
    try {
      await firestoreService.setById(CONVERSATIONS, id, {
        type: 'group',
        groupName: cleanName,
        companyId,
        createdBy: creator.uid,
        groupAdmins: [creator.uid],
        participants,
        profiles,
        lastMessage: '',
        lastMessageAt: serverTimestamp(),
        unread,
        typing: {},
      });
      return { id, type: 'group', groupName: cleanName, companyId, groupAdmins: [creator.uid], participants, profiles };
    } catch (err) {
      console.warn('Firestore createGroupConversation fallback:', err);
    }
  }

  const store = getLocalChatStore();
  store.conversations[id] = {
    id,
    type: 'group',
    groupName: cleanName,
    companyId,
    createdBy: creator.uid,
    groupAdmins: [creator.uid],
    participants,
    profiles,
    lastMessage: '',
    lastMessageAt: new Date().toISOString(),
    unread,
    typing: {},
  };
  saveLocalChatStore(store);
  notifyLocalListeners();
  return store.conversations[id];
}

/** Add a participant to a group conversation (only groupAdmins or company admin). */
export async function addGroupParticipant({ conversationId, actor, newMember }) {
  if (!conversationId || !actor?.uid || !(newMember?.uid || newMember?.id)) {
    throw new Error('conversationId, actor, and newMember are required.');
  }
  const memberUid = newMember.uid || newMember.id;
  const actorCompany = actor.companyId || 'comp_routemind';
  if (newMember.companyId && newMember.companyId !== actorCompany) {
    throw new Error('Cannot add participant from another company.');
  }

  const applyUpdate = (conv) => {
    if (!conv || conv.type !== 'group') throw new Error('Group conversation not found.');
    if (!sameCompany(conv, actorCompany)) throw new Error('Unauthorized cross-company access.');
    const isGroupAdmin = conv.groupAdmins?.includes(actor.uid) || actor.role === 'admin';
    if (!isGroupAdmin) throw new Error('Only group administrators can add participants.');

    const participants = Array.from(new Set([...(conv.participants || []), memberUid]));
    const profiles = {
      ...(conv.profiles || {}),
      [memberUid]: { name: newMember.name || memberUid, role: newMember.role || 'member' },
    };
    const unread = { ...(conv.unread || {}), [memberUid]: conv.unread?.[memberUid] || 0 };
    return { ...conv, participants, profiles, unread };
  };

  if (isFirebaseConfigured) {
    try {
      const existing = await firestoreService.getById(CONVERSATIONS, conversationId);
      const updated = applyUpdate(existing);
      await firestoreService.update(CONVERSATIONS, conversationId, {
        participants: updated.participants,
        profiles: updated.profiles,
        unread: updated.unread,
      });
      return updated;
    } catch (err) {
      if (/Only group administrators|another company|not found|cross-company/i.test(err.message)) throw err;
      console.warn('Firestore addGroupParticipant fallback:', err);
    }
  }

  const store = getLocalChatStore();
  const updated = applyUpdate(store.conversations[conversationId]);
  store.conversations[conversationId] = updated;
  saveLocalChatStore(store);
  notifyLocalListeners();
  return updated;
}

export async function listConversations(uid, companyId = null) {
  if (isFirebaseConfigured) {
    try {
      const list = await firestoreService.getMany(CONVERSATIONS, [
        where('participants', 'array-contains', uid),
        limit(50),
      ]);
      return [...list]
        .filter((c) => sameCompany(c, companyId))
        .sort((a, b) => getTimeMs(b.lastMessageAt) - getTimeMs(a.lastMessageAt));
    } catch (err) {
      console.warn('Firestore listConversations fallback:', err);
    }
  }

  const store = getLocalChatStore();
  return Object.values(store.conversations)
    .filter((c) => c.participants?.includes(uid) && sameCompany(c, companyId))
    .sort((a, b) => getTimeMs(b.lastMessageAt) - getTimeMs(a.lastMessageAt));
}

export function subscribeConversations(uid, onData, onError, companyId = null) {
  if (!uid) {
    onData([]);
    return () => {};
  }

  if (isFirebaseConfigured) {
    try {
      return firestoreService.subscribeQuery(
        CONVERSATIONS,
        [where('participants', 'array-contains', uid), limit(50)],
        (list) => {
          const sorted = [...(list || [])]
            .filter((c) => sameCompany(c, companyId))
            .sort((a, b) => getTimeMs(b.lastMessageAt) - getTimeMs(a.lastMessageAt));
          onData(sorted);
        },
        (err) => {
          console.warn('subscribeConversations query error, using fallback:', err);
          onError?.(err);
          const store = getLocalChatStore();
          const localList = Object.values(store.conversations)
            .filter((c) => c.participants?.includes(uid) && sameCompany(c, companyId))
            .sort((a, b) => getTimeMs(b.lastMessageAt) - getTimeMs(a.lastMessageAt));
          onData(localList);
        }
      );
    } catch (e) {
      console.warn('subscribeConversations init error:', e);
    }
  }

  const emit = () => {
    const store = getLocalChatStore();
    const list = Object.values(store.conversations)
      .filter((c) => c.participants?.includes(uid) && sameCompany(c, companyId))
      .sort((a, b) => getTimeMs(b.lastMessageAt) - getTimeMs(a.lastMessageAt));
    onData(list);
  };
  emit();
  localListeners.add(emit);
  return () => localListeners.delete(emit);
}

export function subscribeMessages(conversationId, onData, onError, options = {}) {
  const { uid = null, companyId = null, limitCount = 50 } = options;

  if (!conversationId) {
    onData([]);
    return () => {};
  }

  if (isFirebaseConfigured) {
    try {
      return firestoreService.subscribeQuery(
        `${CONVERSATIONS}/${conversationId}/${MESSAGES}`,
        [limit(Math.min(Math.max(limitCount, 10), 200))],
        (items) => {
          const sorted = [...(items || [])].sort((a, b) => getTimeMs(a.createdAt) - getTimeMs(b.createdAt));
          onData(sorted);
        },
        (err) => {
          console.warn('subscribeMessages error, falling back:', err);
          onError?.(err);
          const store = getLocalChatStore();
          const conv = store.conversations[conversationId];
          if (uid && conv && (!conv.participants?.includes(uid) || !sameCompany(conv, companyId))) {
            onData([]);
            return;
          }
          onData((store.messages[conversationId] || []).slice(-limitCount));
        }
      );
    } catch (e) {
      console.warn('subscribeMessages init error:', e);
    }
  }

  const emit = () => {
    const store = getLocalChatStore();
    const conv = store.conversations[conversationId];
    if (uid && conv && (!conv.participants?.includes(uid) || !sameCompany(conv, companyId))) {
      onError?.(new Error('Unauthorized conversation access.'));
      onData([]);
      return;
    }
    const all = store.messages[conversationId] || [];
    onData(all.slice(-limitCount));
  };
  emit();
  localListeners.add(emit);
  return () => localListeners.delete(emit);
}

export async function sendMessage(conversation, sender, text, imageUrl = null) {
  const body = String(text || '').trim();
  if (!body && !imageUrl) return null;
  if (!sender?.uid) throw new Error('Authenticated sender is required.');

  if (conversation?.participants && !conversation.participants.includes(sender.uid)) {
    throw new Error('You are not a participant in this conversation.');
  }
  if (sender.companyId && conversation?.companyId && conversation.companyId !== sender.companyId) {
    throw new Error('Cannot send message across companies.');
  }

  if (isFirebaseConfigured && conversation?.id) {
    try {
      const message = await firestoreService.create(`${CONVERSATIONS}/${conversation.id}/${MESSAGES}`, {
        text: body,
        imageUrl,
        messageType: imageUrl ? 'image' : 'text',
        senderId: sender.uid,
        senderName: sender.name || '',
        senderRole: sender.role || '',
        readAt: null,
      });
      const convSnap = await firestoreService.getById(CONVERSATIONS, conversation.id).catch(() => null);
      const unread = { ...(convSnap?.unread || {}) };
      (conversation.participants || []).forEach((p) => {
        if (p !== sender.uid) unread[p] = (unread[p] || 0) + 1;
      });
      await firestoreService.update(CONVERSATIONS, conversation.id, {
        lastMessage: imageUrl ? '📷 Photo' : body.slice(0, 140),
        lastMessageAt: serverTimestamp(),
        unread,
        typing: {},
      }).catch(() => {});
      return message;
    } catch (err) {
      console.warn('Firestore sendMessage fallback:', err);
    }
  }

  const store = getLocalChatStore();
  const convId = conversation.id || conversationIdFor(sender.uid, conversation.participants?.find((p) => p !== sender.uid));
  const storedConv = store.conversations[convId];
  if (storedConv) {
    if (!storedConv.participants?.includes(sender.uid)) {
      throw new Error('You are not a participant in this conversation.');
    }
    if (sender.companyId && storedConv.companyId && storedConv.companyId !== sender.companyId) {
      throw new Error('Cannot send message across companies.');
    }
  }

  const newMsg = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    text: body,
    imageUrl,
    messageType: imageUrl ? 'image' : 'text',
    senderId: sender.uid,
    senderName: sender.name || '',
    senderRole: sender.role || '',
    createdAt: new Date().toISOString(),
    readAt: null,
  };

  if (!store.messages[convId]) store.messages[convId] = [];
  store.messages[convId].push(newMsg);

  if (store.conversations[convId]) {
    store.conversations[convId].lastMessage = imageUrl ? '📷 Photo' : body.slice(0, 140);
    store.conversations[convId].lastMessageAt = new Date().toISOString();
    store.conversations[convId].unread = store.conversations[convId].unread || {};
    (store.conversations[convId].participants || []).forEach((p) => {
      if (p !== sender.uid) {
        store.conversations[convId].unread[p] = (store.conversations[convId].unread[p] || 0) + 1;
      }
    });
  }
  saveLocalChatStore(store);
  notifyLocalListeners();
  return newMsg;
}

/** Recipient marks every incoming unread message as read (read receipts). */
export async function markConversationRead(conversation, uid) {
  const convId = conversation?.id || conversation;
  if (!convId || !uid) return;

  if (isFirebaseConfigured) {
    try {
      const conv = conversation.id ? conversation : await firestoreService.getById(CONVERSATIONS, convId).catch(() => null);
      if (conv) {
        await firestoreService.update(CONVERSATIONS, conv.id, { [`unread.${uid}`]: 0 }).catch(() => {});
        const incoming = await firestoreService.getMany(`${CONVERSATIONS}/${conv.id}/${MESSAGES}`, [
          limit(100),
        ]).catch(() => []);
        const unseen = incoming.filter((m) => m.senderId !== uid && !m.readAt);
        await Promise.allSettled(
          unseen.map((m) =>
            firestoreService.update(`${CONVERSATIONS}/${conv.id}/${MESSAGES}`, m.id, { readAt: serverTimestamp() })
          )
        );
      }
      return;
    } catch {
      // ignore
    }
  }

  const store = getLocalChatStore();
  if (store.conversations[convId]?.unread) {
    store.conversations[convId].unread[uid] = 0;
  }
  if (store.messages[convId]) {
    store.messages[convId].forEach((m) => {
      if (m.senderId !== uid && !m.readAt) m.readAt = new Date().toISOString();
    });
  }
  saveLocalChatStore(store);
  notifyLocalListeners();
}

export function setTyping(conversationId, uid, isTyping) {
  if (!conversationId || !uid) return Promise.resolve();
  const key = `${conversationId}:${uid}`;
  const now = Date.now();
  const prev = lastTypingWrite.get(key);
  if (isTyping && prev && prev.isTyping && now - prev.at < TYPING_THROTTLE_MS) {
    return Promise.resolve();
  }
  lastTypingWrite.set(key, { isTyping, at: now });

  if (isFirebaseConfigured) {
    return firestoreService.update(CONVERSATIONS, conversationId, {
      [`typing.${uid}`]: isTyping ? now : 0,
    }).catch(() => {});
  }
  const store = getLocalChatStore();
  if (store.conversations[conversationId]) {
    store.conversations[conversationId].typing = store.conversations[conversationId].typing || {};
    store.conversations[conversationId].typing[uid] = isTyping ? now : 0;
    saveLocalChatStore(store);
    notifyLocalListeners();
  }
  return Promise.resolve();
}

export const isUserTyping = (conversation, uid) => {
  const ts = Number(conversation?.typing?.[uid] || 0);
  return ts > 0 && Date.now() - ts < TYPING_TTL_MS;
};

/** Real presence update (only reflects actual connected user state, never fabricated). */
export async function updateUserPresence(user, online) {
  if (!user?.uid) return;
  const payload = {
    uid: user.uid,
    online: Boolean(online),
    lastSeen: new Date().toISOString(),
    companyId: user.companyId || 'comp_routemind',
  };

  if (isFirebaseConfigured) {
    try {
      await firestoreService.setById(PRESENCE, user.uid, payload);
      return;
    } catch {
      // fall through to local store
    }
  }

  const store = getLocalChatStore();
  store.presence[user.uid] = payload;
  saveLocalChatStore(store);
  notifyLocalListeners();
}

export function subscribeUserPresence(onData) {
  if (isFirebaseConfigured) {
    try {
      return firestoreService.subscribeQuery(
        PRESENCE,
        [limit(100)],
        (list) => {
          const map = {};
          (list || []).forEach((p) => { map[p.uid || p.id] = p; });
          onData(map);
        },
        () => {}
      );
    } catch {
      // fallback
    }
  }

  const emit = () => {
    const store = getLocalChatStore();
    onData(store.presence || {});
  };
  emit();
  localListeners.add(emit);
  return () => localListeners.delete(emit);
}

export function searchMessages(messages = [], query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return messages;
  return messages.filter((m) => String(m.text || '').toLowerCase().includes(q));
}

export async function uploadChatImage(file, uid, onProgress) {
  if (!file) return null;
  if (isFirebaseConfigured) {
    try {
      const safe = String(file.name || 'image').replace(/[^a-zA-Z0-9._-]/g, '_');
      return await storageService.uploadFile(file, `documents/${uid}/chat_${Date.now()}_${safe}`, onProgress);
    } catch (err) {
      console.warn('Storage upload failed, falling back to data URL:', err);
    }
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export default {
  conversationIdFor,
  ensureConversation,
  createGroupConversation,
  addGroupParticipant,
  listConversations,
  subscribeConversations,
  subscribeMessages,
  sendMessage,
  markConversationRead,
  setTyping,
  isUserTyping,
  updateUserPresence,
  subscribeUserPresence,
  searchMessages,
  uploadChatImage,
  clearLocalChatStore,
};
