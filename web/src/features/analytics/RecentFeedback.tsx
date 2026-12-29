import { Rating, SimpleGrid, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { listFeedback } from '../../api/feedbackApi';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import type { Feedback } from '../../api/types';
import { formatDay } from '../../components/format';

const SHOWN = 6;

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
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing={48} verticalSpacing={36}>
      {latest.map((entry) => (
        <FeedbackEntry key={entry.feedbackId} entry={entry} />
      ))}
    </SimpleGrid>
  );
}

function FeedbackEntry({ entry }: Readonly<{ entry: Feedback }>): React.JSX.Element {
  return (
    <Stack gap="xs">
      <Rating value={entry.rating} readOnly aria-label={`${String(entry.rating)} of 5`} />
      {entry.comment !== null && <Text size="lg">{entry.comment}</Text>}
      <Text size="sm" c="dimmed">
        {entry.serviceName} with {entry.staffName}, {formatDay(entry.createdAt)}
      </Text>
    </Stack>
  );
}
