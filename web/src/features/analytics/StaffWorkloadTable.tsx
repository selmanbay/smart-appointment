import { Group, Progress, Table, Text } from '@mantine/core';
import type { StaffAnalytics } from '../../api/types';
import { formatMeanMinutes, formatPercent, formatRating } from '../../components/format';

const NONE = '–';

function OccupancyCell({ occupancy }: Readonly<{ occupancy: number | null }>): React.JSX.Element {
  if (occupancy === null) {
    return <Text size="sm">{NONE}</Text>;
  }
  return (
    <Group gap="sm" wrap="nowrap">
      <Progress value={occupancy * 100} w={96} aria-label="Occupancy" />
      <Text size="sm">{formatPercent(occupancy)}</Text>
    </Group>
  );
}

/** UC-15: the same figures per staff member, so the owner can compare workloads (F10). */
export function StaffWorkloadTable({
  staff,
}: Readonly<{ staff: StaffAnalytics[] }>): React.JSX.Element {
  return (
    <Table.ScrollContainer minWidth={720}>
      <Table verticalSpacing="sm">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Staff member</Table.Th>
            <Table.Th>Booked</Table.Th>
            <Table.Th>Completed</Table.Th>
            <Table.Th>Cancelled</Table.Th>
            <Table.Th>No-shows</Table.Th>
            <Table.Th>Mean wait</Table.Th>
            <Table.Th>Occupancy</Table.Th>
            <Table.Th>Rating</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {staff.map((member) => (
            <Table.Tr key={member.staffId}>
              <Table.Td>{member.fullName}</Table.Td>
              <Table.Td>{member.booked}</Table.Td>
              <Table.Td>{member.completed}</Table.Td>
              <Table.Td>{member.cancelled}</Table.Td>
              <Table.Td>{member.noShows}</Table.Td>
              <Table.Td>
                {member.meanWaitMinutes === null ? NONE : formatMeanMinutes(member.meanWaitMinutes)}
              </Table.Td>
              <Table.Td>
                <OccupancyCell occupancy={member.occupancy} />
              </Table.Td>
              <Table.Td>
                {member.meanRating === null ? NONE : formatRating(member.meanRating)}
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
