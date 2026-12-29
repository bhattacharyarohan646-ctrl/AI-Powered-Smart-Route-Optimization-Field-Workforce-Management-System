import LineChart from './LineChart';

/**
 * Area chart — a line chart with gradient area fill enabled.
 * data: [{ label, value }]
 */
export default function AreaChart(props) {
  return <LineChart {...props} area />;
}