import { Box, Grid, Text } from '@mantine/core';
import { useRef } from 'react';
import { DayStepper } from '../../components/DayStepper';
import { Page } from '../../components/layout/Page';
import { ProfilePhoto } from '../../components/profile-photo/ProfilePhoto';
import { AgendaList } from './AgendaList';
import { AppointmentDetail } from './AppointmentDetail';
import { StatusDialog } from './StatusDialog';
import { useAgenda, type AgendaState } from './useAgenda';

/** Below the fixed header, so the panel stays in view while the list scrolls. */
const PANEL_TOP = 100;

function describeDay({ workingHours, appointments, remaining }: AgendaState): string {
  if (workingHours === null) {
    return 'Day off';
  }
  const hours = `${workingHours.startTime}–${workingHours.endTime}`;
  return appointments.length === 0
    ? hours
    : `${hours}, ${String(remaining.length)} of ${String(appointments.length)} still to come`;
}

export function StaffAgendaPage(): React.JSX.Element {
  const agenda = useAgenda();

  return (
    <Page
      title="Daily agenda"
      subtitle={describeDay(agenda)}
      picture={<ProfilePhoto photoUrl={agenda.staffPhotoUrl} size={64} />}
      actions={<DayStepper day={agenda.day} onChange={agenda.setDay} />}
    >
      {agenda.appointments.length === 0 ? (
        <Text>No appointments on this day.</Text>
      ) : (
        <AgendaDay agenda={agenda} />
      )}
      <StatusDialog
        pending={agenda.pending}
        isSaving={agenda.isSaving}
        onConfirm={agenda.recordStatus}
        onClose={agenda.dropStatus}
      />
    </Page>
  );
}

/** The customer in hand beside the day; on a phone above it, and brought into view when picked. */
function AgendaDay({ agenda }: Readonly<{ agenda: AgendaState }>): React.JSX.Element {
  const panelRef = useRef<HTMLDivElement>(null);
  const { selected } = agenda;
  return (
    <Grid gap={{ base: 28, md: 56 }}>
      {selected !== undefined && (
        <Grid.Col span={{ base: 12, md: 5 }} order={{ base: 1, md: 2 }}>
          <Box ref={panelRef} pos={{ md: 'sticky' }} top={{ md: PANEL_TOP }}>
            <AppointmentDetail
              appointment={selected}
              isSaving={agenda.isSaving}
              onChangeStatus={agenda.askStatus}
            />
          </Box>
        </Grid.Col>
      )}
      <Grid.Col span={{ base: 12, md: 7 }} order={{ base: 2, md: 1 }}>
        <AgendaList
          appointments={agenda.appointments}
          selectedId={selected?.appointmentId ?? null}
          onSelect={(appointmentId) => {
            agenda.setSelectedId(appointmentId);
            panelRef.current?.scrollIntoView({ block: 'center' });
          }}
        />
      </Grid.Col>
    </Grid>
  );
}
