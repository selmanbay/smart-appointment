import { Tabs } from '@mantine/core';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import { Page } from '../../components/layout/Page';
import { useSession } from '../../components/session/SessionContext';
import { ScheduleRequestsTab } from './ScheduleRequestsTab';
import { ServicesTab } from './ServicesTab';
import { StaffTab } from './StaffTab';

/** UC-10, UC-11, UC-12: owner management of services, booking rules, staff and schedule requests. */
export function OwnerSettingsPage(): React.JSX.Element {
  const { account } = useSession();
  const organizationId = account?.organizationId ?? DEFAULT_ORGANIZATION_ID;

  return (
    <Page
      title="Organization settings"
      subtitle="Manage services, booking rules, staff and schedule change requests."
    >
      <Tabs defaultValue="services">
        <Tabs.List mb="lg">
          <Tabs.Tab value="services">Services</Tabs.Tab>
          <Tabs.Tab value="staff">Staff</Tabs.Tab>
          <Tabs.Tab value="requests">Schedule requests</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="services">
          <ServicesTab organizationId={organizationId} />
        </Tabs.Panel>
        <Tabs.Panel value="staff">
          <StaffTab organizationId={organizationId} />
        </Tabs.Panel>
        <Tabs.Panel value="requests">
          <ScheduleRequestsTab organizationId={organizationId} />
        </Tabs.Panel>
      </Tabs>
    </Page>
  );
}
