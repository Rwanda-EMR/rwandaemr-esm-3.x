import { type Workspace2DefinitionProps, type Visit } from '@openmrs/esm-framework';
import React from 'react';
import VisitFormAdmissionSection from './visit-form-admission-section.component';

interface VisitFormCallbacks {
  onVisitCreatedOrUpdated: (visit: Visit) => Promise<any>;
}
export interface VisitFormInsurancePolicyFieldsProps {
  setVisitFormCallbacks: (callbacks: VisitFormCallbacks) => void;
  visitFormOpenedFrom: string;
  patientUuid: string;
  closeWorkspace: Workspace2DefinitionProps['closeWorkspace'];
}

/**
 * This extension contains form fields for adding insurance policy details.
 * It is used slotted into the patient-chart's start visit form
 */
const VisitFormInsurancePolicyFields: React.FC<VisitFormInsurancePolicyFieldsProps> = (props) => {
  const { setVisitFormCallbacks, visitFormOpenedFrom } = props;
  return (
    <VisitFormAdmissionSection
      setOnSubmit={(onSubmit) => setVisitFormCallbacks({ onVisitCreatedOrUpdated: onSubmit })}
      patientUuid={props.patientUuid}
      closeWorkspace={props.closeWorkspace}
      setExtraVisitInfo={() => {}}
    />
  );
};

export default VisitFormInsurancePolicyFields;
