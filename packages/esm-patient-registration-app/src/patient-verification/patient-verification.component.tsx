import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tile, ComboBox, Layer, Button, Search, InlineLoading, InlineNotification } from '@carbon/react';
import styles from './patient-verification.scss';
import { countries, verificationIdentifierTypes } from './assets/verification-assets';
import { searchClientRegistry } from './patient-verification-hook';
import { showSnackbar, showToast } from '@openmrs/esm-framework';
import { handleClientRegistryResponse } from './patient-verification-utils';
import { type FormikProps } from 'formik';
import { type FormValues } from '../patient-registration/patient-registration.types';

interface PatientVerificationProps {
  props: FormikProps<FormValues>;
  setInitialFormValues: React.Dispatch<FormValues>;
}

const PatientVerification: React.FC<PatientVerificationProps> = ({ props }) => {
  const { t } = useTranslation();
  const [verificationCriteria, setVerificationCriteria] = useState({
    searchTerm: '',
    identifierType: 'PRIMARY_CARE_ID',
    countryCode: 'RW',
  });
  const [isLoadingSearch, setIsLoadingSearch] = useState(false);

  const handleSearch = async () => {
    setIsLoadingSearch(true);
    try {
      const clientRegistryResponse = await searchClientRegistry(
        verificationCriteria.identifierType,
        verificationCriteria.searchTerm,
      );
      setIsLoadingSearch(false);

      handleClientRegistryResponse(clientRegistryResponse, props, verificationCriteria.searchTerm);
    } catch (error) {
      showSnackbar({
        title: 'Client registry error',
        subtitle: `Please reload the registration page and re-try again, if the issue persist contact system administrator`,
        timeoutInMs: 10000,
        kind: 'error',
        isLowContrast: true,
      });
      setIsLoadingSearch(false);
    }
  };

  return (
    <div id={'patientVerification'}>
      <h3 className={styles.productiveHeading02} style={{ color: '#161616' }}>
        {t('clientVerificationWithClientRegistry', 'Client verification with client registry')}
      </h3>
      <div style={{ margin: '1rem 0 1rem' }}>
        <Tile className={styles.verificationWrapper}>
          <Layer>
            <Search
              id="clientRegistrySearch"
              autoFocus
              labelText={t('searchClientRegistry', 'Search client registry')}
              placeholder={t('searchClientRegistry', 'Search client registry')}
              onChange={(event) => setVerificationCriteria({ ...verificationCriteria, searchTerm: event.target.value })}
            />
          </Layer>
          {!isLoadingSearch ? (
            <Button disabled={!verificationCriteria.searchTerm} size="md" onClick={handleSearch}>
              {t('validate', 'Validate')}
            </Button>
          ) : (
            <InlineLoading status="active" iconDescription="Loading" description="Searching client registry" />
          )}
        </Tile>
      </div>
    </div>
  );
};

export default PatientVerification;
