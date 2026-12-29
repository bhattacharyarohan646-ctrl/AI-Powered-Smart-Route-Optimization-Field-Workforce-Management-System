import { motion } from 'framer-motion';
import { formatValue, colorFor } from './utils';

/**
 * Reusable responsive bar chart (dependency-free div hybrid).
 * - Single series: data = [{ label, value, color? }]
 * - Grouped: data = [{ label, values: [..], colors: [..] }]
 */
export default function BarChart({
  data = [],
  height = 240,
  format = formatValue,
  showValues = false,
  loading = false,
}) {
  if (loading) {
    return <div className="skeleton h-56 w-full" />;
  }

  if (!data?.length) {
    return <p className="py-10 text-center text-sm text-slate-400">No data to display</p>;
  }

  const isGrouped = Array.isArray(data[0]?.values);
  const chartHeight = Math.max(height - 56, 80); // room for labels + values
  const maxValue = Math.max(
    ...data.flatMap((d) => (isGrouped ? d.values : [d.value])).map((v) => Number(v)),
    1
  );

  return (
    <div className="w-full" style={{ height }}>
      <div className="flex w-full items-stretch gap-3">
        {data.map((d, i) => {
          const bars = isGrouped
            ? d.values.map((v, s) => ({ value: Number(v), color: d.colors?.[s] || colorFor(s) }))
            : [{ value: Number(d.value), color: d.color || colorFor(i) }];

          return (
            <motion.div
              key={`${d.label}-${i}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="flex flex-1 flex-col items-center gap-1"
            >
              {showValues && (
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-300">
                  {isGrouped ? format(d.values[0]) : format(d.value)}
                </span>
              )}
              <div className="flex w-full items-end justify-center gap-1.5">
                {bars.map((bar, s) => {
                  const barHeight = Math.max((bar.value / maxValue) * chartHeight, 3);
                  return (
                    <motion.div
                      key={s}
                      title={`${d.label}: ${format(bar.value)}`}
                      initial={{ height: 0 }}
                      animate={{ height: barHeight }}
                      transition={{ delay: i * 0.04 + s * 0.03 }}
                      className="w-full rounded-t-md"
                      style={{ height: barHeight, backgroundColor: bar.color }}
                    />
                  );
                })}
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">{d.label}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}