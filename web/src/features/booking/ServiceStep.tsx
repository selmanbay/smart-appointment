import { useState } from 'react';
import type { Service } from '../../api/types';
import { ServiceInfoModal } from './ServiceInfoModal';
import { ServicePicker } from './ServicePicker';

interface ServiceStepProps {
  services: Service[];
  onSelect: (serviceId: number) => void;
}

/** The services of the organization, with their rules one press away. */
export function ServiceStep({ services, onSelect }: Readonly<ServiceStepProps>): React.JSX.Element {
  const [inspectedService, setInspectedService] = useState<Service | null>(null);
  return (
    <>
      <ServicePicker services={services} onSelect={onSelect} onInspect={setInspectedService} />
      <ServiceInfoModal
        service={inspectedService}
        onClose={() => {
          setInspectedService(null);
        }}
        onSelect={onSelect}
      />
    </>
  );
}
