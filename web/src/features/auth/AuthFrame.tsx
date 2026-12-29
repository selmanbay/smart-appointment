import { Box, Center, Flex, Group, Skeleton, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { listServices } from '../../api/catalogApi';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import { getOrganization } from '../../api/organizationsApi';
import { ColorSchemeSwitch } from '../../components/color-scheme/ColorSchemeSwitch';
import { formatMinutes } from '../../components/format';
import { Rows } from '../../components/layout/Rows';
import { OrganizationLogo } from '../../components/organization-logo/OrganizationLogo';

const PRODUCT_NAME = 'Smart Appointment';

/** Signed-out pages: what the product does and what can be booked, by the form. */
export function AuthFrame({ children }: Readonly<{ children: ReactNode }>): React.JSX.Element {
  return (
    <Flex mih="100vh" direction={{ base: 'column', md: 'row' }}>
      <Box pos="absolute" top={20} right={{ base: 16, md: 32 }} style={{ zIndex: 1 }}>
        <ColorSchemeSwitch />
      </Box>
      <Center bg="gray.0" w={{ base: '100%', md: '50%' }} px={{ base: 'md', md: 48 }} py={32}>
        <Introduction />
      </Center>
      <Center flex={{ base: '1 0 auto', md: 1 }} px="md" py={{ base: 'lg', md: 'xl' }}>
        <Box w={380} maw="100%">
          {children}
        </Box>
      </Center>
    </Flex>
  );
}

function Introduction(): React.JSX.Element {
  return (
    <Stack gap={32} w={440} maw="100%">
      <OrganizationIdentity />
      <Stack gap="xs">
        <Text
          component="p"
          fz={{ base: 24, md: 32 }}
          fw={600}
          lh={1.15}
          lts="-0.02em"
          style={{ textWrap: 'balance' }}
        >
          Book the appointment with the shortest wait
        </Text>
        <Text c="dimmed" style={{ textWrap: 'pretty' }}>
          Compare the estimated wait of each staff member before you book.
        </Text>
      </Stack>
      <BookableServices />
    </Stack>
  );
}

function BookableServices(): React.JSX.Element | null {
  const { data: services = [] } = useQuery({
    queryKey: ['services', DEFAULT_ORGANIZATION_ID],
    queryFn: () => listServices(DEFAULT_ORGANIZATION_ID),
  });
  if (services.length === 0) {
    return null;
  }
  return (
    <Box visibleFrom="md">
      <Text size="sm" c="dimmed" mb={4}>
        Services
      </Text>
      <Rows isCompact>
        {services.map((service) => (
          <Group key={service.serviceId} justify="space-between" wrap="nowrap">
            <Text fw={600}>{service.name}</Text>
            <Text>{formatMinutes(service.durationMinutes)}</Text>
          </Group>
        ))}
      </Rows>
    </Box>
  );
}

function OrganizationIdentity(): React.JSX.Element {
  const { data: organization, isPending } = useQuery({
    queryKey: ['organization', DEFAULT_ORGANIZATION_ID],
    queryFn: () => getOrganization(DEFAULT_ORGANIZATION_ID),
  });
  if (isPending) {
    return <Skeleton h={44} aria-label="Loading organization" />;
  }
  const address = organization?.address ?? null;
  return (
    <Group gap="md" wrap="nowrap" pr={{ base: 64, md: 0 }}>
      <OrganizationLogo logoUrl={organization?.logoUrl} size={48} />
      <Stack gap={2}>
        <Text fw={600} lh={1.3}>
          {organization?.name ?? PRODUCT_NAME}
        </Text>
        {address !== null && (
          <Text component="address" fs="normal" size="sm" c="dimmed" lh={1.5}>
            {address}
          </Text>
        )}
      </Stack>
    </Group>
  );
}
