import { Alert, Anchor, Button, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core';
import { useMutation } from '@tanstack/react-query';
import { useState, type ChangeEvent, type SyntheticEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { register } from '../../api/authApi';
import type { RegisterRequest } from '../../api/types';
import { useSession } from '../../components/session/SessionContext';
import { AuthFrame } from './AuthFrame';

const MIN_PASSWORD_LENGTH = 10;

interface RegisterDraft {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

const EMPTY_DRAFT: RegisterDraft = { fullName: '', email: '', phone: '', password: '' };

/** UC-1: customer registration backed by POST /api/v1/auth/register. */
export function RegisterPage(): React.JSX.Element {
  const { signIn } = useSession();
  const navigate = useNavigate();

  const registerMutation = useMutation({
    mutationFn: register,
    onSuccess: (response) => {
      signIn(response.account);
      void navigate('/book');
    },
  });

  return (
    <AuthFrame>
      <Stack gap="lg">
        <Title order={1}>Create account</Title>
        {registerMutation.isError && (
          <Alert color="red" title="Registration failed">
            {registerMutation.error.message}
          </Alert>
        )}
        <RegisterForm
          isPending={registerMutation.isPending}
          onSubmit={(request) => {
            registerMutation.mutate(request);
          }}
        />
        <Text size="sm" c="dimmed">
          Already have an account?{' '}
          <Anchor component={Link} to="/sign-in">
            Sign in
          </Anchor>
        </Text>
      </Stack>
    </AuthFrame>
  );
}

function RegisterForm({
  isPending,
  onSubmit,
}: Readonly<{
  isPending: boolean;
  onSubmit: (request: RegisterRequest) => void;
}>): React.JSX.Element {
  const [draft, setDraft] = useState<RegisterDraft>(EMPTY_DRAFT);
  const canSubmit =
    draft.fullName.trim() !== '' &&
    draft.email.trim() !== '' &&
    draft.password.length >= MIN_PASSWORD_LENGTH;

  const setField = (field: keyof RegisterDraft) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.currentTarget.value;
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    const phone = draft.phone.trim();
    onSubmit({
      fullName: draft.fullName.trim(),
      email: draft.email.trim(),
      phone: phone === '' ? undefined : phone,
      password: draft.password,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <RegisterFields
        draft={draft}
        canSubmit={canSubmit}
        isPending={isPending}
        onField={setField}
      />
    </form>
  );
}

function RegisterFields({
  draft,
  canSubmit,
  isPending,
  onField,
}: Readonly<{
  draft: RegisterDraft;
  canSubmit: boolean;
  isPending: boolean;
  onField: (field: keyof RegisterDraft) => (event: ChangeEvent<HTMLInputElement>) => void;
}>): React.JSX.Element {
  return (
    <Stack gap="sm">
      <ContactFields draft={draft} onField={onField} />
      <PasswordInput
        label="Password"
        description="At least 10 characters."
        required
        autoComplete="new-password"
        error={
          draft.password.length > 0 && draft.password.length < MIN_PASSWORD_LENGTH
            ? 'Password must be at least 10 characters.'
            : undefined
        }
        value={draft.password}
        onChange={onField('password')}
      />
      <Button type="submit" size="md" fullWidth disabled={!canSubmit} loading={isPending} mt="xs">
        Create account
      </Button>
    </Stack>
  );
}

function ContactFields({
  draft,
  onField,
}: Readonly<{
  draft: RegisterDraft;
  onField: (field: keyof RegisterDraft) => (event: ChangeEvent<HTMLInputElement>) => void;
}>): React.JSX.Element {
  return (
    <>
      <TextInput
        size="md"
        label="Full name"
        required
        autoComplete="name"
        value={draft.fullName}
        onChange={onField('fullName')}
      />
      <TextInput
        size="md"
        label="E-mail"
        type="email"
        required
        autoComplete="email"
        value={draft.email}
        onChange={onField('email')}
      />
      <TextInput
        size="md"
        label="Phone (optional)"
        type="tel"
        autoComplete="tel"
        value={draft.phone}
        onChange={onField('phone')}
      />
    </>
  );
}
