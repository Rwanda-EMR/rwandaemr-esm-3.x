import React, { useState } from 'react';
import { useForm, Controller, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import {
  Button,
  ButtonSet,
  InlineLoading,
  InlineNotification,
  TextArea,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from '@carbon/react';
import { showSnackbar } from '@openmrs/esm-framework';
import { voidInsurance, type Insurance } from '../api/billing';
import styles from './insurance-form-modal.scss';

interface VoidInsuranceConfirmationModalProps {
  onClose: () => void;
  onSuccess?: () => void;
  insurance: Insurance;
}

// Validation schema
const voidInsuranceSchema = z.object({
  voidReason: z.string().min(1, 'Void reason is required').max(255, 'Void reason must be less than 255 characters'),
});

type VoidInsuranceFormData = z.infer<typeof voidInsuranceSchema>;

const VoidInsuranceConfirmationModal: React.FC<VoidInsuranceConfirmationModalProps> = ({
  onClose,
  onSuccess,
  insurance,
}) => {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<VoidInsuranceFormData>({
    resolver: zodResolver(voidInsuranceSchema),
    defaultValues: {
      voidReason: '',
    },
  });

  const onSubmit: SubmitHandler<VoidInsuranceFormData> = async (data) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result = await voidInsurance(insurance.insuranceId, data.voidReason.trim());

      // Check if the API call actually succeeded
      if (result) {
        showSnackbar({
          title: t('insuranceVoided', 'Insurance voided'),
          subtitle: t('insuranceVoidedSuccessfully', 'Insurance "{{name}}" has been voided successfully', {
            name: insurance.name,
          }),
          kind: 'success',
        });

        onSuccess?.();
        onClose();
      } else {
        setSubmitError(t('errorVoidingInsurance', 'An error occurred while voiding the insurance'));
      }
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.error?.message ||
        error?.message ||
        t('errorVoidingInsurance', 'An error occurred while voiding the insurance');

      setSubmitError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <React.Fragment>
      <ModalHeader closeModal={onClose} className={styles.modalHeader}>
        <h3>{t('voidInsurance', 'Void Insurance')}</h3>
      </ModalHeader>

      <ModalBody>
        <div className={styles.confirmationText}>
          <p>
            {t(
              'voidInsuranceConfirmation',
              'Are you sure you want to void the insurance "{{name}}"? This action cannot be undone.',
              { name: insurance.name },
            )}
          </p>
        </div>

        <form className={styles.form}>
          {/* Void Reason */}
          <div className={styles.formGroup}>
            <Controller
              name="voidReason"
              control={control}
              render={({ field }) => (
                <TextArea
                  id="void-reason"
                  labelText={t('voidReason', 'Reason for voiding *')}
                  placeholder={t('enterVoidReason', 'Enter the reason for voiding this insurance')}
                  invalid={!!errors.voidReason}
                  invalidText={errors.voidReason?.message}
                  rows={4}
                  {...field}
                />
              )}
            />
          </div>

          {submitError && (
            <InlineNotification
              kind="error"
              lowContrast
              title={t('errorVoidingInsurance', 'Error voiding insurance')}
              subtitle={submitError}
              role="alert"
              className={styles.errorNotification}
            />
          )}
        </form>
      </ModalBody>

      <ModalFooter className={styles.modalFooter}>
        <ButtonSet className={styles.buttonSet}>
          <Button className={styles.button} kind="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('cancel', 'Cancel')}
          </Button>

          <Button
            className={styles.button}
            kind="danger"
            onClick={handleSubmit(onSubmit)}
            disabled={!isValid || isSubmitting}
          >
            {isSubmitting ? (
              <InlineLoading description={t('voiding', 'Voiding...')} />
            ) : (
              t('voidInsurance', 'Void Insurance')
            )}
          </Button>
        </ButtonSet>
      </ModalFooter>
    </React.Fragment>
  );
};

export default VoidInsuranceConfirmationModal;
