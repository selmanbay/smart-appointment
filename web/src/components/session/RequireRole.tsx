import { Center, Loader } from '@mantine/core';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import type { Role } from '../../api/types';
import { useSession } from './SessionContext';

export function RequireRole({
  role,
  children,
}: Readonly<{
  role?: Role;
  children: ReactNode;
}>): React.JSX.Element {
  const { account, isLoading } = useSession();
  if (isLoading) {
    return (
      <Center mih={240}>
        <Loader size="sm" aria-label="Loading account" />
      </Center>
    );
  }
  if (account === null) {
    return <Navigate to="/sign-in" replace />;
  }
  if (role !== undefined && account.role !== role) {
    return <Navigate to="/sign-in" replace />;
  }
  return <>{children}</>;
}
