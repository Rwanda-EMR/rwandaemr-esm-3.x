import React, { useCallback, useState } from 'react';
import classNames from 'classnames';
import capitalize from 'lodash-es/capitalize';
import { useTranslation } from 'react-i18next';
import { Button } from '@carbon/react';
import {
  age,
  formatDate,
  parseDate,
  useLayoutType,
  ArrowLeftIcon,
  launchWorkspace2,
  Workspace2,
} from '@openmrs/esm-framework';
import { TestTypeSearch } from './radiology-type-search';
import RadiologyOrderForm from './radiology-order-form.component';
import styles from './add-radiology-order.scss';
import { type RadiologyOrderBasketItem } from '../../../types';
import { PatientWorkspace2DefinitionProps } from '@openmrs/esm-patient-common-lib';

export interface AddRadiologyOrderWorkspaceAdditionalProps {
  order?: RadiologyOrderBasketItem;
}
const AddRadiologyOrderWorkspace: React.FC<
  PatientWorkspace2DefinitionProps<AddRadiologyOrderWorkspaceAdditionalProps, {}>
> = ({ closeWorkspace, workspaceProps: { order }, groupProps: { patient, visitContext, mutateVisitContext } }) => {
  const { t } = useTranslation();

  const [currentLabOrder, setCurrentLabOrder] = useState(order as RadiologyOrderBasketItem);

  const isTablet = useLayoutType() === 'tablet';

  const patientName = `${patient?.name?.[0]?.given?.join(' ')} ${patient?.name?.[0].family}`;

  const cancelOrder = useCallback(() => {
    closeWorkspace();
    launchWorkspace2('order-basket', {}, {}, { patientUuid: patient.id, patient });
  }, [closeWorkspace, patient]);

  return (
    <Workspace2 title={t('addRadiologyOrder', 'Add Radiology Order')}>
      <div className={styles.container}>
        {isTablet && (
          <div className={styles.patientHeader}>
            <span className={styles.bodyShort02}>{patientName}</span>
            <span className={classNames(styles.text02, styles.bodyShort01)}>
              {capitalize(patient?.gender)} &middot; {age(patient?.birthDate)} &middot;{' '}
              <span>
                {formatDate(parseDate(patient?.birthDate), {
                  mode: 'wide',
                  time: false,
                })}
              </span>
            </span>
          </div>
        )}
        {!isTablet && (
          <div className={styles.backButton}>
            <Button
              kind="ghost"
              renderIcon={(props) => <ArrowLeftIcon size={24} {...props} />}
              iconDescription="Return to order basket"
              size="sm"
              onClick={cancelOrder}
            >
              <span>{t('backToOrderBasket', 'Back to order basket')}</span>
            </Button>
          </div>
        )}
        {!currentLabOrder ? (
          <TestTypeSearch openLabForm={setCurrentLabOrder} patient={patient} visit={visitContext} />
        ) : (
          <RadiologyOrderForm initialOrder={currentLabOrder} closeWorkspace={closeWorkspace} patient={patient} />
        )}
      </div>
    </Workspace2>
  );
};

export default AddRadiologyOrderWorkspace;
