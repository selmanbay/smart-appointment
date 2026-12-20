import {
  Alert,
  Anchor,
  Button,
  Center,
  Container,
  Divider,
  Group,
  Paper,
  PasswordInput,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { IconCalendarCheck, IconClock, IconUsers } from '@tabler/icons-react';
import { useMutation } from '@tanstack/react-query';
import { useState, type SyntheticEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { login } from '../../api/authApi';
import type { Account } from '../../api/types';
import { useSession } from '../../components/session/SessionContext';

const HOME_BY_ROLE: Record<Account['role'], string> = {
  CUSTOMER: '/book',
  STAFF: '/agenda',
  ORGANIZATION_OWNER: '/analytics',
  SYSTEM_ADMIN: '/admin/organizations',
};

interface DemoUser {
  readonly label: string;
  readonly role: string;
  readonly email: string;
  readonly password: string;
}

/** Fake passwords of the local demo data (backend db/seed/R__demo_data.sql). */
const NAMED_DEMO_PASSWORD = 'demo-password-2026';
const SIMPLE_DEMO_PASSWORD = '123456';

const NAMED_DEMO_USERS: readonly DemoUser[] = [
  { label: 'Alex Morgan', role: 'Customer', email: 'alex.morgan@example.com' },
  { label: 'Maya Chen', role: 'Staff', email: 'maya.chen@example.com' },
  { label: 'Hannah Reid', role: 'Organization owner', email: 'hannah.reid@example.com' },
  { label: 'System Admin', role: 'System admin', email: 'admin@example.com' },
].map((demo) => ({ ...demo, password: NAMED_DEMO_PASSWORD }));

/** One account per role with short logins; they start without appointments. */
const SIMPLE_DEMO_USERS: readonly DemoUser[] = [
  { label: 'customer@example.com', role: 'Customer', email: 'customer@example.com' },
  { label: 'staff@example.com', role: 'Staff', email: 'staff@example.com' },
  { label: 'owner@example.com', role: 'Organization owner', email: 'owner@example.com' },
  { label: 'admin2@example.com', role: 'System admin', email: 'admin2@example.com' },
].map((demo) => ({ ...demo, password: SIMPLE_DEMO_PASSWORD }));

const HIGHLIGHTS = [
  {
    icon: <IconClock size={18} />,
    title: 'Estimated waiting times',
    detail: 'See projected wait times and ranked staff recommendations before booking.',
  },
  {
    icon: <IconCalendarCheck size={18} />,
    title: 'Online rescheduling and cancellation',
    detail: 'Move or cancel bookings within service rules with automatic e-mail notices.',
  },
  {
    icon: <IconUsers size={18} />,
    title: 'Team schedules and workload',
    detail: 'Track daily agendas, working hours, occupancy and customer feedback.',
  },
];

function useSignInMutation() {
  const { signIn } = useSession();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: login,
    onSuccess: (response) => {
      signIn(response.account);
      void navigate(HOME_BY_ROLE[response.account.role]);
    },
  });
}

/** UC-2: e-mail and password sign-in backed by POST /api/v1/auth/login (ADR-0015). */
export function SignInPage(): React.JSX.Element {
  return (
    <Center mih="100vh" bg="gray.0" p="md">
      <Container size={960} w="100%" px={0}>
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl" verticalSpacing="xl">
          <LandingOverview />
          <SignInCard />
        </SimpleGrid>
      </Container>
    </Center>
  );
}

function SignInCard(): React.JSX.Element {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signInMutation = useSignInMutation();
  const signInWithDemo = (demo: DemoUser): void => {
    setEmail(demo.email);
    setPassword(demo.password);
    signInMutation.mutate({ email: demo.email, password: demo.password });
  };

  return (
    <Paper withBorder p="xl">
      <Stack gap="lg">
        <Stack gap={4}>
          <Title order={2}>Sign in</Title>
          <Text size="sm" c="dimmed">
            Enter your e-mail and password to continue.
          </Text>
        </Stack>
        {signInMutation.isError && (
          <Alert color="red" title="Sign-in failed">
            {signInMutation.error.message}
          </Alert>
        )}
        <SignInForm
          email={email}
          password={password}
          isPending={signInMutation.isPending}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onSubmit={() => {
            signInMutation.mutate({ email: email.trim(), password });
          }}
        />
        <Text size="sm" c="dimmed" ta="center">
          New here?{' '}
          <Anchor component={Link} to="/register">
            Create a customer account
          </Anchor>
        </Text>
        <DemoAccounts isLoading={signInMutation.isPending} onChoose={signInWithDemo} />
      </Stack>
    </Paper>
  );
}

function LandingOverview(): React.JSX.Element {
  return (
    <Stack justify="center" gap="lg" py="md">
      <Stack gap="xs">
        <Text size="xs" fw={600} c="accent.7" tt="uppercase">
          Smart Appointment
        </Text>
        <Title order={1}>Appointment scheduling with transparent waiting times</Title>
        <Text c="dimmed">
          Book services, follow daily staff agendas and manage organization schedules in one place.
        </Text>
      </Stack>
      <Stack gap="md">
        {HIGHLIGHTS.map((highlight) => (
          <Group key={highlight.title} align="flex-start" wrap="nowrap" gap="sm">
            <ThemeIcon variant="light" color="accent" size="md" radius="sm">
              {highlight.icon}
            </ThemeIcon>
            <Stack gap={2}>
              <Text size="sm" fw={600}>
                {highlight.title}
              </Text>
              <Text size="xs" c="dimmed">
                {highlight.detail}
              </Text>
            </Stack>
          </Group>
        ))}
      </Stack>
    </Stack>
  );
}

function SignInForm({
  email,
  password,
  isPending,
  onEmailChange,
  onPasswordChange,
  onSubmit,
}: Readonly<{
  email: string;
  password: string;
  isPending: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
}>): React.JSX.Element {
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="sm">
        <TextInput
          label="E-mail"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => {
            onEmailChange(event.currentTarget.value);
          }}
        />
        <PasswordInput
          label="Password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            onPasswordChange(event.currentTarget.value);
          }}
        />
        <Button type="submit" fullWidth loading={isPending} mt="xs">
          Sign in
        </Button>
      </Stack>
    </form>
  );
}

/** Both groups of local demo accounts; a click signs in with that account. */
function DemoAccounts({
  isLoading,
  onChoose,
}: Readonly<{
  isLoading: boolean;
  onChoose: (demo: DemoUser) => void;
}>): React.JSX.Element {
  return (
    <>
      <DemoAccountButtons
        title="Local demo accounts"
        users={NAMED_DEMO_USERS}
        isLoading={isLoading}
        onChoose={onChoose}
      />
      <DemoAccountButtons
        title="Simple demo logins · password 123456"
        users={SIMPLE_DEMO_USERS}
        isLoading={isLoading}
        onChoose={onChoose}
      />
    </>
  );
}

function DemoAccountButtons({
  title,
  users,
  isLoading,
  onChoose,
}: Readonly<{
  title: string;
  users: readonly DemoUser[];
  isLoading: boolean;
  onChoose: (demo: DemoUser) => void;
}>): React.JSX.Element {
  return (
    <Stack gap="xs">
      <Divider label={title} labelPosition="center" />
      <Stack gap="xs">
        {users.map((demo) => (
          <Button
            key={demo.email}
            variant="default"
            size="sm"
            fullWidth
            justify="space-between"
            disabled={isLoading}
            onClick={() => {
              onChoose(demo);
            }}
            rightSection={
              <Text size="xs" c="dimmed">
                {demo.role}
              </Text>
            }
          >
            {demo.label}
          </Button>
        ))}
      </Stack>
    </Stack>
  );
}
