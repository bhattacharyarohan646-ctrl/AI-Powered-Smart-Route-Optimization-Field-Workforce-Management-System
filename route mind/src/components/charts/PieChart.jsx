import { formatValue, colorFor } from './utils';

/**
 * Dependency-free SVG donut/pie chart with an inline legend.
 * data: [{ label, value, color? }]
 */
export default function PieChart({
  data = [],
  height = 240,
  donut = true,
  format = formatValue,
  loading = false,
}) {
  if (loading) {
    return <div className="skeleton h-56 w-full" />;
  }
  if (!data?.length) {
    return <p className="py-10 text-center text-sm text-slate-400">No data to display</p>;
  }

  const total = data.reduce((sum, d) => sum + Number(d.value || 0), 0) || 1;
  const size = Math.min(height, 280);
  const radius = size / 2 - 8;
  const hole = donut ? radius * 0.62 : 0;
  const center = radius + 8;

  let cumulative = 0;
  const segments = data.map((d, i) => {
    const value = Number(d.value || 0);
    const angle = (value / total) * 360;
    const start = cumulative;
    cumulative += angle;
    const end = cumulative;
    const color = d.color || colorFor(i);

    // Donut ring segment (arc) using stroke-dasharray on a full circle, rotated to start angle.
    const circumference = 2 * Math.PI * radius;
    const filled = knob(angle) * circumference;

    return {
      ...d,
      value,
      color,
      angle,
      startAngle: start,
      // arc path for the pie (filled)
      piePath: donut
        ? null
        : arc(center, center, radius, start, end),
      // stroke-based arc for the donut
      circumference,
      filled,
    };
  });

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center" style={{ minHeight: height }}>
      <div className="relative flex-shrink-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" className="block">
          {donut ? (
            <>
              <circle cx={center} cy={center} r={radius} fill="none" stroke="#e2e8f0" strokeOpacity="0.4" strokeWidth="18" />
              {segments.map((seg) => (
                <circle
                  key={seg.label}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${seg.filled} ${seg.circumference}`}
                  transform={`rotate(${seg.startAngle - 90} ${center} ${center})`}
                >
                  <title>{`${seg.label}: ${format(seg.value)} (${((seg.value / total) * 100).toFixed(1)}%)`}</title>
                </circle>
              ))}
              <text x={center} y={center - 4} textAnchor="middle" fontSize="22" fontWeight="700" className="fill-slate-900 dark:fill-white">
                {format(total)}
              </text>
              <text x={center} y={center + 16} textAnchor="middle" fontSize="10" className="fill-slate-400">
                Total
              </text>
            </>
          ) : (
            segments.map((seg, i) => (
              <path key={seg.label} d={seg.piePath} fill={seg.color}>
                <title>{`${seg.label}: ${format(seg.value)} (${((seg.value / total) * 100).toFixed(1)}%)`}</title>
              </path>
            ))
          )}
        </svg>
      </div>

      {/* Legend */}
      <div className="w-full max-w-xs space-y-2">
        {segments.map((seg, i) => (
          <div key={seg.label} className="flex items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="truncate">{seg.label}</span>
            </span>
            <span className="font-medium text-slate-800 dark:text-white">
              {format(seg.value)}
              <span className="ml-1 text-xs text-slate-400">({((seg.value / total) * 100).toFixed(0)}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function knob(deg) {
  return Math.abs(deg) / 360;
}

function arc(cx, cy, r, start, end) {
  const largeArc = end - start > 180 ? 1 : 0;
  const sx = cx + r * Math.cos((Math.PI * (start - 90)) / 180);
  const sy = cy + r * Math.sin((Math.PI * (start - 90)) / 180);
  const ex = cx + r * Math.cos((Math.PI * (end - 90)) / 180);
  const ey = cy + r * Math.sin((Math.PI * (end - 90)) / 180);
  return `M${cx},${cy} L${sx.toFixed(2)},${sy.toFixed(2)} A${r},${r} 0 ${largeArc} 1 ${ex.toFixed(2)},${ey.toFixed(2)} Z`;
}