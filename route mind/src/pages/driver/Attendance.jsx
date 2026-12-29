import { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarCheck, Clock, LogIn, LogOut, CheckCircle2 } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { isFirebaseConfigured } from '../../firebase/config';
import { addToCollection } from '../../firebase/firestore';
import { formatTime, formatDate } from '../../utils/formatters';

/**
 * Driver attendance check-in/out
 */
export default function DriverAttendance() {
  const toast = useToast();
  const { user } = useAuth();
  const [checkedIn, setCheckedIn] = useState(true);
  const [checkInTime] = useState(new Date());

  const handleCheckOut = async () => {
    setCheckedIn(false);
    toast.success('Checked out successfully');
    if (isFirebaseConfigured && user?.uid) {
      await addToCollection('attendance', {
        driverId: user.uid,
        date: new Date().toISOString().split('T')[0],
        checkOut: new Date().toISOString(),
        status: 'completed',
      }).catch(() => {});
    }
  };

  const handleCheckIn = async () => {
    setCheckedIn(true);
    toast.success('Checked in successfully');
    if (isFirebaseConfigured && user?.uid) {
      await addToCollection('attendance', {
        driverId: user.uid,
        date: new Date().toISOString().split('T')[0],
        checkIn: new Date().toISOString(),
        status: 'present',
      }).catch(() => {});
    }
  };

  const thisWeek = [
    { day: 'Mon', date: 'Jun 10', status: 'present', hours: 8.5 },
    { day: 'Tue', date: 'Jun 11', status: 'present', hours: 9.0 },
    { day: 'Wed', date: 'Jun 12', status: 'present', hours: 8.0 },
    { day: 'Thu', date: 'Jun 13', status: 'present', hours: 9.5 },
    { day: 'Fri', date: 'Jun 14', status: 'present', hours: '—' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        subtitle="Track your work hours"
        actions={<Badge color="primary"><CalendarCheck size={14} /> Today</Badge>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Current status card */}
        <Card className="lg:col-span-2">
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 2.5 }}
              className={`flex h-20 w-20 items-center justify-center rounded-full ${
                checkedIn ? 'bg-success/10' : 'bg-slate-100 dark:bg-white/10'
              }`}
            >
              {checkedIn ? (
                <CheckCircle2 className="text-success" size={36} />
              ) : (
                <LogIn className="text-slate-400" size={36} />
              )}
            </motion.div>
            <h3 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
              {checkedIn ? 'You are checked in' : 'You are not checked in'}
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {checkedIn
                ? `Checked in at ${formatTime(checkInTime)}`
                : 'Check in to start your shift'}
            </p>
            <div className="mt-6">
              {checkedIn ? (
                <Button variant="danger" icon={LogOut} onClick={handleCheckOut}>
                  Check Out
                </Button>
              ) : (
                <Button icon={LogIn} onClick={handleCheckIn}>
                  Check In
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Summary */}
        <Card>
          <CardHeader title="This Week" subtitle="Hours summary" />
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-primary/5 p-4 text-center">
                <p className="font-display text-2xl font-bold text-primary">42.5</p>
                <p className="text-xs text-slate-400">Hours Worked</p>
              </div>
              <div className="rounded-xl bg-success/5 p-4 text-center">
                <p className="font-display text-2xl font-bold text-success">5</p>
                <p className="text-xs text-slate-400">Days Present</p>
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-white/5">
              <p className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <Clock size={14} /> Today: 5.5 hours
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Weekly view */}
      <Card>
        <CardHeader title="Daily Log" subtitle="Last 7 days" />
        <div className="grid grid-cols-5 gap-3">
          {thisWeek.map((d, i) => (
            <motion.div
              key={d.day}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`rounded-xl p-4 text-center ${
                d.status === 'present' ? 'bg-success/5' : 'bg-slate-50 dark:bg-white/5'
              }`}
            >
              <p className="text-xs font-semibold text-slate-500">{d.day}</p>
              <p className="mt-1 text-xs text-slate-400">{d.date}</p>
              <div className="mt-3">
                {d.status === 'present' ? (
                  <CheckCircle2 className="mx-auto text-success" size={20} />
                ) : (
                  <span className="text-slate-300">•</span>
                )}
              </div>
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">{d.hours}h</p>
            </motion.div>
          ))}
        </div>
      </Card>
    </div>
  );
}
