export interface ClientIdentification {
  identificationType: string;
  identificationNumber: string;
}

interface ClientContact {
  primaryPhone: string;
  secondaryPhone?: string;
  emailAddress?: string;
}

export interface ClientRegistryPatient {
  clientExists: boolean;
  client?: RegistryPatient;
}

export interface RegistryPatient {
  clientNumber?: string;
  firstName: string;
  middleName: string;
  lastName: string;
  dateOfBirth: string;
  maritalStatus?: string;
  gender: string;
  occupation?: string;
  religion?: string;
  educationLevel?: string;
  country: string;
  countyOfBirth?: string;
  isAlive: boolean;
  originFacilityKmflCode?: string;
  isOnART?: string;
  nascopCCCNumber?: string;
  residence: {
    county: string;
    subCounty: string;
    ward: string;
    village: string;
    landmark: string;
    address: string;
  };
  identifications: Array<ClientIdentification>;
  contact: ClientContact;
  nextOfKins: Array<{
    name: string;
    relationship: string;
    residence: string;
    contact: ClientContact;
  }>;
}

interface HumanName {
  use?: string; // e.g., 'official', 'maiden', etc.
  text?: string; // Full name as a string
  family?: string[]; // Family name(s)
  given?: string[]; // Given name(s)
  prefix?: string[]; // Prefix (e.g., Dr., Mr., etc.)
  suffix?: string[]; // Suffix (e.g., Jr., Sr., etc.)
}

interface Address {
  use?: string; // e.g., 'home', 'work', etc.
  type?: string; // e.g., 'postal', 'physical', etc.
  text?: string; // Full address as a string
  line?: string[]; // Address line(s)
  city?: string;
  district?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

interface Contact {
  relationship?: string[]; // e.g., 'emergency', 'next-of-kin', etc.
  name?: HumanName; // Contact name
  telecom?: string[]; // Contact methods (phone, email, etc.)
  address?: Address; // Contact address
  gender?: string; // Gender of the contact person
  organization?: string; // Organization the contact is associated with
}

interface Patient {
  resourceType: 'Patient'; // Type of resource
  id: string; // Unique identifier for the patient
  meta?: { versionId: string; lastUpdated: string }; // Metadata information
  identifier?: { use?: string; system?: string; value?: string }[]; // Identifiers such as medical record number
  active?: boolean; // Whether the patient record is active
  name?: HumanName[]; // Names associated with the patient
  telecom?: string[]; // Contact details (phone, email, etc.)
  gender?: string; // Gender of the patient (e.g., male, female, other, unknown)
  birthDate?: string; // Birth date of the patient in ISO 8601 format
  deceased?: boolean | string; // Whether the patient is deceased, or death date/time
  address?: Address[]; // Patient's address(es)
  maritalStatus?: string; // Marital status of the patient
  multipleBirth?: boolean | number; // Whether the patient is part of a multiple birth
  contact?: Contact[]; // Emergency contact or next-of-kin details
  communication?: string[]; // Languages spoken by the patient
}

export interface ClientRegistryFhirPatientResponse {
  total: number;
  link: { relation?: string; url?: string }[];
  entry: Array<Patient>;
}

interface Identifier {
  system: string;
  value: string;
}

interface CrAddress {
  addressId: string;
  type: string; // e.g., 'postal', 'RESIDENTIAL'
  text: string;
  cell: string;
  sector: string;
  line: string[];
  city: string;
  district: string;
  state: string;
  postalCode: string;
  country: string;
}

interface CrPatient {
  openMrsId: string | null;
  surName: string;
  postNames: string;
  fatherName: string;
  motherName: string;
  spouse: string;
  dateOfBirth: string; // Date format as string (ISO 8601)
  age: string;
  gender: string; // e.g., 'MALE', 'FEMALE'
  maritalStatus: string;
  identifiers: Identifier[];
  phoneNumber: string;
  nationality: string;
  addressList: CrAddress[];
  origin: string;
  originRank: string;
  educationalLevel: string;
  profession: string;
  religion: string;
  citizenStatus: boolean;
  registeredOn: string | null; // Can be null if not registered
}

export interface ClientRegistryPatientResponse {
  status: string; // e.g., 'SUCCESS'
  results: Array<CrPatient>;
  recordsCount: number;
}
