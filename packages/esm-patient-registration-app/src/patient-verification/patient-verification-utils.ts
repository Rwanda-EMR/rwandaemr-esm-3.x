import { showModal } from '@openmrs/esm-framework';
import { type FormikProps } from 'formik';
import { type ClientRegistryPatientResponse, type RegistryPatient } from './verification-types';
import counties from './assets/counties.json';
import { type FormValues } from '../patient-registration/patient-registration.types';
import capitalize from 'lodash-es/capitalize';

export function handleClientRegistryResponse(
  clientResponse: ClientRegistryPatientResponse,
  props: FormikProps<FormValues>,
  searchTerm: string,
) {
  if ((clientResponse?.recordsCount ?? null) === null || clientResponse?.recordsCount === 0) {
    const nupiIdentifiers = {
      ['nationalId']: {
        initialValue: searchTerm,
        identifierUuid: undefined,
        selectedSource: { uuid: '', name: '' },
        preferred: false,
        required: false,
        identifierTypeUuid: '85c63542-587f-476c-9e69-c733bd285a57',
        identifierName: 'National ID',
        identifierValue: searchTerm,
      },
    };
    const dispose = showModal('empty-client-registry-modal', {
      onConfirm: () => {
        props.setValues({ ...props.values, identifiers: { ...props.values.identifiers, ...nupiIdentifiers } });
        dispose();
      },
      close: () => dispose(),
    });
  }

  if (clientResponse?.recordsCount > 0) {
    let crPatient = clientResponse?.results.at(0);
    let residentialAddress = crPatient.addressList.find((value) => value.type == 'RESIDENTIAL');

    const nupiIdentifiers = {
      ['nid']: {
        initialValue:
          crPatient.identifiers !== undefined && crPatient.identifiers.find((s) => s.system == 'NID')?.value,
        identifierUuid: undefined,
        selectedSource: { uuid: '', name: '' },
        preferred: false,
        required: false,
        identifierTypeUuid: '85c63542-587f-476c-9e69-c733bd285a57',
        identifierName: 'National ID',
        identifierValue:
          crPatient.identifiers !== undefined && crPatient.identifiers.find((s) => s.system == 'NID')?.value,
      },
      ['upid']: {
        initialValue:
          crPatient.identifiers !== undefined && crPatient.identifiers.find((s) => s.system == 'UPI')?.value,
        identifierUuid: undefined,
        selectedSource: { uuid: '', name: '' },
        preferred: false,
        required: false,
        identifierTypeUuid: '1a0ba3de-63bd-43af-bd98-ec742b805cb6',
        identifierName: 'UPID',
        identifierValue:
          crPatient.identifiers !== undefined && crPatient.identifiers.find((s) => s.system == 'UPI')?.value,
      },
    };

    const dispose = showModal('confirm-client-registry-modal', {
      onConfirm: () => {
        props.setValues({
          ...props.values,
          familyName: crPatient.surName,
          middleName: '',
          givenName: crPatient.postNames,
          gender: crPatient.gender?.toLowerCase(),
          birthdate: new Date(crPatient.dateOfBirth),
          isDead: false,
          attributes: {
            '8b908adf-c964-4959-ad43-e2c7aeaa9c67': crPatient.phoneNumber,
            '94614350-84c8-41e0-ac29-86bc107069be': '',
            '54d9edc3-c4b9-11ec-bd0f-80b65553bd85': '',
          },
          address: {
            address1: residentialAddress?.text,
            address2: residentialAddress?.sector,
            address4: capitalize(residentialAddress?.cell ?? ''),
            cityVillage: residentialAddress?.city,
            stateProvince: capitalize(residentialAddress?.state ?? ''),
            countyDistrict: residentialAddress?.district,
            country: residentialAddress?.country,
            postalCode: residentialAddress?.postalCode,
          },
          identifiers: { ...props.values.identifiers, ...nupiIdentifiers },
          obs: {
            '8940ffb5-b52d-4bd4-a526-8b4e202f5279':
              props.values.concepts.find((concept) =>
                concept.display?.toLowerCase()?.includes(crPatient.religion?.toLowerCase()),
              )?.uuid ?? '',
            '2e00481d-9e6e-4740-9dc0-ab6232dff21c':
              props.values.concepts.find((concept) =>
                concept.display?.toLowerCase()?.includes(crPatient.maritalStatus?.toLowerCase()),
              )?.uuid ?? '',
            '3cdcc5e4-26fe-102b-80cb-0017a47871b2':
              props.values.concepts.find((concept) =>
                concept.display?.toLowerCase()?.includes(crPatient.educationalLevel?.toLowerCase()),
              )?.uuid ?? '',
            '3cd97286-26fe-102b-80cb-0017a47871b2':
              crPatient.profession === undefined || crPatient.profession === null
                ? '1107AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
                : props.values.concepts.find(
                    (concept) => concept.display?.toLowerCase() === crPatient.profession?.toLowerCase(),
                  )?.uuid ?? '5622AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
          },
        });
        dispose();
      },
      close: () => dispose(),
      patient: crPatient,
    });
  }
}

export function generateNUPIPayload(formValues: FormValues): RegistryPatient {
  const educationLevel = formValues.concepts.find(
    (concept) => concept.uuid === formValues.obs['1712AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'],
  );
  const occupation = formValues.concepts.find(
    (concept) => concept.uuid === formValues.obs['1542AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'],
  );
  const maritalStatus = formValues.concepts.find(
    (concept) => concept.uuid === formValues.obs['1054AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'],
  );

  let createRegistryPatient: RegistryPatient = {
    firstName: formValues?.givenName,
    middleName: formValues?.middleName,
    lastName: formValues?.familyName,
    gender: formValues?.gender === 'Male' ? 'male' : 'female',
    dateOfBirth: new Date(formValues.birthdate).toISOString(),
    isAlive: !formValues.isDead,
    residence: {
      county: `0${counties.find((county) => county.name.includes(formValues.address['countyDistrict']))?.code}`,
      subCounty: formValues.address['stateProvince']?.toLocaleLowerCase(),
      ward: formValues.address['address4']?.toLocaleLowerCase(),
      village: formValues.address['cityVillage'],
      landmark: formValues.address['address2'],
      address: formValues.address['postalCode'],
    },
    nextOfKins: [],
    contact: {
      primaryPhone: formValues.attributes['8b908adf-c964-4959-ad43-e2c7aeaa9c67'],
      secondaryPhone: formValues.attributes['94614350-84c8-41e0-ac29-86bc107069be'],
      emailAddress: formValues.attributes['54d9edc3-c4b9-11ec-bd0f-80b65553bd85'],
    },
    country: 'KE',
    countyOfBirth: `0${counties.find((county) => county.name.includes(formValues.address['countyDistrict']))?.code}`,
    educationLevel: educationLevel?.display?.toLowerCase() ?? '',
    religion: '',
    occupation: occupation?.display?.toLowerCase() ?? '',
    maritalStatus: maritalStatus?.display?.toLowerCase() ?? '',
    originFacilityKmflCode: '',
    nascopCCCNumber: '',
    identifications: [
      {
        identificationType: 'national-id',
        identificationNumber: formValues.identifiers['nationalId']?.identifierValue,
      },
    ],
  };
  return createRegistryPatient;
}
