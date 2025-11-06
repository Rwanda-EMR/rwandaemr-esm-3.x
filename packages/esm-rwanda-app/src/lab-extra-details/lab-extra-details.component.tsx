import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Order } from '@openmrs/esm-patient-common-lib';
import { Button, ModalBody, ModalFooter, ModalHeader, TextInput, Layer } from '@carbon/react';
import styles from './lab-extra-details.scss';
import { useLabEncounters, updateLabOrder } from './lab-extra-details.resource';
import { showSnackbar } from '@openmrs/esm-styleguide';
import { Config, restBaseUrl, useAbortController, useConfig, useSession } from '@openmrs/esm-framework';
import useSWR, { mutate } from 'swr';

interface LabExtraDetailsComponentProps {
  closeModal: () => void;
  order: Order;
}
export const LabExtraDetailsComponent: React.FC<LabExtraDetailsComponentProps> = ({ closeModal, order }) => {
  const { t } = useTranslation();
  const currentUser = useSession();
  const [labId, setLabId] = useState('');
  const [labPerson, setLabPerson] = useState(currentUser?.user?.person?.display || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { data, isLoading, isError } = useLabEncounters(order?.patient?.uuid ?? '');
  const abortController = useAbortController();
  const { laboratoryOrderTypeUuid } = useConfig<Config>();

  const handleSubmit = async () => {
    if (!labId.trim() || !labPerson.trim()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const updatePromises = data.map((labOrder) =>
        updateLabOrder(
          labOrder.uuid,
          {
            accessionNumber: labId,
            fulfillerComment: labPerson,
          },
          abortController,
        ),
      );

      await Promise.all(updatePromises);
      // Revalidate SWR cache for this order after update
      mutate(
        (key) =>
          typeof key === 'string' && key.startsWith(`${restBaseUrl}/order?orderTypes=${laboratoryOrderTypeUuid}`),
        undefined,
        { revalidate: true },
      );
      closeModal();
      window.location.reload();
      showSnackbar({
        isLowContrast: true,
        kind: 'success',
        subtitle: t('labOrdersUpdated', 'Lab orders updated successfully'),
        title: t('labOrdersUpdated', 'Lab orders updated'),
      });
    } catch (error) {
      console.error('Error updating lab orders:', error);
      showSnackbar({
        isLowContrast: true,
        kind: 'error',
        subtitle: t('labOrdersUpdateFailed', 'Lab orders update failed'),
        title: t('labOrdersUpdateFailed', 'Lab orders update failed'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <ModalHeader closeModal={closeModal} title={t('addLabCodeAndAssignee', 'Add lab code and assignee')} />
      <ModalBody>
        <Layer>
          <p className={styles.section}>{`${t('testType', 'Test type')}: ${order.concept?.display}`}</p>
        </Layer>
        <br />
        <Layer>
          <TextInput
            labelText={t('labCode', 'Lab code')}
            id="labCode"
            value={labId}
            onChange={(e) => setLabId(e.target.value)}
            invalid={!labId.trim() && isSubmitting}
            invalidText={t('labCodeRequired', 'Lab code is required')}
          />
          <TextInput
            labelText={t('labPerson', 'Lab person')}
            id="labPerson"
            value={labPerson}
            onChange={(e) => setLabPerson(e.target.value)}
            invalid={!labPerson.trim() && isSubmitting}
            invalidText={t('labPersonRequired', 'Lab person is required')}
          />
        </Layer>
      </ModalBody>
      <ModalFooter>
        <Button kind="secondary" onClick={closeModal}>
          {t('discard', 'Discard')}
        </Button>
        <Button type="submit" onClick={handleSubmit} disabled={isSubmitting}>
          {t('updateLabRequest', 'Update lab request')}
        </Button>
      </ModalFooter>
    </div>
  );
};

export default LabExtraDetailsComponent;
