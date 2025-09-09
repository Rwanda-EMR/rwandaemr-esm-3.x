import { defineConfigSchema, getAsyncLifecycle, getSyncLifecycle } from '@openmrs/esm-framework';
import { configSchema } from './config-schema';
import { createDashboardLink } from '@openmrs/esm-patient-common-lib';
import { dashboardMeta } from './dashboard.meta';
import versionTwoNavigationButton from './app-menu-navigation/app-menu-navigation';
import createAppointmentNavigationButton from './app-menu-navigation/create-appointment-navigation';
import findAppointmentNavigationButton from './app-menu-navigation/find-appointment-navigation';
import pharmacyManagementNavigationButton from './app-menu-navigation/pharmacy-management-navigation';
import primaryCareNavigationButton from './app-menu-navigation/primary-care-navigation';
import { registerPostSubmissionAction } from '@openmrs/esm-form-engine-lib';

const moduleName = '@rwanda/esm-rwanda-app';

const options = {
  featureName: '@rwanda/esm-rwanda-app',
  moduleName,
};

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
  registerPostSubmissionAction({
    name: 'BillingSubmissionAction',
    load: () => import('./post-submission-handlers/billing-submission-action'),
  });
}

export const encountersDashboardLink = getSyncLifecycle(
  createDashboardLink({
    ...dashboardMeta,
    moduleName,
  }),
  options,
);

export const allEncounters = getAsyncLifecycle(() => import('./encounters/encounters.component'), options);

export const versionTwoNavLink = getSyncLifecycle(versionTwoNavigationButton, options);

export const createAppointmentNavLink = getSyncLifecycle(createAppointmentNavigationButton, options);

export const findAppointmentNavLink = getSyncLifecycle(findAppointmentNavigationButton, options);

export const pharmacyManagementNavLink = getSyncLifecycle(pharmacyManagementNavigationButton, options);

export const primaryCareNavLink = getSyncLifecycle(primaryCareNavigationButton, options);
