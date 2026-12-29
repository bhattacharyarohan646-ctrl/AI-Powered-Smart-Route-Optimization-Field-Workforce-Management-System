import ChatModule from '../../components/chat/ChatModule';
import PageHeader from '../../components/ui/PageHeader';

/** Admin ↔ Driver ↔ Customer operations chat (Firestore realtime). */
export default function AdminChat() {
  return (
    <div className="space-y-6">
      <PageHeader title="Chat" subtitle="Coordinate with drivers and customers in real time" />
      <ChatModule mode="admin" />
    </div>
  );
}
