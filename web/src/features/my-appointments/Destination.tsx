import { useQuery } from '@tanstack/react-query';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import { getOrganization } from '../../api/organizationsApi';
import { LabeledValue } from '../../components/LabeledValue';

/** Where to go for the appointment; nothing until the organization has an address. */
export function Destination(): React.JSX.Element | null {
  const { data: organization } = useQuery({
    queryKey: ['organization', DEFAULT_ORGANIZATION_ID],
    queryFn: () => getOrganization(DEFAULT_ORGANIZATION_ID),
  });
  const address = organization?.address ?? null;
  return address === null ? null : <LabeledValue label="Address" value={address} />;
}
