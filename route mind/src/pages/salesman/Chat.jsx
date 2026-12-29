import ChatModule from '../../components/chat/ChatModule';
import PageHeader from '../../components/ui/PageHeader';

export default function SalesmanChat() {
  return (
    <div className="space-y-6">
      <PageHeader title="Chat" subtitle="Message operations and your customers" />
      <ChatModule mode="driver" />
    </div>
  );
}
