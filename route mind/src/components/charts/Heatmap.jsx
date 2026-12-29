import { motion } from 'framer-motion';
import { formatValue, SERIES_COLORS } from './utils';

/**
 * Dependency-free heatmap.
 * data: [{ label, values: [number], rowColor? }]
 * columns: [column labels]  (optional — defaults to Weeks 1..n)
 */
export default function Heatmap({
  data = [],
  columns = [],
  height = 'auto',
  color = 'primary',
  format = formatValue,
  loading = false,
  className = '',
}) {
  if (loading) {
    return <div className="skeleton h-56 w-full" />;
  }
  if (!data?.length) {
    return <p className="py-10 text-center text-sm text-slate-400">No data to display</p>;
  }

  const base = SERIES_COLORS[color] || SERIES_COLORS.primary;
  const maxValue = Math.max(...data.flatMap((d) => d.values || []).map(Number), 1);
  const cols = columns.length
    ? columns
    : Array.from({ length: data[0]?.values?.length || 1 }, (_, i) => `W${i + 1}`);

  const cellStyle = (value) => {
    const intensity = Math.min(value / maxValue, 1);
    // Interpolate white/transparent → brand color via rgba alpha.
    return {
      backgroundColor: `rgba(${hexToRgb(base)}, ${0.08 + intensity * 0.92})`,
      color: intensity > 0.55 ? '#fff' : '#475569',
    };
  };

  return (
    <div className={`w-full overflow-x-auto ${className}`}>
      <table className="w-full min-w-[480px] border-separate" style={{ borderSpacing: 4 }}>
        <thead>
          <tr>
            <th className="table-th w-36" />
            {cols.map((c) => (
              <th key={c} className="table-th px-2 text-center">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <motion.tr
              key={row.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <td className="table-td font-medium text-slate-700 dark:text-slate-200">{row.label}</td>
              {(row.values || []).map((value, c) => (
                <td
                  key={c}
                  className="h-9 rounded-md text-center text-xs font-medium transition-transform hover:scale-110"
                  style={cellStyle(Number(value))}
                  title={`${row.label} · ${cols[c]}: ${format(value)}`}
                >
                  {value}
                </td>
              ))}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? [...clean].map((c) => c + c).join('') : clean;
  const bigint = parseInt(full, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `${r},${g},${b}`;
}