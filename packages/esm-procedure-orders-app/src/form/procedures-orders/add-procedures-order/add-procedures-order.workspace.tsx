import React, { useCallback, useState } from 'react';
import classNames from 'classnames';
import capitalize from 'lodash-es/capitalize';
import { useTranslation } from 'react-i18next';
import { Button } from '@carbon/react';
import { ArrowLeft } from '@carbon/react/icons';
import {
  age,
  Extension,
  ExtensionSlot,
  formatDate,
  launchWorkspace2,
  parseDate,
  useLayoutType,
  useVisitContextStore,
  Workspace2,
  Workspace2DefinitionProps,
} from '@openmrs/esm-framework';
import {
  type PatientWorkspace2DefinitionProps,
  type OrderBasketItem,
  usePatientChartStore,
} from '@openmrs/esm-patient-common-lib';
import { TestTypeSearch } from './procedures-type-search';
import { ProceduresOrderForm } from './procedures-order-form.component';
import styles from './add-procedures-order.scss';
import { type ProcedureOrderBasketItem } from '../../../types';

export interface AddProcedureOrderWorkspaceAdditionalProps {
  patient: fhir.Patient;
  order?: OrderBasketItem;
  closeWorkspace: Workspace2DefinitionProps['closeWorkspace'];
}

const AddProceduresOrderWorkspace: React.FC<
  Workspace2DefinitionProps<
    AddProcedureOrderWorkspaceAdditionalProps,
    {
      startVisitWorkspaceName: string;
    },
    {}
  >
> = ({ workspaceProps: { order: initialOrder, closeWorkspace, patient }, launchChildWorkspace }) => {
  const { t } = useTranslation();
  const { visitContext } = usePatientChartStore(patient._id as string);
  const [currentLabOrder, setCurrentLabOrder] = useState(initialOrder as ProcedureOrderBasketItem);
  const isTablet = useLayoutType() === 'tablet';
  const patientName = `${patient?.name?.[0]?.given?.join(' ')} ${patient?.name?.[0].family}`;

  const cancelOrder = useCallback(() => {
    closeWorkspace({ discardUnsavedChanges: true });
    launchWorkspace2('order-basket');
  }, [closeWorkspace]);

  return (
    <Workspace2 title={t('addProcedureOrder', 'Add Procedure Order')}>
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
              renderIcon={(props) => <ArrowLeft size={24} {...props} />}
              iconDescription="Return to order basket"
              size="sm"
              onClick={cancelOrder}
            >
              <span>{t('backToOrderBasket', 'Back to order basket')}</span>
            </Button>
          </div>
        )}
        {!currentLabOrder ? (
          <div>
            <TestTypeSearch
              openOrderForm={setCurrentLabOrder}
              patient={patient}
              visit={visitContext}
              closeWorkspace={closeWorkspace}
            />
          </div>
        ) : (
          <div>
            <ProceduresOrderForm initialOrder={currentLabOrder} closeWorkspace={closeWorkspace} patient={patient} />
          </div>
        )}
      </div>
    </Workspace2>
  );
};

export default AddProceduresOrderWorkspace;
