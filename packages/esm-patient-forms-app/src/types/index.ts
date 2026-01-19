import { type Encounter } from '@openmrs/esm-framework';

/**
 * My interfaces
 */
export interface FormsDashboardConfig {
  sections: Array<SectionConfig>;
}

export interface SectionConfig {
  name: string;
  labelCode: string;
  encounters: Array<{
    id: string;
    uuid: string;
    display: string;
    lastCompletedDate: string;
    formUuid: string;
  }>;
}

/**
 * The form encounter as it is fetched from the API.
 */
export interface Form {
  uuid: string;
  encounterType?: EncounterType;
  name: string;
  display?: string;
  version: string;
  published: boolean;
  retired: boolean;
  resources: Array<FormEncounterResource>;
  formCategory?: string;
}

/**
 * The resource part of a form encounter.
 */
export interface FormEncounterResource {
  uuid: string;
  name: string;
  dataType: string;
  valueReference: string;
}

/**
 * An encounter which references the form which created the encounter (by being filled out).
 */
export interface EncounterWithFormRef {
  uuid: string;
  encounterType?: EncounterType;
  encounterDatetime: string;
  form?: Form;
}

export interface Privilege {
  uuid: string;
  name: string;
  display?: string;
  description?: string;
}

export interface EncounterType {
  uuid: string;
  name: string;
  viewPrivilege: Privilege | null;
  editPrivilege: Privilege | null;
}

export interface ListResponse<T> {
  results: Array<T>;
}

export interface PaginatedListResponse<T> {
  results: Array<T>;
  totalCount?: number;
  links?: {
    next?: string;
    prev?: string;
  };
}

export interface CompletedFormInfo {
  form: Form;
  associatedEncounters: Array<EncounterWithFormRef>;
  lastCompletedDate?: Date;
}

export interface FormsSection {
  name: string;
  labelCode: string;
  completedFromsInfo: Array<CompletedFormInfo>;
}

export interface PersonAttribute {
  attributeType: string;
  value: string;
}

export interface PersonUpdate {
  uuid?: string;
  attributes: Array<PersonAttribute>;
}

export interface PatientFormSyncItemContent {
  _id: string;
  form: Form;
  encounter: Partial<Encounter>;
  _payloads: {
    encounterCreate?: EncounterCreate;
    personUpdate?: PersonUpdate;
  };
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
