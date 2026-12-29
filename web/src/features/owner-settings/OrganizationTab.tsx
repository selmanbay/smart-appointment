import { Button, Skeleton, Stack } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type SyntheticEvent } from 'react';
import { getOrganization, updateOrganization } from '../../api/organizationsApi';
import { LogoField } from '../../components/organization-logo/LogoField';
import { isPictureAddressValid } from '../../components/picture-address/pictureAddress';

/** UC-13: the owner sets the logo that stands next to the organization's name. */
export function OrganizationTab({
  organizationId,
}: Readonly<{ organizationId: number }>): React.JSX.Element {
  const { data: organization } = useQuery({
    queryKey: ['organization', organizationId],
    queryFn: () => getOrganization(organizationId),
  });
  if (organization === undefined) {
    return <Skeleton h={120} aria-label="Loading organization" />;
  }
  const logoUrl = organization.logoUrl ?? '';
  return <LogoForm key={logoUrl} organizationId={organizationId} savedLogoUrl={logoUrl} />;
}

function LogoForm({
  organizationId,
  savedLogoUrl,
}: Readonly<{ organizationId: number; savedLogoUrl: string }>): React.JSX.Element {
  const queryClient = useQueryClient();
  const [logoUrl, setLogoUrl] = useState(savedLogoUrl);
  const saveMutation = useMutation({
    mutationFn: () => updateOrganization(organizationId, { logoUrl }),
    onSuccess: async (saved) => {
      notifications.show({ title: 'Logo saved', message: saved.name });
      await queryClient.invalidateQueries({ queryKey: ['organization', organizationId] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not save', message: error.message });
    },
  });
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    saveMutation.mutate();
  };
  return (
    <form onSubmit={handleSubmit}>
      <Stack maw={520}>
        <LogoField logoUrl={logoUrl} onChange={setLogoUrl} />
        <Button
          type="submit"
          disabled={logoUrl === savedLogoUrl || !isPictureAddressValid(logoUrl)}
          loading={saveMutation.isPending}
          style={{ alignSelf: 'flex-end' }}
        >
          Save
        </Button>
      </Stack>
    </form>
  );
}
