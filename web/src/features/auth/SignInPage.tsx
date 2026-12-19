import {
  Alert,
  Anchor,
  Button,
  Center,
  Divider,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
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

const DEMO_PASSWORD = 'demo-password-2026';

const DEMO_USERS = [
  { label: 'Alex Morgan', role: 'Customer', email: 'alex.morgan@example.com' },
  { label: 'Maya Chen', role: 'Staff', email: 'maya.chen@example.com' },
  { label: 'Hannah Reid', role: 'Organization owner', email: 'hannah.reid@example.com' },
  { label: 'System Admin', role: 'System admin', email: 'admin@example.com' },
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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signInMutation = useSignInMutation();

  const signInWithDemo = (demoEmail: string): void => {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    signInMutation.mutate({ email: demoEmail, password: DEMO_PASSWORD });
  };

  return (
    <Center mih="100vh" bg="gray.0" p="md">
      <Paper withBorder p="xl" w={420} maw="100%">
        <Stack gap="lg">
          <Stack gap={4}>
            <Title order={1}>Sign in</Title>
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
          <DemoAccountButtons isLoading={signInMutation.isPending} onChoose={signInWithDemo} />
        </Stack>
      </Paper>
    </Center>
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

function DemoAccountButtons({
  isLoading,
  onChoose,
}: Readonly<{
  isLoading: boolean;
  onChoose: (email: string) => void;
}>): React.JSX.Element {
  return (
    <Stack gap="xs">
      <Divider label="Local demo accounts" labelPosition="center" />
      {DEMO_USERS.map((demo) => (
        <Button
          key={demo.email}
          variant="default"
          size="sm"
          justify="space-between"
          disabled={isLoading}
          onClick={() => {
            onChoose(demo.email);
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
  );
}
