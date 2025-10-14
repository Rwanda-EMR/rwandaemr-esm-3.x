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
import { createDepartment } from '../api/billing';
import styles from './department-form-modal.scss';

interface DepartmentFormModalProps {
  onClose: () => void;
  onSuccess?: () => void;
}

// Validation schema
const departmentSchema = z.object({
  name: z.string().min(1, 'Department name is required').max(100, 'Department name must be less than 100 characters'),
  description: z.string().min(1, 'Description is required').max(500, 'Description must be less than 500 characters'),
});

type DepartmentFormData = z.infer<typeof departmentSchema>;

const DepartmentFormModal: React.FC<DepartmentFormModalProps> = ({ onClose, onSuccess }) => {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<DepartmentFormData>({
    mode: 'onChange',
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  const onSubmit: SubmitHandler<DepartmentFormData> = async (data) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Ensure data is properly typed with required fields
      const departmentData = {
        name: data.name,
        description: data.description,
      };

      await createDepartment(departmentData);

      showSnackbar({
        title: t('departmentCreated', 'Department created'),
        subtitle: t('departmentCreatedSuccessfully', 'Department "{{name}}" has been created successfully', {
          name: data.name,
        }),
        kind: 'success',
      });

      // Trigger any callback for success (e.g., refresh department list)
      onSuccess?.();

      // Close the modal
      onClose();
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.error?.message ||
        error?.message ||
        t('errorCreatingDepartment', 'An error occurred while creating the department');

      setSubmitError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <React.Fragment>
      <ModalHeader closeModal={onClose} className={styles.modalHeader}>
        <h3>{t('addDepartment', 'Add Department')}</h3>
      </ModalHeader>

      <ModalBody>
        <form className={styles.form}>
          <div className={styles.formGroup}>
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <TextInput
                  id="department-name"
                  labelText={t('departmentName', 'Department Name')}
                  placeholder={t('enterDepartmentName', 'Enter department name')}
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
                  id="department-description"
                  labelText={t('description', 'Description')}
                  placeholder={t('enterDepartmentDescription', 'Enter department description')}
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
              title={t('errorCreatingDepartment', 'Error creating department')}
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
              <InlineLoading description={t('creating', 'Creating...')} />
            ) : (
              t('createDepartment', 'Create Department')
            )}
          </Button>
        </ButtonSet>
      </ModalFooter>
    </React.Fragment>
  );
};

export default DepartmentFormModal;
