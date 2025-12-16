import React, { useCallback, useEffect, useMemo, useState } from 'react';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { Button, Tile } from '@carbon/react';
import {
  useLayoutType,
  closeWorkspace,
  AddIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  Visit,
  launchWorkspace2,
} from '@openmrs/esm-framework';
import { type OrderBasketItem, useOrderBasket } from '@openmrs/esm-patient-common-lib';
import { RadiologyOrderBasketItemTile } from './radiology-order-basket-item-tile.component';
import { prepRadiologyOrderPostData } from '../api';
import ImagingIcon from './radiology-icon.component';
import styles from './radiology-order-basket-panel.scss';
import { type RadiologyOrderBasketItem } from '../../../types';

export interface RadiologyOrderBasketPanelExtensionProps {
  patient: fhir.Patient;
}
export default function RadiologyOrderBasketPanelExtension({ patient }: RadiologyOrderBasketPanelExtensionProps) {
  const { t } = useTranslation();
  const isTablet = useLayoutType() === 'tablet';
  const { orders, setOrders } = useOrderBasket<RadiologyOrderBasketItem>(
    patient,
    'radiology',
    prepRadiologyOrderPostData,
  );
  const [isExpanded, setIsExpanded] = useState(orders.length > 0);
  const {
    incompleteOrderBasketItems,
    newOrderBasketItems,
    renewedOrderBasketItems,
    revisedOrderBasketItems,
    discontinuedOrderBasketItems,
  } = useMemo(() => {
    const incompleteOrderBasketItems: Array<RadiologyOrderBasketItem> = [];
    const newOrderBasketItems: Array<RadiologyOrderBasketItem> = [];
    const renewedOrderBasketItems: Array<RadiologyOrderBasketItem> = [];
    const revisedOrderBasketItems: Array<RadiologyOrderBasketItem> = [];
    const discontinuedOrderBasketItems: Array<RadiologyOrderBasketItem> = [];

    orders.forEach((order) => {
      if (order?.isOrderIncomplete) {
        incompleteOrderBasketItems.push(order);
      } else if (order?.action === 'NEW') {
        newOrderBasketItems.push(order);
      } else if (order?.action === 'RENEW') {
        renewedOrderBasketItems.push(order);
      } else if (order?.action === 'REVISE') {
        revisedOrderBasketItems.push(order);
      } else if (order?.action === 'DISCONTINUE') {
        discontinuedOrderBasketItems.push(order);
      }
    });

    return {
      incompleteOrderBasketItems,
      newOrderBasketItems,
      renewedOrderBasketItems,
      revisedOrderBasketItems,
      discontinuedOrderBasketItems,
    };
  }, [orders]);

  const openNewRadiologyForm = useCallback(() => {
    launchWorkspace2(
      'add-radiology-order-workspace',
      {},
      {},
      {
        patientUuid: patient?.id,
        patient,
      },
    );
  }, [patient]);

  const openEditRadiologyForm = useCallback(
    (order: OrderBasketItem) => {
      closeWorkspace('order-basket', {
        ignoreChanges: true,
        onWorkspaceClose: () =>
          launchWorkspace2('add-radiology-order-workspace', {}, {}, { patientUuid: patient.id, patient, order }),
      });
    },
    [patient],
  );

  const removeLabOrder = useCallback(
    (order: RadiologyOrderBasketItem) => {
      const newOrders = [...orders];
      newOrders.splice(orders.indexOf(order), 1);
      setOrders(newOrders);
    },
    [orders, setOrders],
  );

  useEffect(() => {
    setIsExpanded(orders.length > 0);
  }, [orders]);

  return (
    <Tile
      className={classNames(isTablet ? styles.tabletTile : styles.desktopTile, {
        [styles.collapsedTile]: !isExpanded,
      })}
    >
      <div className={styles.container}>
        <div className={styles.iconAndLabel}>
          <ImagingIcon isTablet={isTablet} />
          <h4 className={styles.heading}>{`${t('radiologyOrders', 'Radiology orders')} (${orders.length})`}</h4>
        </div>
        <div className={styles.buttonContainer}>
          <Button
            kind="ghost"
            renderIcon={(props) => <AddIcon size={16} {...props} />}
            iconDescription="Add radiology order"
            onClick={openNewRadiologyForm}
            size={isTablet ? 'md' : 'sm'}
          >
            {t('add', 'Add')}
          </Button>
          <Button
            className={styles.chevron}
            hasIconOnly
            kind="ghost"
            renderIcon={(props) =>
              isExpanded ? <ChevronUpIcon size={16} {...props} /> : <ChevronDownIcon size={16} {...props} />
            }
            iconDescription="View"
            disabled={orders.length === 0}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {t('add', 'Add')}
          </Button>
        </div>
      </div>
      {isExpanded && (
        <>
          {orders.length > 0 && (
            <>
              {incompleteOrderBasketItems.length > 0 && (
                <>
                  {incompleteOrderBasketItems.map((order) => (
                    <RadiologyOrderBasketItemTile
                      key={order.uuid}
                      orderBasketItem={order}
                      onItemClick={() => openEditRadiologyForm(order)}
                      onRemoveClick={() => removeLabOrder(order)}
                    />
                  ))}
                </>
              )}
              {newOrderBasketItems.length > 0 && (
                <>
                  {newOrderBasketItems.map((order) => (
                    <RadiologyOrderBasketItemTile
                      key={order.uuid}
                      orderBasketItem={order}
                      onItemClick={() => openEditRadiologyForm(order)}
                      onRemoveClick={() => removeLabOrder(order)}
                    />
                  ))}
                </>
              )}

              {renewedOrderBasketItems.length > 0 && (
                <>
                  {renewedOrderBasketItems.map((order) => (
                    <RadiologyOrderBasketItemTile
                      key={order.uuid}
                      orderBasketItem={order}
                      onItemClick={() => openEditRadiologyForm(order)}
                      onRemoveClick={() => removeLabOrder(order)}
                    />
                  ))}
                </>
              )}

              {revisedOrderBasketItems.length > 0 && (
                <>
                  {revisedOrderBasketItems.map((order) => (
                    <RadiologyOrderBasketItemTile
                      key={order.uuid}
                      orderBasketItem={order}
                      onItemClick={() => openEditRadiologyForm(order)}
                      onRemoveClick={() => removeLabOrder(order)}
                    />
                  ))}
                </>
              )}

              {discontinuedOrderBasketItems.length > 0 && (
                <>
                  {discontinuedOrderBasketItems.map((order) => (
                    <RadiologyOrderBasketItemTile
                      key={order.uuid}
                      orderBasketItem={order}
                      onItemClick={() => openEditRadiologyForm(order)}
                      onRemoveClick={() => removeLabOrder(order)}
                    />
                  ))}
                </>
              )}
            </>
          )}
        </>
      )}
    </Tile>
  );
}
