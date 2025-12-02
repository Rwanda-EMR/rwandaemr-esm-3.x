import { getAsyncLifecycle, defineConfigSchema, getSyncLifecycle } from '@openmrs/esm-framework';
import { configSchema } from './config-schema';
import { createDashboardLink } from '@openmrs/esm-patient-common-lib';
import { createLeftPanelLink } from './left-panel-link.component';
import BillingAdminCardLink from './billing-admin-card-link.component';
import BillingAdminHome from './billing-admin/billing-home/billing-home-component';
import InvoiceTable from './invoice/invoice-table.component';
import BillingReportsHome from './billing-reports/billing-reports.component';
import { dashboardMeta, insuranceDashboardMeta, admissionDashboard } from './dashboard.meta';
import Insurance from './insurance/insurance.component';
import PatientAdmissionForm from './visit-attributes/patient-admission-form.component';
import AdmissionHistory from './admission-information/admission-history.component';
import InsuranceForm from './insurance/insurance-forms.component';
import InsurancePolicyRootComponent from './insurance-root.component';

const moduleName = '@rwandaemr/esm-billing-app';

const options = { featureName: 'RwandaEMR Billing', moduleName };

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
}

export const root = getAsyncLifecycle(() => import('./root.component'), options);

export const billingSummaryDashboardLink = getSyncLifecycle(
  createDashboardLink({ ...dashboardMeta, moduleName }),
  options,
);

export const insuranceDashboardLink = getSyncLifecycle(
  createDashboardLink({ ...insuranceDashboardMeta, moduleName }),
  options,
);

export const admissionSummaryDashboardLink = getSyncLifecycle(
  createDashboardLink({ ...admissionDashboard, moduleName }),

  options,
);

export const insuranceFormWorkspace = getSyncLifecycle(InsuranceForm, {
  ...options,
});

export const billingDashboardLink = getSyncLifecycle(
  createLeftPanelLink({ name: 'billing', title: 'Billing' }),
  options,
);

export const billingReportsDashboardLink = getSyncLifecycle(
  createLeftPanelLink({ name: 'billing/reports', title: 'Billing Reports' }),
  options,
);

export const billingAdminHome = getSyncLifecycle(BillingAdminHome, options);

export const billingReportsHome = getSyncLifecycle(BillingReportsHome, options);

export const billingPatientSummary = getSyncLifecycle(InvoiceTable, options);

export const billableServicesCardLink = getSyncLifecycle(BillingAdminCardLink, options);

export const insurancePatientSummary = getSyncLifecycle(Insurance, options);
export const admissionCheckinForm = getSyncLifecycle(PatientAdmissionForm, options);

export const patientAdmissionFormWorkspace = getSyncLifecycle(PatientAdmissionForm, options);

export const admissionHistory = getSyncLifecycle(AdmissionHistory, options);

export const insurancePolicyDashboardLink = getSyncLifecycle(
  createLeftPanelLink({ name: 'insurance-policy', title: 'Insurance policy' }),
  options,
);

export const insurancePolicyRoot = getSyncLifecycle(InsurancePolicyRootComponent, options);

export const visitFormInsurancePolicyFields = getAsyncLifecycle(
  () => import('./visit-attributes/patient-admission-fields.extension'),
  options,
);

export const patientInsurancePolicyTag = getAsyncLifecycle(
  () => import('./patient-insurance-tag/patient-insurance-tag.component'),
  options,
);

export const departmentFormModal = getAsyncLifecycle(
  () => import('./billing-admin/department-form-modal.component'),
  options,
);

export const departmentServicesModal = getAsyncLifecycle(
  () => import('./billing-admin/department-services-modal.component'),
  options,
);

export const serviceFormModal = getAsyncLifecycle(
  () => import('./billing-admin/service-form-modal.component'),
  options,
);

export const facilityServicePriceFormModal = getAsyncLifecycle(
  () => import('./billing-admin/facility-service-price-form-modal.component'),
  options,
);

export const insuranceFormModal = getAsyncLifecycle(
  () => import('./billing-admin/insurance-form-modal.component'),
  options,
);

export const voidInsuranceConfirmationModal = getAsyncLifecycle(
  () => import('./billing-admin/void-insurance-confirmation-modal.component'),
  options,
);

export const insuranceServiceFormModal = getAsyncLifecycle(
  () => import('./billing-admin/insurance-service-form-modal.component'),
  options,
);

export const transactionsWorkspace = getAsyncLifecycle(() => import('./bill-tabs/transactions.workspace'), options);
