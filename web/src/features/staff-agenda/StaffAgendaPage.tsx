import { ActionIcon, Badge, Button, Group, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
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
  const subtitle = `${dayjs(agenda.day).format('dddd, D MMMM YYYY')} · ${account?.fullName ?? ''}`;

  return (
    <Page
      title="Daily agenda"
      subtitle={subtitle}
      actions={
        <AgendaDayControls
          day={agenda.day}
          hoursNote={hoursNote}
          isDayOff={agenda.workingHours === null}
          onChangeDay={agenda.setDay}
        />
      }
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
  hoursNote,
  isDayOff,
  onChangeDay,
}: Readonly<{
  day: string;
  hoursNote: string;
  isDayOff: boolean;
  onChangeDay: (nextDay: string) => void;
}>): React.JSX.Element {
  return (
    <Group gap="xs" wrap="wrap">
      <Badge color={isDayOff ? 'gray' : 'dark'} variant="light" size="lg">
        {hoursNote}
      </Badge>
      <AgendaDateSwitcher day={day} onChangeDay={onChangeDay} />
      <Button
        variant="default"
        size="sm"
        onClick={() => {
          onChangeDay(dayjs().format('YYYY-MM-DD'));
        }}
      >
        Today
      </Button>
    </Group>
  );
}

function AgendaDateSwitcher({
  day,
  onChangeDay,
}: Readonly<{ day: string; onChangeDay: (nextDay: string) => void }>): React.JSX.Element {
  const shiftDay = (delta: number): void => {
    onChangeDay(dayjs(day).add(delta, 'day').format('YYYY-MM-DD'));
  };
  return (
    <Group gap="xs" wrap="nowrap">
      <ActionIcon
        variant="default"
        size="lg"
        aria-label="Previous day"
        onClick={() => {
          shiftDay(-1);
        }}
      >
        <IconChevronLeft size={16} />
      </ActionIcon>
      <DatePickerInput
        aria-label="Select agenda date"
        leftSection={<IconCalendar size={15} />}
        valueFormat="ddd, D MMM"
        size="sm"
        w={150}
        value={day}
        onChange={(next) => {
          if (next !== null) {
            onChangeDay(next);
          }
        }}
      />
      <ActionIcon
        variant="default"
        size="lg"
        aria-label="Next day"
        onClick={() => {
          shiftDay(1);
        }}
      >
        <IconChevronRight size={16} />
      </ActionIcon>
    </Group>
  );
}
