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
import { firstWorkingDay } from '../../api/workingDays';

export interface BookingForm {
  serviceId: number | null;
  setServiceId: (serviceId: number) => void;
  day: string;
  chooseDay: (day: string) => void;
  chosenStaffId: number | null;
  chooseStaff: (staffId: number) => void;
  slotStart: string | null;
  setSlotStart: (start: string) => void;
  services: UseQueryResult<Service[]>;
  staffOptions: UseQueryResult<StaffOption[]>;
  slots: UseQueryResult<Slot[]>;
  booking: UseMutationResult<Appointment, Error, BookingRequest>;
}

function defaultStaffId(options: StaffOption[] | undefined): number | null {
  const recommended = options?.find((staff) => staff.isRecommended);
  return recommended?.staffId ?? options?.[0]?.staffId ?? null;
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

/** State and data for the booking screen (UC-3). */
export function useBookingForm(): BookingForm {
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [day, setDay] = useState(firstWorkingDay);
  const [staffId, setStaffId] = useState<number | null>(null);
  const [slotStart, setSlotStart] = useState<string | null>(null);

  const services = useQuery({
    queryKey: ['services', DEFAULT_ORGANIZATION_ID],
    queryFn: () => listServices(DEFAULT_ORGANIZATION_ID),
  });
  const serviceId = selectedServiceId ?? services.data?.[0]?.serviceId ?? null;
  const staffOptions = useQuery({
    queryKey: ['staff-options', serviceId, day],
    queryFn: () => listStaffOptions(serviceId ?? 0, day),
    enabled: serviceId !== null,
  });
  const chosenStaffId = staffId ?? defaultStaffId(staffOptions.data);
  const slots = useQuery({
    queryKey: ['slots', chosenStaffId, serviceId, day],
    queryFn: () => listSlots(chosenStaffId ?? 0, serviceId ?? 0, day),
    enabled: chosenStaffId !== null && serviceId !== null,
  });
  const booking = useBookingMutation(() => {
    setSlotStart(null);
  });

  return {
    serviceId,
    setServiceId: (nextServiceId) => {
      setSelectedServiceId(nextServiceId);
      setStaffId(null);
      setSlotStart(null);
    },
    day,
    chooseDay: (nextDay) => {
      setDay(nextDay);
      setSlotStart(null);
    },
    chosenStaffId,
    chooseStaff: (nextStaffId) => {
      setStaffId(nextStaffId);
      setSlotStart(null);
    },
    slotStart,
    setSlotStart,
    services,
    staffOptions,
    slots,
    booking,
  };
}
