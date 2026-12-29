import ChatModule from '../../components/chat/ChatModule';
import PageHeader from '../../components/ui/PageHeader';

/** Customer messages — direct line to operations and their driver. */
export default function CustomerMessages() {
  return (
    <div className="space-y-6">
      <PageHeader title="Messages" subtitle="Talk to our team about your deliveries" />
      <ChatModule mode="customer" />
    </div>
  );
}
