import { PictureAddressField } from '../picture-address/PictureAddressField';
import { ProfilePhoto } from './ProfilePhoto';

interface PhotoFieldProps {
  /** Empty for no photo. */
  photoUrl: string;
  onChange: (photoUrl: string) => void;
}

export function PhotoField({ photoUrl, onChange }: Readonly<PhotoFieldProps>): React.JSX.Element {
  return (
    <PictureAddressField
      name="Photo"
      address={photoUrl}
      onChange={onChange}
      renderPreview={(address) => <ProfilePhoto photoUrl={address} size={88} />}
    />
  );
}
