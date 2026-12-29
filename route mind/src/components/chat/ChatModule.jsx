/**
 * Real-time Firestore chat shared by Admin / Driver / Customer pages.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import * as chatService from '../../services/chatService';
import { firestoreService } from '../../firebase/firestoreService';
import { isFirebaseConfigured } from '../../firebase/config';
import { dataService } from '../../services';
import ConversationList from './ConversationList';
import ChatThread from './ChatThread';

async function loadContacts(mode, user) {
  const currentUid = user?.uid || '';
  const contactsMap = new Map();

  const addContact = (id, name, role) => {
    if (!id || id === currentUid) return;
    if (!contactsMap.has(id)) {
      contactsMap.set(id, {
        id,
        name: name || (role === 'admin' ? 'Operations Admin' : id),
        role: role || 'member',
      });
    }
  };

  if (isFirebaseConfigured) {
    try {
      if (mode === 'admin') {
        const [drivers, customers, users] = await Promise.all([
          firestoreService.getMany('salesmen').catch(() => []),
          firestoreService.getMany('customers').catch(() => []),
          firestoreService.getMany('users').catch(() => []),
        ]);
        drivers.forEach((d) => addContact(d.id, d.name || d.email, 'salesman'));
        customers.forEach((c) => addContact(c.id, c.name || c.email, 'customer'));
        users.forEach((u) => {
          if (u.role !== 'admin') addContact(u.id || u.uid, u.name || u.email, u.role || 'customer');
        });
      } else if (mode === 'driver' || mode === 'salesman') {
        // Driver always has operations / dispatch support
        addContact('admin_ops', 'Operations & Dispatch (Admin)', 'admin');
        const [deliveries, customers, users] = await Promise.all([
          firestoreService.getMany('deliveries', []).catch(() => []),
          firestoreService.getMany('customers', []).catch(() => []),
          firestoreService.getMany('users', []).catch(() => []),
        ]);
        deliveries
          .filter((d) => d.driverId === currentUid || d.salesmanId === currentUid)
          .forEach((d) => {
            if (d.customerId) addContact(d.customerId, d.customerName || d.customer || 'Customer', 'customer');
          });
        customers.forEach((c) => addContact(c.id, c.name || c.email, 'customer'));
        users.filter((u) => u.role === 'admin').forEach((a) => addContact(a.id || a.uid, a.name || 'Operations Support', 'admin'));
      } else {
        // Customer always has operations / customer care support
        addContact('admin_ops', 'RouteMind Support (Admin)', 'admin');
        const [deliveries, salesmen, users] = await Promise.all([
          firestoreService.getMany('deliveries', []).catch(() => []),
          firestoreService.getMany('salesmen', []).catch(() => []),
          firestoreService.getMany('users', []).catch(() => []),
        ]);
        deliveries
          .filter((d) => d.customerId === currentUid)
          .forEach((d) => {
            if (d.driverId) addContact(d.driverId, d.driverName || d.driver || 'Assigned Driver', 'salesman');
          });
        salesmen.forEach((s) => addContact(s.id, s.name || s.email, 'salesman'));
        users.filter((u) => u.role === 'admin').forEach((a) => addContact(a.id || a.uid, a.name || 'RouteMind Support', 'admin'));
      }
    } catch (err) {
      console.warn('loadContacts live fetch fallback:', err);
    }
  }

  // If contacts list is still empty (or in mock/offline mode), populate from dataService
  if (contactsMap.size === 0) {
    if (mode === 'admin') {
      const mockSalesmen = dataService.salesmen() || [];
      const mockCustomers = dataService.customers() || [];
      mockSalesmen.forEach((s) => addContact(s.id, s.name, 'salesman'));
      mockCustomers.forEach((c) => addContact(c.id, c.name, 'customer'));
    } else if (mode === 'driver' || mode === 'salesman') {
      addContact('admin_ops', 'Operations & Dispatch (Admin)', 'admin');
      const mockCustomers = dataService.customers() || [];
      mockCustomers.forEach((c) => addContact(c.id, c.name, 'customer'));
    } else {
      addContact('admin_ops', 'RouteMind Support (Admin)', 'admin');
      const mockSalesmen = dataService.salesmen() || [];
      mockSalesmen.forEach((s) => addContact(s.id, s.name, 'salesman'));
    }
  }

  return Array.from(contactsMap.values());
}

export default function ChatModule({ mode }) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(null); // {id, other, meUid}
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    if (!uid) return undefined;
    return chatService.subscribeConversations(uid, setConversations, () => {});
  }, [uid]);

  useEffect(() => {
    if (uid && mode) loadContacts(mode, user).then(setContacts).catch(() => {});
  }, [uid, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!active?.id) { setMessages([]); return undefined; }
    return chatService.subscribeMessages(active.id, (items) => {
      setMessages(items);
      chatService.markConversationRead({ id: active.id }, uid).catch(() => {});
    }, () => {});
  }, [active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeConv = useMemo(() => conversations.find((c) => c.id === active?.id), [conversations, active]);
  const peerTyping = activeConv ? chatService.isUserTyping(activeConv, active?.other?.uid) : false;

  const openWith = async (contact) => {
    if (!contact?.id || contact.id === uid) return;
    const conv = await chatService.ensureConversation(
      { uid, name: user?.name, role: user?.role },
      { uid: contact.id, name: contact.name, role: contact.role }
    );
    setActive({ id: conv.id, other: { uid: contact.id, name: contact.name, role: contact.role }, meUid: uid });
  };

  const handleOpen = ({ type, conv, contact }) => {
    if (type === 'conversation') {
      const other = otherOf(conv, uid);
      openWith(other);
    } else {
      openWith(contact);
    }
  };

  const send = async (text, imageUrl = null) => {
    if (!active) return;
    await chatService.sendMessage(
      { id: active.id, participants: [uid, active.other.uid] },
      { uid, name: user?.name, role: user?.role },
      text,
      imageUrl
    ).catch(() => {});
  };

  const handleSend = async () => {
    if (!draft.trim()) return;
    setSending(true);
    const text = draft.trim();
    setDraft('');
    clearTimeout(typingTimerRef.current);
    chatService.setTyping(active.id, uid, false);
    await send(text);
    setSending(false);
  };

  const handleImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSending(true);
    try { await send('', await chatService.uploadChatImage(file, uid)); } finally { setSending(false); }
  };

  const onDraftChange = (v) => {
    setDraft(v);
    if (!active?.id || !uid) return;
    clearTimeout(typingTimerRef.current);
    chatService.setTyping(active.id, uid, true);
    typingTimerRef.current = setTimeout(() => chatService.setTyping(active.id, uid, false), 2500);
  };

  return (
    <div className="grid h-[calc(100vh-11rem)] grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
      <ConversationList
        conversations={conversations}
        contacts={contacts}
        uid={uid}
        activeId={active?.id}
        onOpen={handleOpen}
        search={search}
        setSearch={setSearch}
      />
      <ChatThread
        active={active}
        messages={messages.map((m) => ({ ...m, senderId: m.senderId }))}
        peerTyping={peerTyping}
        sending={sending}
        draft={draft}
        onDraftChange={onDraftChange}
        onSend={handleSend}
        onImage={handleImage}
      />
    </div>
  );
}

function otherOf(conv, uid) {
  const otherUid = conv.participants?.find((p) => p !== uid);
  return { uid: otherUid, name: conv.profiles?.[otherUid]?.name || otherUid || 'Conversation', role: '' };
}
