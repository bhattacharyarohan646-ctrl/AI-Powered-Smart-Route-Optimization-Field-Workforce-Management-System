import Badge from './Badge';
import { STATUS_LABELS } from '../../constants/status';

/**
 * Badge that maps a status key to label + color
 */
export default function StatusBadge({ status, className = '', ...props }) {
  const label = STATUS_LABELS[status] || status || 'Unknown';
  return (
    <Badge status={status} className={className} {...props}>
      {label}
    </Badge>
  );
}
