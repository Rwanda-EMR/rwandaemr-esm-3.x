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
  billableItem?: any;
};

const PriceInfoOrder: React.FC<PriceInfoOrderProps> = ({ orderItemUuid, billableItem }) => {
  const { t } = useTranslation();
  const { data, error, isLoading } = useOrderPrice(orderItemUuid);

  if (isLoading) {
    return <p className={styles.loadingText}>Loading price...</p>;
  }
  if (error || !data) {
    return (
      <InlineNotification kind="warning" title={t('noprice', 'No price configured for this service')} lowContrast />
    );
  }

  return (
    <Tile id="" className={styles.prices}>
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
            {billableItem.servicePrices.map((priceItem: any) => (
              <StructuredListRow key={priceItem.uuid}>
                <StructuredListCell className={styles.cell}>{priceItem.paymentMode.name}</StructuredListCell>
                <StructuredListCell className={styles.cell}>{priceItem.price}</StructuredListCell>
              </StructuredListRow>
            ))}
          </StructuredListBody>
        </StructuredListWrapper>
      </div>
    </Tile>
  );
};

export default PriceInfoOrder;
