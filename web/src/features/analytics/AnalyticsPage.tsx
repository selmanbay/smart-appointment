import { SegmentedControl, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useState } from 'react';
import { getAnalytics } from '../../api/analyticsApi';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import { formatDay } from '../../components/format';
import { Page } from '../../components/layout/Page';
import { Section } from '../../components/layout/Section';
import { useSession } from '../../components/session/SessionContext';
import { DurationSuggestions } from './DurationSuggestions';
import { FigureGrid } from './FigureGrid';
import { RecentFeedback } from './RecentFeedback';
import { StaffWorkloadTable } from './StaffWorkloadTable';

const PERIODS = [
  { label: 'Last 7 days', value: '7' },
  { label: 'Last 14 days', value: '14' },
  { label: 'Last 30 days', value: '30' },
];

/** UC-15 (F10): workload, waiting time, cancellations, no-shows and ratings for a period. */
export function AnalyticsPage(): React.JSX.Element {
  const { account } = useSession();
  const organizationId = account?.organizationId ?? DEFAULT_ORGANIZATION_ID;
  const [days, setDays] = useState('14');
  const to = dayjs().format('YYYY-MM-DD');
  const from = dayjs()
    .subtract(Number(days) - 1, 'day')
    .format('YYYY-MM-DD');
  const analytics = useQuery({
    queryKey: ['analytics', organizationId, from, to],
    queryFn: () => getAnalytics(from, to, organizationId),
  });

  return (
    <Page
      title="Analytics"
      subtitle={`${formatDay(from)} – ${formatDay(to)}`}
      actions={
        <SegmentedControl data={PERIODS} value={days} onChange={setDays} aria-label="Period" />
      }
    >
      <DurationSuggestions organizationId={organizationId} />
      {analytics.isError && (
        <Text c="red">The figures could not be loaded. Try again in a moment.</Text>
      )}
      {analytics.data !== undefined && (
        <>
          <FigureGrid total={analytics.data.total} />
          <Section title="Staff">
            <StaffWorkloadTable staff={analytics.data.byStaff} />
          </Section>
        </>
      )}
      <Section title="Recent feedback">
        <RecentFeedback organizationId={organizationId} />
      </Section>
    </Page>
  );
}
