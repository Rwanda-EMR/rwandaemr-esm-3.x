import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@carbon/react';
import { ArrowLeft } from '@carbon/react/icons';
import { launchWorkspace2, Workspace2 } from '@openmrs/esm-framework';
import { type PatientWorkspace2DefinitionProps } from '@openmrs/esm-patient-common-lib';
import { MedicalSupplyTypeSearch } from './medical-supply-type-search';
import { MedicalSupplyOrderForm } from './medical-supply-form.component';
import styles from './add-medical-supply-order.scss';
import { type MedicalSupplyOrderBasketItem } from '../../../types';

export interface AddMedicalSupplyOrderWorkspaceAdditionalProps {
  order?: MedicalSupplyOrderBasketItem;
}

const AddMedicalSupplyOrderWorkspace: React.FC<
  PatientWorkspace2DefinitionProps<AddMedicalSupplyOrderWorkspaceAdditionalProps, {}>
> = ({ closeWorkspace, workspaceProps: { order }, groupProps: { patient, visitContext, mutateVisitContext } }) => {
  const { t } = useTranslation();

  const [currentMedicalSupplyOrder, setCurrentMedicalSupplyOrder] = useState(order);

  const cancelOrder = useCallback(() => {
    closeWorkspace();
    launchWorkspace2('order-basket', {}, {}, { patientUuid: patient.id, patient });
  }, [closeWorkspace, patient]);

  if (!currentMedicalSupplyOrder) {
    return (
      <Workspace2 title={t('addMedicalSupplyOrder', 'Add Medical Supply Order')}>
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
        <MedicalSupplyTypeSearch
          openMedicalSupplyForm={setCurrentMedicalSupplyOrder}
          visit={visitContext}
          patient={patient}
        />
      </Workspace2>
    );
  } else {
    return (
      <MedicalSupplyOrderForm
        initialOrder={currentMedicalSupplyOrder}
        closeWorkspace={closeWorkspace}
        patient={patient}
      />
    );
  }
};

export default AddMedicalSupplyOrderWorkspace;
