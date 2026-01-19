import React, { useCallback } from 'react';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import { TFunction, useTranslation } from 'react-i18next';
import { Calendar, Hospital } from '@carbon/react/icons';
import { Button } from '@carbon/react';
import {
  closeWorkspace,
  ExtensionSlot,
  isDesktop,
  launchWorkspace2,
  navigate,
  useLayoutType,
  type Workspace2DefinitionProps,
} from '@openmrs/esm-framework';
import { spaHomePage } from '../constants';
import { useSelectedDateContext } from '../hooks/selected-date-context';
import styles from './metrics-header.scss';

dayjs.extend(isToday);

interface MetricsHeaderProps {
  onAppointmentCreated?: () => void;
}

const MetricsHeader: React.FC<MetricsHeaderProps> = ({ onAppointmentCreated }) => {
  const { t } = useTranslation();
  const { selectedDate } = useSelectedDateContext();
  const layout = useLayoutType();
  const responsiveSize = isDesktop(layout) ? 'sm' : 'md';

  const launchCreateAppointmentForm = useCallback(
    async (patient) => {
      const props = {
        patientUuid: patient,
        context: 'creating',
        mutate: onAppointmentCreated || (() => {}), // Use the prop with fallback
      };
      closeWorkspace('patient-search-workspace');
      launchWorkspace2('appointments-form-workspace', { ...props });
    },
    [onAppointmentCreated],
  );

  return (
    <div className={styles.metricsContainer}>
      <span className={styles.metricsTitle}>{t('appointmentMetrics', 'Appointment metrics')}</span>
      <div className={styles.metricsContent}>
        <Button
          kind="tertiary"
          renderIcon={Calendar}
          size={responsiveSize}
          onClick={() =>
            navigate({ to: `${spaHomePage}/appointments/calendar/${dayjs(selectedDate).format('YYYY-MM-DD')}` })
          }
        >
          {t('appointmentsCalendar', 'Appointments calendar')}
        </Button>
        <ExtensionSlot
          name="patient-search-button-slot"
          state={{
            selectPatientAction: launchCreateAppointmentForm,
            buttonText: t('createNewAppointment', 'Create new appointment'),
            overlayHeader: t('createNewAppointment', 'Create new appointment'),
            buttonProps: {
              kind: 'primary',
              renderIcon: (props) => <Hospital size={32} {...props} />,
              size: responsiveSize,
            },
          }}
        />
      </div>
    </div>
  );
};

export default MetricsHeader;
