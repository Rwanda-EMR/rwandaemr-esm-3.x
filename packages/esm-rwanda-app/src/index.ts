import { defineConfigSchema, getAsyncLifecycle, getSyncLifecycle } from '@openmrs/esm-framework';
import { configSchema } from './config-schema';
import { createDashboardLink } from '@openmrs/esm-patient-common-lib';
import { dashboardMeta } from './dashboard.meta';
import versionTwoNavigationButton from './app-menu-navigation/app-menu-navigation';
import labManagementNavigationButton from './app-menu-navigation/lab-management-navigation';
import primaryCareNavigationButton from './app-menu-navigation/primary-care-navigation';
import { registerPostSubmissionAction } from '@openmrs/esm-form-engine-lib';

const moduleName = '@rwandaemr/esm-rwanda-app';

const options = {
  featureName: '@rwandaemr/esm-rwanda-app',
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

export const labManagementNavLink = getSyncLifecycle(labManagementNavigationButton, options);

export const primaryCareNavLink = getSyncLifecycle(primaryCareNavigationButton, options);

export const labExtraDetailsModal = getAsyncLifecycle(
  () => import('./lab-extra-details/lab-extra-details.component'),
  options,
);

export const labExtraDetailsAction = getAsyncLifecycle(
  () => import('./lab-extra-details/lab-extra-details-action.component'),
  options,
);

export const orderPriceDetails = getAsyncLifecycle(
  () => import('./order-prices/order-price-details.component'),
  options,
);
