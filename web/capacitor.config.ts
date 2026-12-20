import type { CapacitorConfig } from '@capacitor/cli';

// Demo shell (ADR-0021): the app runs on http://localhost so the API on localhost:8080 is the
// same site and the SameSite=Strict access cookie and the XSRF-TOKEN cookie keep working.
const config: CapacitorConfig = {
  appId: 'com.smartappointment.app',
  appName: 'Smart Appointment',
  webDir: 'dist',
  server: { androidScheme: 'http', cleartext: true },
};

export default config;
