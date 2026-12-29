import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  Download,
  FileSpreadsheet,
  Zap,
  Clock,
  Truck,
  CheckCircle2,
  Package,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatCard from '../../components/ui/StatCard';
import ProgressBar from '../../components/ui/ProgressBar';
import EmptyState from '../../components/ui/EmptyState';
import { BarChart } from '../../components/charts';
import { useReports, useReportContext } from '../../hooks/query';
import { useReportGenerator } from '../../hooks';
import { aiService } from '../../services';
import { REPORT_TYPES, REPORT_TYPE_LABELS } from '../../services/ai/constants';

const REPORT_TYPE_OPTIONS = Object.entries(REPORT_TYPES).map(([key, value]) => ({
  value,
  label: REPORT_TYPE_LABELS[value] || key,
}));

const PERIODS = ['Today', 'This Week', 'This Month'];

function statusChartColor(status) {
  const s = String(status || '').toLowerCase();
  if (['completed', 'delivered', 'present'].includes(s)) return '#22c55e';
  if (['pending', 'late'].includes(s)) return '#f59e0b';
  if (['cancelled', 'absent', 'delayed'].includes(s)) return '#ef4444';
  if (['in_progress', 'out_for_delivery', 'active'].includes(s)) return '#6366f1';
  return '#94a3b8';
}

/**
 * Reports — generate, preview and export operational reports.
 */
export default function Reports() {
  const { data: savedReports, isLoading } = useReports();
  const { data: reportContext } = useReportContext();
  const { mutateAsync: generateReport, isPending: generating } = useReportGenerator();
  const [type, setType] = useState(REPORT_TYPES.DAILY);
  const [period, setPeriod] = useState(PERIODS[1]);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setError('');
    try {
      const built = await generateReport({ type, period, context: reportContext || {} });
      setReport(built);
    } catch (e) {
      setError(e.message || 'Failed to generate report');
    }
  };

  const handleExport = async (format) => {
    if (!report) return;
    try {
      await aiService.exportReport(report, format);
    } catch (e) {
      setError(e.message || 'Failed to export report');
    }
  };

  const chartData = useMemo(() => {
    if (!report?.rows?.length) return [];
    const counts = {};
    (report.rows || []).forEach((row) => {
      const status = row.status || '—';
      counts[status] = (counts[status] || 0) + 1;
    });
    return Object.entries(counts).map(([label, value]) => ({
      label,
      value,
      color: statusChartColor(label),
    }));
  }, [report]);

  const summaryCards = useMemo(() => {
    const s = report?.summary || {};
    const cards = [
      { key: 'total', label: 'Total', icon: Package, color: 'primary' },
      { key: 'completed', label: 'Completed', icon: CheckCircle2, color: 'success' },
      { key: 'pending', label: 'Pending', icon: Clock, color: 'warning' },
      { key: 'active', label: 'Active', icon: Truck, color: 'secondary' },
    ];
    return cards.filter((c) => s[c.key] !== undefined);
  }, [report]);

  const pretty = (c) =>
    String(c ?? '')
      .replace(/([A-Z])/g, ' $1')
      .replace(/_/g, ' ')
      .replace(/^./, (m) => m.toUpperCase())
      .trim();

  const completionPct = useMemo(() => {
    const s = report?.summary || {};
    if (s.total) return Math.min(100, Math.round(((s.completed || 0) / s.total) * 100));
    return s.completionPct || 0;
  }, [report]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Generate, preview and export operational reports"
        actions={<Badge color="primary" dot>AI-powered</Badge>}
      />

      {/* Controls */}
      <Card className="p-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label className="label">Report Type</label>
            <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
              {REPORT_TYPE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Period</label>
            <select className="input" value={period} onChange={(e) => setPeriod(e.target.value)}>
              {PERIODS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button icon={Zap} loading={generating} onClick={handleGenerate}>
            {generating ? 'Generating…' : 'Generate Report'}
          </Button>
          {report && (
            <>
              <Button variant="secondary" icon={Download} size="sm" onClick={() => handleExport('csv')}>
                CSV
              </Button>
              <Button variant="secondary" icon={FileSpreadsheet} size="sm" onClick={() => handleExport('excel')}>
                Excel
              </Button>
              <Button variant="secondary" icon={FileText} size="sm" onClick={() => handleExport('pdf')}>
                PDF
              </Button>
            </>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{error}</div>
        )}
      </Card>

      {report && (
        <>
          {/* Preview summary */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {summaryCards.map((c, i) => (
              <StatCard key={c.key} title={c.label} value={report.summary?.[c.key] ?? 0} icon={c.icon} color={c.color} index={i} />
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader
                title={report.title}
                subtitle={`${report.typeLabel || report.type} · ${report.period?.label || period}`}
                action={<Badge color="primary" dot>{new Date(report.generatedAt).toLocaleDateString()}</Badge>}
              />
              {report.summary && Object.keys(report.summary).length > 0 && (
                <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {Object.entries(report.summary).map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-slate-50 p-3 text-center dark:bg-white/5">
                      <p className="font-display text-lg font-bold text-slate-900 dark:text-white">{v}</p>
                      <p className="text-xs text-slate-400">{pretty(k)}</p>
                    </div>
                  ))}
                </div>
              )}
              <div className="rounded-xl p-3">
                <ProgressBar value={completionPct} color="primary" showLabel />
              </div>
            </Card>

            <Card>
              <CardHeader title="Status Distribution" subtitle="By row status" />
              {chartData.length ? (
                <BarChart data={chartData} height={200} />
              ) : (
                <EmptyState icon={Package} title="No rows to chart" />
              )}
            </Card>
          </div>

          {/* Report table */}
          <Card>
            <CardHeader title="Report Rows" subtitle={`${report.rows?.length || 0} rows`} />
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-white/5">
                    {(report.columns || []).map((c) => (
                      <th key={c} className="table-th">{pretty(c)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(report.rows || []).map((row, i) => (
                    <motion.tr
                      key={i}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.02 }}
                      className="border-b border-slate-50 transition-colors hover:bg-slate-50 dark:border-white/5 dark:hover:bg-white/5"
                    >
                      {(report.columns || Object.keys(row)).map((c, ci) => (
                        <td key={ci} className="table-td">{row[c] ?? '—'}</td>
                      ))}
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Saved / previous reports */}
      <Card>
        <CardHeader title="Saved Reports" subtitle="Previously generated reports" />
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-16 w-full" />)}</div>
        ) : savedReports?.length === 0 ? (
          <EmptyState icon={FileText} title="No saved reports yet" />
        ) : (
          <div className="space-y-3">
            {(savedReports || []).map((rep, i) => (
<motion.div key={rep.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <div className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 transition-all hover:border-primary/30 sm:flex-row sm:items-center sm:justify-between dark:border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <FileSpreadsheet className="text-primary" size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800 dark:text-white">{rep.title}</p>
                      <p className="text-xs text-slate-400">{rep.type} · {rep.period} · {rep.size}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" icon={Download} onClick={() => setReport(null)}>View</Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
