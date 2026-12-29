import { Button, Group, Stack, Text } from '@mantine/core';
import type { LoginRequest, Role } from '../../api/types';
import { ROLE_LABEL } from '../../components/session/roleLabels';

/** Fake password of the local demo data (backend db/seed/R__demo_data.sql). */
const DEMO_PASSWORD = 'demo-password-2026';

const DEMO_ACCOUNTS: readonly Readonly<{ role: Role; email: string }>[] = [
  { role: 'CUSTOMER', email: 'alex.morgan@example.com' },
  { role: 'STAFF', email: 'maya.chen@example.com' },
  { role: 'ORGANIZATION_OWNER', email: 'hannah.reid@example.com' },
  { role: 'SYSTEM_ADMIN', email: 'admin@example.com' },
];

/** One local demo account per role; a click signs in with that account. */
export function DemoAccounts({
  isDisabled,
  onChoose,
}: Readonly<{
  isDisabled: boolean;
  onChoose: (credentials: LoginRequest) => void;
}>): React.JSX.Element {
  return (
    <Stack gap="xs">
      <Text size="sm" c="dimmed">
        Demo accounts
      </Text>
      <Group gap="xs">
        {DEMO_ACCOUNTS.map(({ role, email }) => (
          <Button
            key={role}
            variant="default"
            size="xs"
            disabled={isDisabled}
            onClick={() => {
              onChoose({ email, password: DEMO_PASSWORD });
            }}
          >
            {ROLE_LABEL[role]}
          </Button>
        ))}
      </Group>
    </Stack>
  );
}
