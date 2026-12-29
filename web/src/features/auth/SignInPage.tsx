import {
  Alert,
  Anchor,
  Button,
  Divider,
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
import type { Account, LoginRequest } from '../../api/types';
import { useSession } from '../../components/session/SessionContext';
import { AuthFrame } from './AuthFrame';
import { DemoAccounts } from './DemoAccounts';

const HOME_BY_ROLE: Record<Account['role'], string> = {
  CUSTOMER: '/book',
  STAFF: '/agenda',
  ORGANIZATION_OWNER: '/analytics',
  SYSTEM_ADMIN: '/admin/organizations',
};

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
  const signInMutation = useSignInMutation();
  return (
    <AuthFrame>
      <Stack gap="lg">
        <Title order={1}>Sign in</Title>
        {signInMutation.isError && (
          <Alert color="red" title="Sign-in failed">
            {signInMutation.error.message}
          </Alert>
        )}
        <SignInForm isPending={signInMutation.isPending} onSubmit={signInMutation.mutate} />
        <Text size="sm" c="dimmed">
          New here?{' '}
          <Anchor component={Link} to="/register">
            Create a customer account
          </Anchor>
        </Text>
        <Divider />
        <DemoAccounts isDisabled={signInMutation.isPending} onChoose={signInMutation.mutate} />
      </Stack>
    </AuthFrame>
  );
}

function SignInForm({
  isPending,
  onSubmit,
}: Readonly<{
  isPending: boolean;
  onSubmit: (credentials: LoginRequest) => void;
}>): React.JSX.Element {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit({ email: email.trim(), password });
  };
  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="sm">
        <TextInput
          size="md"
          label="E-mail"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.currentTarget.value);
          }}
        />
        <PasswordInput
          label="Password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.currentTarget.value);
          }}
        />
        <Button
          type="submit"
          size="md"
          fullWidth
          disabled={email.trim() === '' || password === ''}
          loading={isPending}
          mt="xs"
        >
          Sign in
        </Button>
      </Stack>
    </form>
  );
}
