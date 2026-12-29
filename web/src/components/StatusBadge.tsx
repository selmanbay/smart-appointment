import { Badge } from '@mantine/core';
import type { AppointmentStatus } from '../api/types';
import { STATUS_STYLE } from './statusStyle';

export function StatusBadge({
  status,
}: Readonly<{ status: AppointmentStatus }>): React.JSX.Element {
  const style = STATUS_STYLE[status];
  return (
    <Badge color={style.color} variant={style.variant} flex="none">
      {style.label}
    </Badge>
  );
}
