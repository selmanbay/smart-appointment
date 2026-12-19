import { createBrowserRouter, Navigate } from 'react-router';
import { AppFrame } from '../components/layout/AppFrame';
import { RequireRole } from '../components/session/RequireRole';
import { AdminOrganizationsPage } from '../features/admin-organizations/AdminOrganizationsPage';
import { AnalyticsPage } from '../features/analytics/AnalyticsPage';
import { ProfilePage } from '../features/auth/ProfilePage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { SignInPage } from '../features/auth/SignInPage';
import { BookAppointmentPage } from '../features/booking/BookAppointmentPage';
import { MyAppointmentsPage } from '../features/my-appointments/MyAppointmentsPage';
import { OwnerSettingsPage } from '../features/owner-settings/OwnerSettingsPage';
import { StaffAgendaPage } from '../features/staff-agenda/StaffAgendaPage';
import { StaffSchedulePage } from '../features/staff-agenda/StaffSchedulePage';
import { TeamSchedulePage } from '../features/team-schedule/TeamSchedulePage';

export const router = createBrowserRouter([
  { path: '/sign-in', element: <SignInPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    element: <AppFrame />,
    children: [
      { index: true, element: <Navigate to="/sign-in" replace /> },
      {
        path: 'profile',
        element: (
          <RequireRole>
            <ProfilePage />
          </RequireRole>
        ),
      },
      {
        path: 'book',
        element: (
          <RequireRole role="CUSTOMER">
            <BookAppointmentPage />
          </RequireRole>
        ),
      },
      {
        path: 'appointments',
        element: (
          <RequireRole role="CUSTOMER">
            <MyAppointmentsPage />
          </RequireRole>
        ),
      },
      {
        path: 'agenda',
        element: (
          <RequireRole role="STAFF">
            <StaffAgendaPage />
          </RequireRole>
        ),
      },
      {
        path: 'schedule',
        element: (
          <RequireRole role="STAFF">
            <StaffSchedulePage />
          </RequireRole>
        ),
      },
      {
        path: 'analytics',
        element: (
          <RequireRole role="ORGANIZATION_OWNER">
            <AnalyticsPage />
          </RequireRole>
        ),
      },
      {
        path: 'team-schedule',
        element: (
          <RequireRole role="ORGANIZATION_OWNER">
            <TeamSchedulePage />
          </RequireRole>
        ),
      },
      {
        path: 'settings',
        element: (
          <RequireRole role="ORGANIZATION_OWNER">
            <OwnerSettingsPage />
          </RequireRole>
        ),
      },
      {
        path: 'admin/organizations',
        element: (
          <RequireRole role="SYSTEM_ADMIN">
            <AdminOrganizationsPage />
          </RequireRole>
        ),
      },
    ],
  },
  { path: '*', element: <Navigate to="/sign-in" replace /> },
]);
