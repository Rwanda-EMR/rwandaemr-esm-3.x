import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ExtensionSlot,
  setCurrentVisit,
  showSnackbar,
  type DefaultWorkspaceProps,
  useVisit,
  Workspace2,
  launchWorkspace2,
} from '@openmrs/esm-framework';

import styles from './search-patient-workspace.scss';

const PatientSearchWorkspace2: React.FC<DefaultWorkspaceProps> = ({ closeWorkspace }) => {
  const { t } = useTranslation();
  const [patientUuid, setPatientUuid] = useState<string | undefined>(undefined);
  const { activeVisit, isLoading: isLoadingVisits } = useVisit(patientUuid);

  const launchAddImagingOrderWorkspace = useCallback(
    (patientUuid: string) => {
      if (!activeVisit) {
        showSnackbar({
          kind: 'warning',
          title: t('noActiveVisit', 'No active visit'),
          subtitle: t('noActiveVisitSubtitle', 'Start a visit to add a procedure order.'),
          isLowContrast: true,
          timeoutInMs: 5000,
        });
        launchWorkspace2('start-visit-workspace-form', {
          openedFrom: 'patient-chart-current-visit-summary',
          closeWorkspace,
        });
      }

      setCurrentVisit(patientUuid, activeVisit.uuid);

      launchWorkspace2('procedure-order-form-workspace', {
        patient: activeVisit?.patient,
        patientUuid: activeVisit.patient?.uuid,
        visitContext: activeVisit,
      });
    },
    [activeVisit, t, closeWorkspace],
  );

  useEffect(() => {
    if (patientUuid && !isLoadingVisits) {
      launchAddImagingOrderWorkspace(patientUuid);
    }
  }, [patientUuid, isLoadingVisits, launchAddImagingOrderWorkspace]);

  return (
    <Workspace2 title={t('searchPatient', 'Search Patient')}>
      <div className={styles.container}>
        <ExtensionSlot
          name="patient-search-bar-slot"
          state={{
            selectPatientAction: (patientUuid: string) => {
              setPatientUuid(patientUuid);
            },
            buttonProps: {
              kind: 'primary',
            },
          }}
        />
      </div>
    </Workspace2>
  );
};

export default PatientSearchWorkspace2;
