import { Collapse, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { Service, Slot, StaffOption } from '../../api/types';
import { formatDay, formatTime, formatTimeRange } from '../../components/format';
import { Columns } from '../../components/layout/Columns';
import { Page } from '../../components/layout/Page';
import { Panel } from '../../components/layout/Panel';
import { Section } from '../../components/layout/Section';
import { BookingStep } from './BookingStep';
import { BookingSummary } from './BookingSummary';
import { DayPicker } from './DayPicker';
import { ServiceInfoModal } from './ServiceInfoModal';
import { ServicePicker } from './ServicePicker';
import { SlotGrid } from './SlotGrid';
import { StaffPicker } from './StaffPicker';
import { useBookingForm, type BookingForm } from './useBookingForm';

function formatChosenSlot(slot: Slot | undefined, slotStart: string | null): string | null {
  if (slot !== undefined) {
    return formatTimeRange(slot.start, slot.end);
  }
  return slotStart === null ? null : formatTime(slotStart);
}

function scheduleSummary(
  staff: StaffOption | undefined,
  slot: Slot | undefined,
  slotStart: string | null,
): string | undefined {
  if (staff === undefined) {
    return undefined;
  }
  const timePart = formatChosenSlot(slot, slotStart);
  return timePart === null ? staff.fullName : `${staff.fullName} · ${timePart}`;
}

/** UC-3 Book Appointment: 1. Service -> 2. Date -> 3. Staff & Time (side-by-side) -> Confirm. */
export function BookAppointmentPage(): React.JSX.Element {
  const form = useBookingForm();
  const navigate = useNavigate();
  const [inspectedService, setInspectedService] = useState<Service | null>(null);
  const service = form.services.data?.find((option) => option.serviceId === form.serviceId);
  const staff = form.staffOptions.data?.find((option) => option.staffId === form.chosenStaffId);
  const slot = form.slots.data?.find((option) => option.start === form.slotStart);

  const confirm = (): void => {
    confirmBooking(form, () => {
      void navigate('/appointments');
    });
  };

  return (
    <Page title="Book appointment" subtitle="Choose a service, a date, and a staff time slot.">
      <Stack gap="md">
        <ServiceAndDateSteps form={form} service={service} onInspect={setInspectedService} />
        <StaffAndTimeStep form={form} service={service} staff={staff} slot={slot} />
        <Collapse expanded={form.slotStart !== null} transitionDuration={240}>
          <BookingSummary
            slotStart={form.slotStart}
            serviceName={service?.name}
            staffName={staff?.fullName}
            isSaving={form.booking.isPending}
            onConfirm={confirm}
          />
        </Collapse>
      </Stack>
      <ServiceInfoModal
        service={inspectedService}
        onClose={() => {
          setInspectedService(null);
        }}
        onSelect={form.chooseService}
      />
    </Page>
  );
}

function ServiceAndDateSteps({
  form,
  service,
  onInspect,
}: Readonly<{
  form: BookingForm;
  service: Service | undefined;
  onInspect: (service: Service) => void;
}>): React.JSX.Element {
  const serviceSummary =
    service === undefined ? undefined : `${service.name} · ${String(service.durationMinutes)} min`;
  return (
    <>
      <BookingStep
        stepNumber={1}
        title="Service"
        summary={serviceSummary}
        isOpen={form.activeStep === 'service'}
        isCompleted={service !== undefined}
        canOpen
        onOpen={() => {
          form.setActiveStep('service');
        }}
      >
        <ServicePicker
          services={form.services.data ?? []}
          value={form.serviceId}
          onChange={form.chooseService}
          onInspect={onInspect}
        />
      </BookingStep>
      <BookingStep
        stepNumber={2}
        title="Date"
        summary={form.day === null ? undefined : formatDay(form.day)}
        isOpen={form.activeStep === 'date'}
        isCompleted={form.day !== null}
        canOpen={service !== undefined}
        onOpen={() => {
          form.setActiveStep('date');
        }}
      >
        <DayPicker value={form.day} onChange={form.chooseDay} />
      </BookingStep>
    </>
  );
}

function SlotPanel({
  form,
  staff,
  timeAside,
}: Readonly<{
  form: BookingForm;
  staff: StaffOption | undefined;
  timeAside: string | undefined;
}>): React.JSX.Element {
  return (
    <Section title={staff === undefined ? 'Available times' : staff.fullName} aside={timeAside}>
      {staff === undefined ? (
        <Panel>
          <Text size="sm" c="dimmed">
            Select a staff member on the left to view their free time slots for this day.
          </Text>
        </Panel>
      ) : (
        <SlotGrid
          slots={form.slots.data ?? []}
          selectedStart={form.slotStart}
          onSelect={form.chooseSlot}
          onClear={form.clearSlot}
        />
      )}
    </Section>
  );
}

function StaffAndTimeStep({
  form,
  service,
  staff,
  slot,
}: Readonly<{
  form: BookingForm;
  service: Service | undefined;
  staff: StaffOption | undefined;
  slot: Slot | undefined;
}>): React.JSX.Element {
  const timeAside =
    service === undefined ? undefined : `${String(service.durationMinutes)}-minute sessions`;

  return (
    <BookingStep
      stepNumber={3}
      title="Staff and time"
      aside="Pick a staff member to view available slots · double-click to clear"
      summary={scheduleSummary(staff, slot, form.slotStart)}
      isOpen={form.activeStep === 'schedule'}
      isCompleted={form.slotStart !== null}
      canOpen={service !== undefined && form.day !== null}
      onOpen={() => {
        form.setActiveStep('schedule');
      }}
    >
      <Columns>
        <Section title="Staff" aside="Sorted by estimated wait">
          <StaffPicker
            staffOptions={form.staffOptions.data ?? []}
            value={form.chosenStaffId}
            onChange={form.chooseStaff}
            onClear={form.clearStaff}
          />
        </Section>
        <SlotPanel form={form} staff={staff} timeAside={timeAside} />
      </Columns>
    </BookingStep>
  );
}

function confirmBooking(form: BookingForm, onBooked: () => void): void {
  if (form.serviceId === null || form.chosenStaffId === null || form.slotStart === null) {
    return;
  }
  const request = { serviceId: form.serviceId, staffId: form.chosenStaffId, start: form.slotStart };
  form.booking.mutate(request, {
    onSuccess: () => {
      notifications.show({
        title: 'Appointment booked',
        message: 'A confirmation e-mail is on its way.',
      });
      onBooked();
    },
    onError: (error) => {
      notifications.show({
        color: 'red',
        title: 'Could not book appointment',
        message: error.message,
      });
    },
  });
}
