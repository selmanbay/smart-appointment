import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getCurrentAccount, logout } from '../../api/authApi';
import type { Account } from '../../api/types';
import { SessionContext } from './SessionContext';

/** Restores and holds the signed-in account backed by the HttpOnly JWT cookie (ADR-0015). */
export function SessionProvider({
  children,
}: Readonly<{ children: ReactNode }>): React.JSX.Element {
  const queryClient = useQueryClient();
  const [account, setAccount] = useState<Account | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;
    void getCurrentAccount().then((restored) => {
      if (isActive) {
        setAccount(restored);
        setIsLoading(false);
      }
    });
    return () => {
      isActive = false;
    };
  }, []);

  const signOut = useCallback(async (): Promise<void> => {
    try {
      await logout();
    } catch {
      // Clear client state even if the cookie has already expired.
    }
    setAccount(null);
    queryClient.clear();
  }, [queryClient]);

  const session = useMemo(
    () => ({
      account,
      isLoading,
      signIn: setAccount,
      signOut,
    }),
    [account, isLoading, signOut],
  );

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
