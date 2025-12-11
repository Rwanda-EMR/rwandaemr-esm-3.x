import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  PageHeader,
  PageHeaderContent,
  ExtensionSlot,
  launchWorkspace,
  useLayoutType,
  LaboratoryPictogram,
  launchWorkspace2,
  Workspace2DefinitionProps,
} from '@openmrs/esm-framework';
import { Button } from '@carbon/react';
import { Add } from '@carbon/react/icons';

import styles from './procedure-header.scss';

export const ProcedureHeader: React.FC = () => {
  const { t } = useTranslation();
  const responseSize = useLayoutType() === 'tablet' ? 'sm' : 'md';

  return (
    <div className={styles.pageHeader}>
      <PageHeader className={styles.PageHeader} data-testid="patient-queue-header">
        <PageHeaderContent illustration={<LaboratoryPictogram />} title={t('procedures', 'Procedures')} />{' '}
        <div className={styles.pageHeaderActions}>
          <ExtensionSlot className={styles.providerBannerInfoSlot} name="provider-banner-info-slot" />
          <Button
            className={styles.addImagingOrderButton}
            size={responseSize}
            renderIcon={Add}
            onClick={() =>
              launchWorkspace2(
                'procedure-order-search-patient-workspace',
                {
                  initialQuery: '',
                  workspaceTitle: t('addProcedureOrder', 'Add procedure order'),
                  onPatientSelected(
                    patient: fhir.Patient,
                    launchChildWorkspace: Workspace2DefinitionProps['launchChildWorkspace'],
                    closeWorkspace: Workspace2DefinitionProps['launchChildWorkspace'],
                  ) {
                    launchChildWorkspace('add-procedures-order-workspace', {
                      patient: patient,
                      closeWorkspace,
                    });
                  },
                },
                {
                  startVisitWorkspaceName: 'queue-patient-search-start-visit-workspace',
                },
              )
            }
          >
            {t('addProcedureOrder', 'Add Procedure Order')}
          </Button>
        </div>
      </PageHeader>
    </div>
  );
};
