import { Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { getWorkingHours } from '../../api/scheduleApi';
import { Page } from '../../components/layout/Page';
import { useSession } from '../../components/session/SessionContext';
import { ScheduleChangeRequestCard } from './ScheduleChangeRequestCard';
import { WorkingHoursEditor } from './WorkingHoursEditor';

/** UC-9: staff weekly working hours and schedule change request submission on 409 conflicts. */
export function StaffSchedulePage(): React.JSX.Element {
  const { account } = useSession();
  const staffId = account?.staffId ?? null;
  const hoursQuery = useQuery({
    queryKey: ['working-hours', staffId],
    queryFn: () => getWorkingHours(staffId ?? 0),
    enabled: staffId !== null,
  });

  if (staffId === null) {
    return (
      <Page title="Working hours">
        <Text c="dimmed">This account is not linked to a staff profile.</Text>
      </Page>
    );
  }

  return (
    <Page title="Working hours">
      {hoursQuery.data !== undefined && (
        <WorkingHoursEditor
          key={JSON.stringify(hoursQuery.data)}
          staffId={staffId}
          initialHours={hoursQuery.data}
        />
      )}
      <ScheduleChangeRequestCard staffId={staffId} />
    </Page>
  );
}
