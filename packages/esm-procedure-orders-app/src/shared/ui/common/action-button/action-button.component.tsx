import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@carbon/react';
import { showModal, launchWorkspace2 } from '@openmrs/esm-framework';
import { type Result } from '../../../../types';
import styles from './action-button.scss';

type ActionButtonProps = {
  action: {
    actionName: string;
  };
  order: Result;
  patientUuid: string;
};

const ActionButton: React.FC<ActionButtonProps> = ({ action, order, patientUuid }) => {
  const { t } = useTranslation();

  const handleOpenProcedureResultForm = () => {
    launchWorkspace2('procedure-report-form-workspace', {
      patientUuid,
      order,
    });
  };
  switch (action.actionName) {
    case 'add-procedure-to-worklist-dialog':
      return (
        <Button
          kind="primary"
          onClick={() => {
            const dispose = showModal(action.actionName, {
              closeModal: () => dispose(),
              order: order,
            });
          }}
          size="md"
          className={styles.actionButtons}
        >
          {t('pickProcedure', 'Pick Procedure')}
        </Button>
      );

    case 'postProcedureResultForm':
      return (
        <Button kind="primary" onClick={handleOpenProcedureResultForm} size="md" className={styles.actionButtons}>
          {t('procedureResultForm', 'Procedure Result Form')}
        </Button>
      );

    case 'reject-procedure-order-dialog':
      return (
        <Button
          kind={action.actionName === 'reject-procedure-order-dialog' ? 'danger' : 'tertiary'}
          onClick={() => {
            const dispose = showModal(action.actionName, {
              closeModal: () => dispose(),
              order: order,
            });
          }}
          size="md"
          className={styles.actionButtons}
        >
          {t(
            action.actionName.replace(/-/g, ''),
            action.actionName
              .split('-')
              .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
              .join(' ')
              .replace('Modal', ''),
          )}
        </Button>
      );

    default:
      return null;
  }
};

export default ActionButton;
