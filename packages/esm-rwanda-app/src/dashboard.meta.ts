import { type DashboardLinkConfig } from '@openmrs/esm-patient-common-lib';

export const dashboardMeta: DashboardLinkConfig & { slot: string } = {
  slot: 'patient-chart-all-encounters-dashboard-slot',
  path: 'Encounters',
  title: 'Visits',
  icon: 'omrs-icon-group',
};
