import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
} from '@tanstack/react-query';
import { useState } from 'react';
import { bookAppointment, listServices } from '../../api/appointmentsApi';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import type { Appointment, BookingRequest, Service, Slot, StaffOption } from '../../api/types';
import { toDay } from '../../components/schedule/days';
import { useBookingWindow, type BookingWindow } from '../../components/schedule/useBookingWindow';

export interface BookingChoice {
  service: Service | null;
  staff: StaffOption | null;
  slot: Slot | null;
}

export interface BookingForm {
  services: Service[];
  choice: BookingChoice;
  /** The day in view in the date and time step. */
  day: string;
  chooseService: (serviceId: number) => void;
  chooseStaff: (staff: StaffOption) => void;
  chooseDay: (day: string) => void;
  chooseSlot: (slot: Slot) => void;
  reopenService: () => void;
  reopenStaff: () => void;
  reopenTime: () => void;
  bookingWindow: BookingWindow;
  booking: UseMutationResult<Appointment, Error, BookingRequest>;
}

function useServices(): Service[] {
  const { data: services = [] } = useQuery({
    queryKey: ['services', DEFAULT_ORGANIZATION_ID],
    queryFn: () => listServices(DEFAULT_ORGANIZATION_ID),
  });
  return services;
}

function useBookingMutation(): UseMutationResult<Appointment, Error, BookingRequest> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bookAppointment,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['appointments'] });
      await queryClient.invalidateQueries({ queryKey: ['slots'] });
    },
    onError: async () => {
      await queryClient.invalidateQueries({ queryKey: ['slots'] });
      await queryClient.invalidateQueries({ queryKey: ['staff-options'] });
    },
  });
}

/** The choices of one booking. Reopening a step drops its choice and every later one. */
export function useBookingForm(): BookingForm {
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [staff, setStaff] = useState<StaffOption | null>(null);
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const services = useServices();
  const bookingWindow = useBookingWindow(serviceId);

  const reopenTime = (): void => {
    setSlot(null);
  };
  const reopenStaff = (): void => {
    setStaff(null);
    setChosenDay(null);
    reopenTime();
  };

  return {
    services,
    choice: {
      service: services.find((candidate) => candidate.serviceId === serviceId) ?? null,
      staff,
      slot,
    },
    day: chosenDay ?? findNextFreeDay(staff) ?? bookingWindow.firstDay,
    chooseService: setServiceId,
    chooseStaff: setStaff,
    chooseDay: setChosenDay,
    chooseSlot: setSlot,
    reopenService: () => {
      setServiceId(null);
      reopenStaff();
    },
    reopenStaff,
    reopenTime,
    bookingWindow,
    booking: useBookingMutation(),
  };
}

function findNextFreeDay(staff: StaffOption | null): string | null {
  return staff === null || staff.nextFreeTime === '' ? null : toDay(staff.nextFreeTime);
}
