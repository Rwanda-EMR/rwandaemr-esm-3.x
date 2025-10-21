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
  TextInput,
  TextArea,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from '@carbon/react';
import { showSnackbar } from '@openmrs/esm-framework';
import { createHopService, updateHopService, type HopService } from '../api/billing';
import styles from './service-form-modal.scss';

interface ServiceFormModalProps {
  onClose: () => void;
  onSuccess?: () => void;
  service?: HopService;
  isEditMode?: boolean;
}

// Validation schema
const serviceSchema = z.object({
  name: z.string().min(1, 'Service name is required').max(100, 'Service name must be less than 100 characters'),
  description: z.string().min(1, 'Description is required').max(500, 'Description must be less than 500 characters'),
});

type ServiceFormData = z.infer<typeof serviceSchema>;

const ServiceFormModal: React.FC<ServiceFormModalProps> = ({ onClose, onSuccess, service, isEditMode = false }) => {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<ServiceFormData>({
    mode: 'onChange',
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: service?.name || '',
      description: service?.description || '',
    },
  });

  const onSubmit: SubmitHandler<ServiceFormData> = async (data) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const serviceData = {
        name: data.name,
        description: data.description,
      };

      if (isEditMode && service?.serviceId) {
        await updateHopService(service.serviceId, serviceData);
        showSnackbar({
          title: t('serviceUpdated', 'Service updated'),
          subtitle: t('serviceUpdatedSuccessfully', 'Service "{{name}}" has been updated successfully', {
            name: data.name,
          }),
          kind: 'success',
        });
      } else {
        await createHopService(serviceData);
        showSnackbar({
          title: t('serviceCreated', 'Service created'),
          subtitle: t('serviceCreatedSuccessfully', 'Service "{{name}}" has been created successfully', {
            name: data.name,
          }),
          kind: 'success',
        });
      }

      onSuccess?.();
      onClose();
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.error?.message ||
        error?.message ||
        t(
          isEditMode ? 'errorUpdatingService' : 'errorCreatingService',
          isEditMode ? 'An error occurred while updating the service' : 'An error occurred while creating the service',
        );

      setSubmitError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <React.Fragment>
      <ModalHeader closeModal={onClose} className={styles.modalHeader}>
        <h3>{isEditMode ? t('editService', 'Edit Service') : t('addService', 'Add Service')}</h3>
      </ModalHeader>

      <ModalBody>
        <form className={styles.form}>
          <div className={styles.formGroup}>
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <TextInput
                  id="service-name"
                  labelText={t('serviceName', 'Service Name')}
                  placeholder={t('enterServiceName', 'Enter service name')}
                  invalid={!!errors.name}
                  invalidText={errors.name?.message}
                  {...field}
                />
              )}
            />
          </div>

          <div className={styles.formGroup}>
            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <TextArea
                  id="service-description"
                  labelText={t('description', 'Description')}
                  placeholder={t('enterServiceDescription', 'Enter service description')}
                  rows={4}
                  invalid={!!errors.description}
                  invalidText={errors.description?.message}
                  {...field}
                />
              )}
            />
          </div>

          {submitError && (
            <InlineNotification
              kind="error"
              lowContrast
              title={t('errorCreatingService', 'Error creating service')}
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
            kind="primary"
            onClick={handleSubmit(onSubmit)}
            disabled={!isValid || isSubmitting}
          >
            {isSubmitting ? (
              <InlineLoading description={isEditMode ? t('updating', 'Updating...') : t('creating', 'Creating...')} />
            ) : isEditMode ? (
              t('updateService', 'Update Service')
            ) : (
              t('createService', 'Create Service')
            )}
          </Button>
        </ButtonSet>
      </ModalFooter>
    </React.Fragment>
  );
};

export default ServiceFormModal;
