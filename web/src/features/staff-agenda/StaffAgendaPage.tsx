import { Button, Group, Text } from '@mantine/core';
import dayjs from 'dayjs';
import { Columns } from '../../components/layout/Columns';
import { Page } from '../../components/layout/Page';
import { Section } from '../../components/layout/Section';
import { useSession } from '../../components/session/SessionContext';
import { AgendaList } from './AgendaList';
import { AgendaSummary } from './AgendaSummary';
import { AppointmentDetail } from './AppointmentDetail';
import { useAgenda } from './useAgenda';

export function StaffAgendaPage(): React.JSX.Element {
  const { account } = useSession();
  const agenda = useAgenda();
  const hoursNote =
    agenda.workingHours === null
      ? 'Day off'
      : `${agenda.workingHours.startTime}–${agenda.workingHours.endTime}`;
  const subtitle = `${dayjs(agenda.day).format('dddd D MMMM')} · ${account?.fullName ?? ''} · ${hoursNote}`;

  return (
    <Page
      title="Daily agenda"
      subtitle={subtitle}
      actions={<AgendaDayControls day={agenda.day} onChangeDay={agenda.setDay} />}
    >
      <AgendaSummary total={agenda.appointments.length} remaining={agenda.remaining} />
      <Columns>
        <Section title="Appointments" aside={`${String(agenda.appointments.length)} appointments`}>
          <AgendaList
            appointments={agenda.appointments}
            selectedId={agenda.selected?.appointmentId ?? null}
            onSelect={agenda.setSelectedId}
          />
        </Section>
        <Section title="Appointment">
          {agenda.selected === undefined ? (
            <Text c="dimmed">Select an appointment to record its progress.</Text>
          ) : (
            <AppointmentDetail
              appointment={agenda.selected}
              isSaving={agenda.isSaving}
              onChangeStatus={agenda.changeStatus}
            />
          )}
        </Section>
      </Columns>
    </Page>
  );
}

function AgendaDayControls({
  day,
  onChangeDay,
}: Readonly<{ day: string; onChangeDay: (nextDay: string) => void }>): React.JSX.Element {
  const shiftDay = (delta: number): void => {
    onChangeDay(dayjs(day).add(delta, 'day').format('YYYY-MM-DD'));
  };
  return (
    <Group gap="xs">
      <Button
        variant="default"
        size="xs"
        onClick={() => {
          shiftDay(-1);
        }}
      >
        Previous day
      </Button>
      <Button
        variant="default"
        size="xs"
        onClick={() => {
          onChangeDay(dayjs().format('YYYY-MM-DD'));
        }}
      >
        Today
      </Button>
      <Button
        variant="default"
        size="xs"
        onClick={() => {
          shiftDay(1);
        }}
      >
        Next day
      </Button>
    </Group>
  );
}
