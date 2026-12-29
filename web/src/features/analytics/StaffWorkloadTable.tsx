import { Group, Progress, Table, Text } from '@mantine/core';
import type { StaffAnalytics } from '../../api/types';
import {
  formatMeanMinutes,
  formatPercent,
  formatRate,
  formatRating,
} from '../../components/format';

const NONE = '–';

function OccupancyCell({ occupancy }: Readonly<{ occupancy: number | null }>): React.JSX.Element {
  if (occupancy === null) {
    return <Text size="sm">{NONE}</Text>;
  }
  return (
    <Group gap="sm" wrap="nowrap">
      <Progress value={occupancy * 100} w={96} size="sm" radius="xl" aria-label="Occupancy" />
      <Text size="sm">{formatPercent(occupancy)}</Text>
    </Group>
  );
}

function StaffWorkloadRow({ member }: Readonly<{ member: StaffAnalytics }>): React.JSX.Element {
  return (
    <Table.Tr>
      <Table.Td fw={500}>{member.fullName}</Table.Td>
      <Table.Td ta="right">{member.booked}</Table.Td>
      <Table.Td ta="right">{member.completed}</Table.Td>
      <Table.Td ta="right">{member.cancelled}</Table.Td>
      <Table.Td ta="right">{member.noShows}</Table.Td>
      <Table.Td ta="right">
        {member.meanWaitMinutes === null ? NONE : formatMeanMinutes(member.meanWaitMinutes)}
      </Table.Td>
      <Table.Td ta="right">
        {member.arrivalsPerHour === null ? NONE : formatRate(member.arrivalsPerHour)}
      </Table.Td>
      <Table.Td ta="right">
        {member.servicesPerHour === null ? NONE : formatRate(member.servicesPerHour)}
      </Table.Td>
      <Table.Td>
        <OccupancyCell occupancy={member.occupancy} />
      </Table.Td>
      <Table.Td ta="right">
        {member.meanRating === null ? NONE : formatRating(member.meanRating)}
      </Table.Td>
    </Table.Tr>
  );
}

/** UC-15: the same figures per staff member, so the owner can compare workloads (F10). */
export function StaffWorkloadTable({
  staff,
}: Readonly<{ staff: StaffAnalytics[] }>): React.JSX.Element {
  return (
    <Table.ScrollContainer minWidth={920}>
      <Table verticalSpacing="md" horizontalSpacing="md">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Staff member</Table.Th>
            <Table.Th ta="right">Booked</Table.Th>
            <Table.Th ta="right">Completed</Table.Th>
            <Table.Th ta="right">Cancelled</Table.Th>
            <Table.Th ta="right">No-shows</Table.Th>
            <Table.Th ta="right">Mean wait</Table.Th>
            <Table.Th ta="right">Arrivals per hour</Table.Th>
            <Table.Th ta="right">Served per hour</Table.Th>
            <Table.Th>Occupancy</Table.Th>
            <Table.Th ta="right">Rating</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {staff.map((member) => (
            <StaffWorkloadRow key={member.staffId} member={member} />
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
