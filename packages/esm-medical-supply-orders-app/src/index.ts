import { getAsyncLifecycle, defineConfigSchema, getSyncLifecycle } from '@openmrs/esm-framework';
import { configSchema } from './config-schema';
import AddMedicalSupplyOrderWorkspace from './form/add-medical-supply-order/medical-supply-order/add-medical-supply-order.workspace';

const moduleName = '@rwandaemr/esm-medical-supply-orders-app';

const options = {
  featureName: 'esm-medical-supply-orders-app',
  moduleName,
};

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
}

export const root = getAsyncLifecycle(() => import('./root.component'), options);
export const medicalSupplyOrderPanel = getAsyncLifecycle(
  () =>
    import(
      './form/add-medical-supply-order/medical-supply-order-basket-panel/medical-supply-order-basket-panel.extension'
    ),
  options,
);
export const addMedicalSupplyOrderWorkspace = getSyncLifecycle(AddMedicalSupplyOrderWorkspace, options);
