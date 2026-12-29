import { Image } from '@mantine/core';
import { useState } from 'react';

interface OrganizationLogoProps {
  logoUrl: string | null | undefined;
  size?: number;
}

/** The logo of an organization; nothing without one, because its name stands next to it. */
export function OrganizationLogo({
  logoUrl,
  size = 40,
}: Readonly<OrganizationLogoProps>): React.JSX.Element | null {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (!logoUrl || logoUrl === failedUrl) {
    return null;
  }
  return (
    <Image
      src={logoUrl}
      alt=""
      h={size}
      w="auto"
      maw={size * 3}
      fit="contain"
      flex="none"
      onError={() => {
        setFailedUrl(logoUrl);
      }}
    />
  );
}
