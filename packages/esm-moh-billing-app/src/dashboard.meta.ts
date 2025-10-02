import { type DashboardLinkConfig } from '@openmrs/esm-patient-common-lib';

export const dashboardMeta: DashboardLinkConfig & { slot: string; hideDashboardTitle: boolean } = {
  slot: 'patient-chart-dashboard-slot',
  title: 'Billing',
  path: 'billing-listing',
  hideDashboardTitle: false,
  icon: 'omrs-icon-money',
};

export const insuranceDashboardMeta: DashboardLinkConfig & { slot: string; hideDashboardTitle: boolean } = {
  slot: 'patient-chart-dashboard-slot',
  title: 'Insurance',
  path: 'insurance',
  hideDashboardTitle: false,
  icon: 'omrs-icon-table',
};

export const admissionDashboard: DashboardLinkConfig & { slot: string; hideDashboardTitle: boolean } = {
  slot: 'patient-chart-dashboard-slot',
  title: 'Admission',
  path: 'admission-information',
  hideDashboardTitle: false,
  icon: 'omrs-icon-user-follow',
};
