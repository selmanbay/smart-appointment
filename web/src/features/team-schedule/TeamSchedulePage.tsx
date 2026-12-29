import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useState } from 'react';
import { listOrganizationAppointments } from '../../api/appointmentsApi';
import { listStaff } from '../../api/catalogApi';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import type { Appointment, AppointmentStatus } from '../../api/types';
import { firstWorkingDay } from '../../api/workingDays';
import { formatDay } from '../../components/format';
import { Page } from '../../components/layout/Page';
import { useSession } from '../../components/session/SessionContext';
import { OwnerCancelDialog } from './OwnerCancelDialog';
import { ScheduleToolbar } from './ScheduleToolbar';
import { TeamAppointmentList } from './TeamAppointmentList';
import { TeamAppointmentModal } from './TeamAppointmentModal';
import { TeamCalendarGrid } from './TeamCalendarGrid';

function useTeamScheduleData(
  organizationId: number,
  from: string,
  to: string,
  staffFilter: string | null,
) {
  const selectedStaffId = staffFilter === null ? undefined : Number(staffFilter);
  const staffQuery = useQuery({
    queryKey: ['staff', organizationId],
    queryFn: () => listStaff(organizationId),
  });
  const appointmentsQuery = useQuery({
    queryKey: ['team-schedule', organizationId, from, to, selectedStaffId],
    queryFn: () => listOrganizationAppointments(organizationId, from, to, selectedStaffId),
  });
  const allStaff = (staffQuery.data ?? []).filter((member) => member.isActive);
  const visibleStaff =
    selectedStaffId === undefined
      ? allStaff
      : allStaff.filter((member) => member.staffId === selectedStaffId);
  return { allStaff, visibleStaff, appointments: appointmentsQuery.data ?? [] };
}

const OPEN_STATUSES: AppointmentStatus[] = ['BOOKED', 'CHECKED_IN', 'IN_SERVICE'];

function describeWorkload(appointments: Appointment[]): string {
  const openCount = appointments.filter((entry) => OPEN_STATUSES.includes(entry.status)).length;
  return appointments.length === 0
    ? 'nothing booked'
    : `${String(openCount)} of ${String(appointments.length)} appointments still to come`;
}

function useTeamScheduleState() {
  const { account } = useSession();
  const [from, setFrom] = useState(firstWorkingDay);
  const [spanDays, setSpanDays] = useState('0');
  const [staffFilter, setStaffFilter] = useState<string | null>(null);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const to = dayjs(from).add(Number(spanDays), 'day').format('YYYY-MM-DD');
  const schedule = useTeamScheduleData(
    account?.organizationId ?? DEFAULT_ORGANIZATION_ID,
    from,
    to,
    staffFilter,
  );
  const period =
    spanDays === '0' ? dayjs(from).format('dddd D MMMM') : `${formatDay(from)} – ${formatDay(to)}`;
  const subtitle = `${period}, ${describeWorkload(schedule.appointments)}`;
  return {
    from,
    setFrom,
    subtitle,
    spanDays,
    setSpanDays,
    staffFilter,
    setStaffFilter,
    selected,
    setSelected,
    cancelTarget,
    setCancelTarget,
    schedule,
  };
}

/** UC-14: owner view of organization appointments as a multi-staff calendar chart (Day) or 7-day list. */
export function TeamSchedulePage(): React.JSX.Element {
  const state = useTeamScheduleState();

  return (
    <Page
      title="Team schedule"
      subtitle={state.subtitle}
      actions={
        <ScheduleToolbar
          from={state.from}
          spanDays={state.spanDays}
          staffFilter={state.staffFilter}
          staff={state.schedule.allStaff}
          onChangeFrom={state.setFrom}
          onChangeSpan={state.setSpanDays}
          onChangeStaff={state.setStaffFilter}
        />
      }
    >
      {state.spanDays === '0' ? (
        <TeamCalendarGrid
          day={state.from}
          staff={state.schedule.visibleStaff}
          appointments={state.schedule.appointments}
          onSelectAppointment={state.setSelected}
        />
      ) : (
        <TeamAppointmentList
          appointments={state.schedule.appointments}
          onSelect={state.setSelected}
        />
      )}
      <TeamAppointmentModal
        appointment={state.selected}
        onClose={() => {
          state.setSelected(null);
        }}
        onCancel={(appointment) => {
          state.setSelected(null);
          state.setCancelTarget(appointment);
        }}
      />
      <OwnerCancelDialog
        appointment={state.cancelTarget}
        onClose={() => {
          state.setCancelTarget(null);
        }}
      />
    </Page>
  );
}
