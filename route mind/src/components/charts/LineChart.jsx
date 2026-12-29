import { motion } from 'framer-motion';
import { formatValue } from './utils';

/**
 * Reusable SVG line chart with optional area fill.
 */
export default function LineChart({
  data = [],
  height = 240,
  color = '#6366f1',
  area = false,
  format = formatValue,
  loading = false,
}) {
  if (loading) {
    return <div className="skeleton h-56 w-full" />;
  }
  if (!data?.length) {
    return <p className="py-10 text-center text-sm text-slate-400">No data to display</p>;
  }

  const width = 640;
  const padX = 44;
  const padTop = 18;
  const padBottom = 26;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;
  const maxValue = Math.max(...data.map((d) => Number(d.value)), 1);

  const xAt = (i) => padX + (i / Math.max(data.length - 1, 1)) * chartW;
  const yAt = (v) => padTop + chartH - (Number(v) / maxValue) * chartH;

  const linePath = data
    .map((d, i) => `${i ? 'L' : 'M'}${xAt(i).toFixed(1)},${yAt(d.value).toFixed(1)}`)
    .join(' ');

  const fillId = `rmArea_${color.replace('#', '').replace(/[^a-zA-Z0-9]/g, '')}`;

  const areaPath = `${linePath} L${xAt(data.length - 1).toFixed(1)},${padTop + chartH} L${padX},${padTop + chartH} Z`;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height: 'auto' }}>
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padTop + chartH - f * chartH;
          return (
            <line
              key={f}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="#cbd5e1"
              strokeOpacity="0.5"
              strokeDasharray="4 4"
            />
          );
        })}

        {area && <path d={areaPath} fill={`url(#${fillId})`} />}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {data.map((d, i) => (
          <g key={`pt-${i}`}>
            <circle cx={xAt(i)} cy={yAt(Number(d.value))} r={3.5} fill={color}>
              <title>{`${d.label}: ${format(d.value)}`}</title>
            </circle>
            <circle cx={xAt(i)} cy={yAt(Number(d.value))} r={7} fill="none" stroke={color} strokeOpacity="0.2">
              <title>{`${d.label}: ${format(d.value)}`}</title>
            </circle>
          </g>
        ))}

        {data.map((d, i) => (
          <text key={`xl-${i}`} x={xAt(i)} y={height - 7} textAnchor="middle" fontSize="9" fill="#94a3b8">
            {typeof d.label === 'string' && d.label.length > 8 ? `${d.label.slice(0, 7)}…` : d.label}
          </text>
        ))}
      </svg>
    </div>
  );
}