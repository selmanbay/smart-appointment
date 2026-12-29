import { PictureAddressField } from '../picture-address/PictureAddressField';
import { OrganizationLogo } from './OrganizationLogo';

interface LogoFieldProps {
  /** Empty for no logo. */
  logoUrl: string;
  onChange: (logoUrl: string) => void;
}

export function LogoField({ logoUrl, onChange }: Readonly<LogoFieldProps>): React.JSX.Element {
  return (
    <PictureAddressField
      name="Logo"
      address={logoUrl}
      onChange={onChange}
      renderPreview={(address) => <OrganizationLogo logoUrl={address} size={64} />}
    />
  );
}
