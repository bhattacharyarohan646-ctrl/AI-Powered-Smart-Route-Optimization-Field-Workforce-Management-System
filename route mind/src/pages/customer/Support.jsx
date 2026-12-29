import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LifeBuoy,
  MessageSquare,
  Phone,
  Mail,
  Send,
  HelpCircle,
  Package,
  Truck,
  MapPin,
  Clock,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../context/ToastContext';

/**
 * Customer support
 */
export default function CustomerSupport() {
  const toast = useToast();
  const [form, setForm] = useState({ subject: '', message: '', category: 'delivery' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success('Support request submitted successfully');
      setForm({ subject: '', message: '', category: 'delivery' });
    }, 1000);
  };

  const faqs = [
    { icon: Package, q: 'Where is my package?', a: 'Track your order in the Track Delivery section for real-time updates.' },
    { icon: Truck, q: 'How do I change my delivery address?', a: 'Contact support or update your address in Profile before dispatch.' },
    { icon: Clock, q: 'What if my delivery is late?', a: 'You\'ll receive notifications. Contact us if it\'s overdue by 2+ hours.' },
    { icon: MapPin, q: 'Can I schedule a delivery?', a: 'Yes, scheduling is available for premium customers.' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support"
        subtitle="We're here to help"
        actions={<Badge color="primary"><LifeBuoy size={14} /> 24/7</Badge>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Contact form */}
        <Card className="lg:col-span-2">
          <CardHeader title="Contact Support" subtitle="Submit a ticket and we'll respond shortly" action={<MessageSquare className="text-primary" size={18} />} />
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Category</label>
                <select
                  className="input"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  <option value="delivery">Delivery Issue</option>
                  <option value="tracking">Tracking</option>
                  <option value="billing">Billing</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <Input
                label="Subject"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Brief description"
              />
            </div>
            <Textarea
              label="Message"
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Describe your issue in detail..."
            />
            <div className="flex justify-end">
              <Button type="submit" icon={Send} loading={loading}>
                Submit Request
              </Button>
            </div>
          </form>
        </Card>

        {/* Contact info */}
        <div className="space-y-4">
          <Card>
            <CardHeader title="Direct Contact" />
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                <Phone className="text-primary" size={18} />
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-white">+91 80 4123 4567</p>
                  <p className="text-xs text-slate-400">Mon-Fri, 9am-6pm</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                <Mail className="text-primary" size={18} />
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-white">support@routemind.ai</p>
                  <p className="text-xs text-slate-400">Response within 24h</p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Quick Help" action={<HelpCircle className="text-primary" size={18} />} />
            <div className="space-y-3">
              {faqs.map((f, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <f.icon size={16} className="text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800 dark:text-white">{f.q}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{f.a}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
