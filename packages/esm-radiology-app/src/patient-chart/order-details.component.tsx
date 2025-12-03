import React from 'react';
import styles from './summary.scss';
import { useTranslation } from 'react-i18next';
import { useAttachmentConceptsForPatient } from './attachments.resource';

interface OrderDetailsComponentProps {
  order: any;
}

const OrderDetailsComponent: React.FC<OrderDetailsComponentProps> = ({ order }) => {
  const { t } = useTranslation();
  const procedure = order?.procedures?.[0] ?? {};
  const { attachments } = useAttachmentConceptsForPatient(order?.patient?.uuid, order?.uuid);

  return (
    <div className={styles.container}>
      <div className={styles.orderDetails}>
        <div className={styles.detailRow}>
          <div className={styles.detailLabel}>{t('procedureName', 'Procedure name')}</div>
          <div className={styles.detailValue}>{order?.concept?.display || '-'}</div>
        </div>

        <div className={styles.detailRow}>
          <div className={styles.detailLabel}>{t('procedureStatus', 'Procedure status')}</div>
          <div className={styles.detailValue}>{procedure?.status || '-'}</div>
        </div>

        <div className={styles.detailRow}>
          <div className={styles.detailLabel}>{t('procedureReport', 'Procedure report')}</div>
          <div className={styles.detailValue}>{procedure?.procedureReport || '-'}</div>
        </div>

        <div className={styles.detailRow}>
          <div className={styles.detailLabel}>{t('procedureReason', 'Procedure reason')}</div>
          <div className={styles.detailValue}>{procedure?.procedureReason || '-'}</div>
        </div>
        <div className={styles.detailRow}>
          <div className={styles.detailLabel}>{t('scheduledDate', 'Scheduled date')}</div>
          <div className={styles.detailValue}>
            {procedure?.scheduledDate ? new Date(procedure.scheduledDate).toLocaleDateString() : '-'}
          </div>
        </div>
        {attachments?.[0]?.value?.links?.uri && (
          <div className={styles.detailRow}>
            <div className={styles.detailLabel}>{t('procedureAttachment', 'Procedure attachment')}</div>
            <div className={styles.detailValue}>
              <a href={attachments?.[0]?.value?.links?.uri} download>
                {t('viewAttachment', 'View attachment')}
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderDetailsComponent;
