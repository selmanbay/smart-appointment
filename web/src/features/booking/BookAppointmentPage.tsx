import { Stack } from '@mantine/core';
import type { Service, Slot, StaffOption } from '../../api/types';
import { formatDay, formatMinutes, formatTimeRange } from '../../components/format';
import { Page } from '../../components/layout/Page';
import { DayPicker } from '../../components/schedule/DayPicker';
import { DayTimes } from '../../components/schedule/DayTimes';
import { ChoiceStep } from '../../components/steps/ChoiceStep';
import { ConfirmStep } from './ConfirmStep';
import { ServiceStep } from './ServiceStep';
import { StaffPicker } from './StaffPicker';
import { useBookingForm, type BookingForm } from './useBookingForm';

function describeService(service: Service | null): string | null {
  return service && `${service.name}, ${formatMinutes(service.durationMinutes)}`;
}

function describeStaff(staff: StaffOption | null): string | null {
  return staff && [staff.fullName, staff.title].filter((part) => part !== '').join(', ');
}

function describeTime(slot: Slot | null): string | null {
  return slot && `${formatDay(slot.start)}, ${formatTimeRange(slot.start, slot.end)}`;
}

/** UC-3 Book Appointment: one open question at a time; a later one appears once it is answered. */
export function BookAppointmentPage(): React.JSX.Element {
  const form = useBookingForm();
  const { service, staff } = form.choice;
  return (
    <Page title="Book appointment" isNarrow>
      <Stack gap="sm">
        <ChoiceStep
          stepNumber={1}
          title="Service"
          choice={describeService(service)}
          onChange={form.reopenService}
        >
          <ServiceStep services={form.services} onSelect={form.chooseService} />
        </ChoiceStep>
        {service !== null && (
          <ChoiceStep
            stepNumber={2}
            title="Staff"
            choice={describeStaff(staff)}
            onChange={form.reopenStaff}
          >
            <StaffPicker
              serviceId={service.serviceId}
              bookingWindow={form.bookingWindow}
              onSelect={form.chooseStaff}
            />
          </ChoiceStep>
        )}
        {service !== null && staff !== null && (
          <TimeAndConfirmation form={form} service={service} staff={staff} />
        )}
      </Stack>
    </Page>
  );
}

function TimeAndConfirmation({
  form,
  service: { serviceId },
  staff: { staffId },
}: Readonly<{ form: BookingForm; service: Service; staff: StaffOption }>): React.JSX.Element {
  const { slot } = form.choice;
  return (
    <>
      <ChoiceStep
        stepNumber={3}
        title="Date and time"
        choice={describeTime(slot)}
        onChange={form.reopenTime}
      >
        <DayPicker value={form.day} bookingWindow={form.bookingWindow} onChange={form.chooseDay} />
        <DayTimes
          serviceId={serviceId}
          staffId={staffId}
          day={form.day}
          onSelect={form.chooseSlot}
        />
      </ChoiceStep>
      {slot !== null && (
        <ChoiceStep stepNumber={4} title="Confirm" choice={null}>
          <ConfirmStep
            form={form}
            request={{ serviceId, staffId, start: slot.start }}
            slot={slot}
          />
        </ChoiceStep>
      )}
    </>
  );
}
