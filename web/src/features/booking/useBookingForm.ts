import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useState } from 'react';
import {
  bookAppointment,
  listServices,
  listSlots,
  listStaffOptions,
} from '../../api/appointmentsApi';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import type { Appointment, BookingRequest, Service, Slot, StaffOption } from '../../api/types';

export type BookingStepId = 'service' | 'date' | 'schedule' | 'summary';

export interface BookingForm {
  activeStep: BookingStepId;
  setActiveStep: (step: BookingStepId) => void;
  serviceId: number | null;
  chooseService: (serviceId: number) => void;
  day: string | null;
  chooseDay: (day: string) => void;
  chosenStaffId: number | null;
  chooseStaff: (staffId: number) => void;
  clearStaff: () => void;
  slotStart: string | null;
  chooseSlot: (start: string) => void;
  clearSlot: () => void;
  services: UseQueryResult<Service[]>;
  staffOptions: UseQueryResult<StaffOption[]>;
  slots: UseQueryResult<Slot[]>;
  booking: UseMutationResult<Appointment, Error, BookingRequest>;
}

function useBookingMutation(
  onConflict: () => void,
): UseMutationResult<Appointment, Error, BookingRequest> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bookAppointment,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['appointments'] });
      await queryClient.invalidateQueries({ queryKey: ['slots'] });
    },
    onError: async () => {
      onConflict();
      await queryClient.invalidateQueries({ queryKey: ['slots'] });
      await queryClient.invalidateQueries({ queryKey: ['staff-options'] });
    },
  });
}

function useBookingQueries(serviceId: number | null, day: string | null, staffId: number | null) {
  const services = useQuery({
    queryKey: ['services', DEFAULT_ORGANIZATION_ID],
    queryFn: () => listServices(DEFAULT_ORGANIZATION_ID),
  });
  const staffOptions = useQuery({
    queryKey: ['staff-options', serviceId, day],
    queryFn: () => listStaffOptions(serviceId ?? 0, day ?? ''),
    enabled: serviceId !== null && day !== null,
  });
  const slots = useQuery({
    queryKey: ['slots', staffId, serviceId, day],
    queryFn: () => listSlots(staffId ?? 0, serviceId ?? 0, day ?? ''),
    enabled: staffId !== null && serviceId !== null && day !== null,
  });
  return { services, staffOptions, slots };
}

function useBookingSelection() {
  const [activeStep, setActiveStep] = useState<BookingStepId>('service');
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [chosenStaffId, setChosenStaffId] = useState<number | null>(null);
  const [slotStart, setSlotStart] = useState<string | null>(null);

  return {
    activeStep,
    setActiveStep,
    serviceId,
    day,
    chosenStaffId,
    slotStart,
    chooseService: (nextServiceId: number) => {
      setServiceId(nextServiceId);
      setChosenStaffId(null);
      setSlotStart(null);
      setActiveStep('date');
    },
    chooseDay: (nextDay: string) => {
      setDay(nextDay);
      setChosenStaffId(null);
      setSlotStart(null);
      setActiveStep('schedule');
    },
    chooseStaff: (nextStaffId: number) => {
      setChosenStaffId(nextStaffId);
      setSlotStart(null);
    },
    clearStaff: () => {
      setChosenStaffId(null);
      setSlotStart(null);
    },
    chooseSlot: (nextStart: string) => {
      setSlotStart(nextStart);
      setActiveStep('summary');
    },
    clearSlot: () => {
      setSlotStart(null);
      setActiveStep('schedule');
    },
  };
}

/** Progressive booking sequence: Service -> Date -> Staff & Time (side-by-side) -> Confirm. */
export function useBookingForm(): BookingForm {
  const selection = useBookingSelection();
  const queries = useBookingQueries(selection.serviceId, selection.day, selection.chosenStaffId);
  const booking = useBookingMutation(selection.clearSlot);
  return { ...selection, ...queries, booking };
}
