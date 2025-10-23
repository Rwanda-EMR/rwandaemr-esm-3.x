import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './order-price-details.scss';
import {
  StructuredListWrapper,
  StructuredListHead,
  StructuredListRow,
  StructuredListCell,
  StructuredListBody,
  Tile,
  InlineNotification,
  SkeletonText,
} from '@carbon/react';
import { useOrderPrice } from '../api/useOrderPrice';

type PriceInfoOrderProps = {
  orderItemUuid: string;
};

const PriceInfoOrder: React.FC<PriceInfoOrderProps> = ({ orderItemUuid }) => {
  const { t } = useTranslation();
  const { data, error, isLoading } = useOrderPrice(orderItemUuid);

  if (isLoading) {
    return <SkeletonText className={styles.loadingText} width="120px" />;
  }
  if (error || !data) {
    return (
      <InlineNotification kind="warning" title={t('noprice', 'No price configured for this service')} lowContrast />
    );
  }

  return (
    <Tile className={styles.prices}>
      <div className={styles.listContainer}>
        <StructuredListWrapper isCondensed>
          <StructuredListHead>
            <StructuredListRow head>
              <StructuredListCell head className={styles.cell}>
                {t('paymentMethods', 'Payment methods')}
              </StructuredListCell>
              <StructuredListCell head className={styles.cell}>
                {t('prices', 'Prices (Ksh)')}
              </StructuredListCell>
            </StructuredListRow>
          </StructuredListHead>
          <StructuredListBody>
            {data.map((orderItem: any) => (
              <StructuredListRow key={orderItem.uuid}>
                <StructuredListCell className={styles.cell}>{orderItem.category}</StructuredListCell>
                <StructuredListCell className={styles.cell}>{orderItem.fullPrice}</StructuredListCell>
              </StructuredListRow>
            ))}
          </StructuredListBody>
        </StructuredListWrapper>
      </div>
    </Tile>
  );
};

export default PriceInfoOrder;
