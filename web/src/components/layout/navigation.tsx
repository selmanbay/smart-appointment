import {
  IconBuilding,
  IconCalendarEvent,
  IconCalendarPlus,
  IconCalendarTime,
  IconChartBar,
  IconClockEdit,
  IconListCheck,
  IconSettings,
  IconUser,
} from '@tabler/icons-react';
import type { Role } from '../../api/types';

export interface NavigationLink {
  label: string;
  mobileLabel: string;
  path: string;
  icon: React.JSX.Element;
}

const PROFILE_LINK: NavigationLink = {
  label: 'Profile',
  mobileLabel: 'Profile',
  path: '/profile',
  icon: <IconUser size={18} />,
};

export const NAVIGATION: Record<Role, NavigationLink[]> = {
  CUSTOMER: [
    {
      label: 'Book appointment',
      mobileLabel: 'Book',
      path: '/book',
      icon: <IconCalendarPlus size={18} />,
    },
    {
      label: 'My appointments',
      mobileLabel: 'Appointments',
      path: '/appointments',
      icon: <IconListCheck size={18} />,
    },
    PROFILE_LINK,
  ],
  STAFF: [
    {
      label: 'Daily agenda',
      mobileLabel: 'Agenda',
      path: '/agenda',
      icon: <IconCalendarTime size={18} />,
    },
    {
      label: 'Working hours',
      mobileLabel: 'Hours',
      path: '/schedule',
      icon: <IconClockEdit size={18} />,
    },
    PROFILE_LINK,
  ],
  ORGANIZATION_OWNER: [
    {
      label: 'Analytics',
      mobileLabel: 'Analytics',
      path: '/analytics',
      icon: <IconChartBar size={18} />,
    },
    {
      label: 'Team schedule',
      mobileLabel: 'Team',
      path: '/team-schedule',
      icon: <IconCalendarEvent size={18} />,
    },
    {
      label: 'Settings',
      mobileLabel: 'Settings',
      path: '/settings',
      icon: <IconSettings size={18} />,
    },
    PROFILE_LINK,
  ],
  SYSTEM_ADMIN: [
    {
      label: 'Organizations',
      mobileLabel: 'Orgs',
      path: '/admin/organizations',
      icon: <IconBuilding size={18} />,
    },
    PROFILE_LINK,
  ],
};
