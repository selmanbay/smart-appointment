import { Divider, Group, Rating, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { listFeedback } from '../../api/feedbackApi';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import { formatDay } from '../../components/format';

const SHOWN = 5;

/** UC-15: the latest customer ratings, newest first. */
export function RecentFeedback({
  organizationId = DEFAULT_ORGANIZATION_ID,
}: Readonly<{ organizationId?: number }>): React.JSX.Element {
  const feedback = useQuery({
    queryKey: ['feedback', organizationId],
    queryFn: () => listFeedback(organizationId),
  });
  const latest = (feedback.data ?? []).slice(0, SHOWN);
  if (latest.length === 0) {
    return <Text c="dimmed">No ratings yet. Customers can rate completed appointments.</Text>;
  }
  return (
    <Stack gap="sm">
      {latest.map((rating, index) => (
        <Stack key={rating.feedbackId} gap="sm">
          {index > 0 && <Divider />}
          <Stack gap="xs">
            <Group justify="space-between" wrap="wrap">
              <Text fw={600}>
                {rating.serviceName} with {rating.staffName}
              </Text>
              <Rating value={rating.rating} readOnly aria-label={`${String(rating.rating)} of 5`} />
            </Group>
            {rating.comment !== null && <Text size="sm">{rating.comment}</Text>}
            <Text size="xs" c="dimmed">
              {formatDay(rating.createdAt)}
            </Text>
          </Stack>
        </Stack>
      ))}
    </Stack>
  );
}
