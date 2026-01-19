import { Calendar } from '@carbon/react/icons';
import { type DashboardLinkConfig } from '@openmrs/esm-patient-common-lib';

export const dashboardMeta = {
  name: 'appointments',
  slot: 'clinical-appointments-dashboard-slot',
  title: 'Appointments',
};

export const appointmentCalendarDashboardMeta = {
  name: 'calendar',
  slot: 'clinical-appointments-dashboard-slot',
  title: 'Appointments Calendar',
  renderIcon: Calendar,
};

export const patientChartDashboardMeta: DashboardLinkConfig & { slot: string } = {
  slot: 'patient-chart-appointments-dashboard-slot',
  title: 'Appointments',
  path: 'Appointments',
  icon: 'omrs-icon-event-schedule',
};
