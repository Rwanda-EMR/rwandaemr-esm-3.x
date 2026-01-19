import React from 'react';
import { render, screen } from '@testing-library/react';
import { Formik, Form } from 'formik';
import { type PatientIdentifierType } from '../../../patient-registration.types';
import { initialFormValues } from '../../../patient-registration.component';
import IdentifierInput from './identifier-input.component';

// TODO: Fix this test
xdescribe('identifier input', () => {
  const openmrsID = {
    name: 'OpenMRS ID',
    fieldName: 'openMrsId',
    required: true,
    uuid: '05a29f94-c0ed-11e2-94be-8c13b969e334',
    format: null,
    isPrimary: true,
    identifierSources: [
      {
        uuid: '691eed12-c0f1-11e2-94be-8c13b969e334',
        name: 'Generator 1 for OpenMRS ID',
        autoGenerationOption: {
          manualEntryEnabled: false,
          automaticGenerationEnabled: true,
        },
      },
      {
        uuid: '01af8526-cea4-4175-aa90-340acb411771',
        name: 'Generator 2 for OpenMRS ID',
        autoGenerationOption: {
          manualEntryEnabled: true,
          automaticGenerationEnabled: true,
        },
      },
    ],
    autoGenerationSource: null,
  };

  const setupIdentifierInput = async (identifierType: PatientIdentifierType) => {
    initialFormValues['source-for-' + identifierType.fieldName] = identifierType.identifierSources[0].name;

    render(
      <Formik initialValues={initialFormValues} onSubmit={null}>
        <Form>
          <IdentifierInput identifierType={identifierType} />
        </Form>
      </Formik>,
    );
    const identifierInput = screen.getByLabelText(identifierType.fieldName) as HTMLInputElement;
    let identifierSourceSelectInput = screen.getByLabelText('source-for-' + identifierType.fieldName);
    return {
      identifierInput,
      identifierSourceSelectInput,
    };
  };
});
