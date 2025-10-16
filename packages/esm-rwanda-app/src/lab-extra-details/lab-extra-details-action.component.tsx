import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@carbon/react';
import { showModal } from '@openmrs/esm-framework';
import { type Order } from '@openmrs/esm-patient-common-lib';
import styles from './lab-extra-details-action.scss';

interface LabExtraDetailsActionMenuProps {
  order: Order;
}

const LabExtraDetailsAction: React.FC<LabExtraDetailsActionMenuProps> = ({ order }) => {
  const { t } = useTranslation();
  const unsupportedStatuses = ['COMPLETED', 'DECLINED', 'IN_PROGRESS'];

  const launchModal = useCallback(() => {
    const dispose = showModal('lab-extra-details-modal', {
      closeModal: () => dispose(),
      order,
    });
  }, [order]);

  if (order.fulfillerComment) {
    return (
      <>
        <p style={{ fontWeight: 'bold', fontSize: '0.8rem' }}>{t('labOrderDetails', 'Lab Order Details')} : </p>
        <p style={{ fontWeight: 'bold', fontSize: '0.8rem' }}>{t('personAssigned', 'Person assigned')}</p>
        <p style={{ fontSize: '0.8rem' }}>{order.fulfillerComment} : </p>
        <p style={{ fontWeight: 'bold', fontSize: '0.8rem' }}>{t('accessionNumber', 'Accession Number')}</p>
        <p style={{ fontSize: '0.8rem' }}>{order.accessionNumber}</p>
      </>
    );
  }

  return (
    <Button
      className={styles.actionButton}
      disabled={unsupportedStatuses.includes(order.fulfillerStatus)}
      size="sm"
      kind="secondary"
      key={order.uuid}
      onClick={launchModal}
    >
      {t('addLabOrderDetails', 'Add lab order details')}
    </Button>
  );
};

export default LabExtraDetailsAction;
