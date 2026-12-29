import { Avatar } from '@mantine/core';
import { IconUserFilled } from '@tabler/icons-react';

/** The silhouette fills this share of the square. */
const SILHOUETTE_SHARE = 0.6;

interface ProfilePhotoProps {
  photoUrl: string | null | undefined;
  size?: number;
}

/** A person's photo, or the same empty profile for everyone without one. The name stands next to it. */
export function ProfilePhoto({
  photoUrl,
  size = 48,
}: Readonly<ProfilePhotoProps>): React.JSX.Element {
  return (
    <Avatar src={photoUrl} alt="" size={size} radius="md" color="gray" flex="none">
      <IconUserFilled size={size * SILHOUETTE_SHARE} aria-hidden />
    </Avatar>
  );
}
