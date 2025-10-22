import { Encounter } from '@openmrs/esm-framework';
import { type HtmlFormEntryForm, type Form as CommonLibForm, type Privilege } from '@openmrs/esm-patient-common-lib';

// Ensure Form is compatible with the one from esm-patient-common-lib
export interface Form {
  uuid: string;
  name: string;
  display?: string;
  published: boolean;
  retired: boolean;
  version: string;
  encounterType: {
    uuid: string;
    name: string;
    editPrivilege: Privilege;
    viewPrivilege: Privilege;
  };
  resources: Array<FormEncounterResource>;
}

export interface FormEncounterResource {
  uuid: string;
  name: string;
  dataType: string;
  valueReference: string;
}

export interface EncounterWithFormRef {
  uuid: string;
  encounterDatetime: string;
  form: Form;
  encounterType: {
    uuid: string;
  };
}

export interface ListResponse<T> {
  results: Array<T>;
}

export interface CompletedFormInfo {
  form: Form;
  associatedEncounters: Array<EncounterWithFormRef>;
  lastCompletedDate?: Date;
}

export interface FormSection {
  name: string;
  forms: Array<string>;
  availableForms?: Array<CompletedFormInfo>;
  useInfiniteScrolling?: boolean;
}

export interface EncounterCreate {
  uuid?: string;
  encounterDatetime: string;
  patient: string;
  encounterType: string;
  location: string;
  encounterProviders?: Array<ProviderCreate>;
  obs?: Array<ObsCreate>;
  orders?: Array<OrderCreate>;
  diagnoses?: Array<DiagnosisCreate>;
  form?: string;
  visit?: string;
}

export interface ProviderCreate {
  uuid?: string;
  person: string;
  provider: string;
}

export interface ObsCreate {
  uuid?: string;
  person: string;
  obsDateTime: Date | string;
  concept: string;
  location?: string;
  order?: string;
  encounter?: string;
  accessionNumber?: string;
  groupMembers?: Array<ObsCreate>;
  comment?: string;
  value: string;
  status?: 'PRELIMINARY' | 'FINAL' | 'AMENDED';
  valueCodedName?: string;
  interpretation?:
    | 'NORMAL'
    | 'ABNORMAL'
    | 'CRITICALLY_ABNORMAL'
    | 'NEGATIVE'
    | 'POSITIVE'
    | 'CRITICALLY_LOW'
    | 'LOW'
    | 'HIGH'
    | 'CRITICALLY_HIGH'
    | 'VERY_SUSCEPTIBLE'
    | 'SUSCEPTIBLE'
    | 'INTERMEDIATE'
    | 'RESISTANT'
    | 'SIGNIFICANT_CHANGE_DOWN'
    | 'SIGNIFICANT_CHANGE_UP'
    | 'OFF_SCALE_LOW'
    | 'OFF_SCALE_HIGH';
  voided?: boolean;
}

export interface OrderCreate {
  uuid?: string;
  encounter: string;
  orderType: string;
  action: 'NEW' | 'REVISE' | 'DISCONTINUE' | 'RENEW';
  accessionNumber?: string;
  patient: string;
  concept: string;
  careSetting: string;
  previousNumber?: string;
  instructions: string;
  urgency: 'ROUTINE' | 'STAT' | 'ON_SCHEDULED_DATE';
  dateActivated?: Date | string;
  dateStopped?: Date | string;
  // TODO: Fill as required.
}

export interface DiagnosisCreate {
  uuid?: string;
  encounter: string;
  patient: string;
  diagnosis: {
    coded?: string;
    nonCoded?: string;
  };
  certainty: 'CONFIRMED' | 'PROVISIONAL';
  rank: number;
}

export interface PatientFormSyncItemContent {
  _id: string;
  formSchemaUuid: string;
  encounter: Partial<Encounter>;
  _payloads: {
    encounterCreate?: EncounterCreate;
    personUpdate?: PersonUpdate;
  };
}

export interface PersonAttribute {
  attributeType: string;
  value: string;
}

export interface PersonUpdate {
  uuid?: string;
  attributes: Array<PersonAttribute>;
}
