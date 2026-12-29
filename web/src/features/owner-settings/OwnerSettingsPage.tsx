import { Tabs } from '@mantine/core';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import { Page } from '../../components/layout/Page';
import { useSession } from '../../components/session/SessionContext';
import { OrganizationTab } from './OrganizationTab';
import { ScheduleRequestsTab } from './ScheduleRequestsTab';
import { ServicesTab } from './ServicesTab';
import { StaffTab } from './StaffTab';
import { WaitingEstimateTab } from './WaitingEstimateTab';

/** UC-10 to UC-13: owner management of services, booking rules, staff, schedule requests and logo. */
export function OwnerSettingsPage(): React.JSX.Element {
  const { account } = useSession();
  const organizationId = account?.organizationId ?? DEFAULT_ORGANIZATION_ID;

  return (
    <Page title="Organization settings">
      <Tabs defaultValue="services">
        <Tabs.List mb="lg">
          <Tabs.Tab value="services">Services</Tabs.Tab>
          <Tabs.Tab value="staff">Staff</Tabs.Tab>
          <Tabs.Tab value="waiting">Waiting times</Tabs.Tab>
          <Tabs.Tab value="requests">Requests</Tabs.Tab>
          <Tabs.Tab value="organization">Organization</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="services">
          <ServicesTab organizationId={organizationId} />
        </Tabs.Panel>
        <Tabs.Panel value="staff">
          <StaffTab organizationId={organizationId} />
        </Tabs.Panel>
        <Tabs.Panel value="waiting">
          <WaitingEstimateTab organizationId={organizationId} />
        </Tabs.Panel>
        <Tabs.Panel value="requests">
          <ScheduleRequestsTab organizationId={organizationId} />
        </Tabs.Panel>
        <Tabs.Panel value="organization">
          <OrganizationTab organizationId={organizationId} />
        </Tabs.Panel>
      </Tabs>
    </Page>
  );
}
