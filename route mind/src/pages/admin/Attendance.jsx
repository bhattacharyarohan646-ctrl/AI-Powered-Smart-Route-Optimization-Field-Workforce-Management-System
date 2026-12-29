import { motion } from 'framer-motion';
import { CalendarCheck, Clock, CheckCircle2, XCircle } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import StatCard from '../../components/ui/StatCard';
import EmptyState from '../../components/ui/EmptyState';
import { useAttendance } from '../../hooks/query';
import { ATTENDANCE_STATUS } from '../../constants/status';

const attStatusConfig = {
  present: { label: 'Present', color: 'success' },
  absent: { label: 'Absent', color: 'danger' },
  late: { label: 'Late', color: 'warning' },
  leave: { label: 'On Leave', color: 'default' },
};

/**
 * Attendance management
 */
export default function Attendance() {
  const { data: attendance, isLoading } = useAttendance();

  const present = attendance?.filter((a) => a.status === ATTENDANCE_STATUS.PRESENT).length || 0;
  const late = attendance?.filter((a) => a.status === ATTENDANCE_STATUS.LATE).length || 0;
  const absent = attendance?.filter((a) => a.status === ATTENDANCE_STATUS.ABSENT).length || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        subtitle="Track driver attendance and hours"
        actions={<Badge color="primary"><Clock size={14} /> Today</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Present" value={present} icon={CheckCircle2} color="success" />
        <StatCard title="Late" value={late} icon={Clock} color="warning" />
        <StatCard title="Absent" value={absent} icon={XCircle} color="danger" />
      </div>

      <Card>
        <CardHeader title="Daily Attendance" subtitle="All drivers" />
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-16 w-full" />)}</div>
        ) : attendance?.length === 0 ? (
          <EmptyState icon={CalendarCheck} title="No attendance records" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-white/5">
                  <th className="table-th">Driver</th>
                  <th className="table-th">Check In</th>
                  <th className="table-th">Check Out</th>
                  <th className="table-th">Hours</th>
                  <th className="table-th">Status</th>
                </tr>
              </thead>
              <tbody>
                {attendance?.map((a, i) => {
                  const config = attStatusConfig[a.status] || attStatusConfig.present;
                  return (
                    <motion.tr
                      key={a.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                      className="border-b border-slate-50 transition-colors hover:bg-slate-50 dark:border-white/5 dark:hover:bg-white/5"
                    >
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          <Avatar name={a.driverName} size="sm" />
                          <span className="font-medium text-slate-800 dark:text-white">{a.driverName}</span>
                        </div>
                      </td>
                      <td className="table-td">{a.checkIn || '—'}</td>
                      <td className="table-td">{a.checkOut || '—'}</td>
                      <td className="table-td">{a.hours}h</td>
                      <td className="table-td"><Badge color={config.color} dot>{config.label}</Badge></td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
