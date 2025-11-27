import { type DashboardLinkConfig } from '@openmrs/esm-patient-common-lib';

export const dashboardMeta: DashboardLinkConfig & { slot: string } = {
  slot: 'patient-chart-radiology-dashboard-slot',
  path: 'Radiology',
  title: 'Radiology',
  icon: 'omrs-icon-microscope',
};
