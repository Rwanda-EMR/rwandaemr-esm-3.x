import React, { useState, useMemo } from 'react';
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
  ComboBox,
  DatePicker,
  DatePickerInput,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Accordion,
  AccordionItem,
} from '@carbon/react';
import { showSnackbar, openmrsFetch } from '@openmrs/esm-framework';
import { createInsurance, updateInsurance, type Insurance } from '../api/billing';
import useSWR from 'swr';
import styles from './insurance-form-modal.scss';

interface InsuranceFormModalProps {
  onClose: () => void;
  onSuccess?: () => void;
  insurance?: Insurance;
  isEditMode?: boolean;
  existingInsurances?: Insurance[];
}

// Validation schema
const insuranceSchema = z
  .object({
    name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
    insuranceCategory: z.string().min(1, 'Insurance category is required'),
    address: z.string().min(1, 'Address is required').max(255, 'Address must be less than 255 characters'),
    phone: z.string().min(1, 'Phone is required').max(20, 'Phone must be less than 20 characters'),
    rate: z
      .string()
      .refine(
        (val) => val === '' || (!isNaN(Number(val)) && Number(val) >= 0 && Number(val) <= 1),
        'Rate must be a decimal between 0 and 1',
      ),
    flatFee: z
      .string()
      .refine((val) => val === '' || (!isNaN(Number(val)) && Number(val) >= 0), 'Flat fee must be a positive number'),
    startDate: z.string().min(1, 'Start date is required'),
    conceptUuid: z.string().optional(),
  })
  .refine((data) => (data.rate !== '' && data.rate !== '0') || (data.flatFee !== '' && data.flatFee !== '0'), {
    message: 'Either rate or flat fee must be provided',
    path: ['rate'],
  })
  .refine(
    (data) => {
      const hasRate = data.rate !== '' && data.rate !== '0';
      const hasFlatFee = data.flatFee !== '' && data.flatFee !== '0';
      return !(hasRate && hasFlatFee);
    },
    {
      message: 'Cannot provide both rate and flat fee. Please choose one.',
      path: ['flatFee'],
    },
  );

type InsuranceFormData = z.infer<typeof insuranceSchema>;

// Concept search hook
const useConceptSearch = (searchTerm: string) => {
  const { data, error } = useSWR(
    searchTerm && searchTerm.length >= 2
      ? `/ws/rest/v1/concept?q=${encodeURIComponent(searchTerm)}&v=custom:(uuid,display,name)`
      : null,
    (url) => openmrsFetch(url).then((res) => res.data),
    {
      revalidateOnFocus: false,
      dedupingInterval: 300000, // 5 minutes
    },
  );

  return {
    concepts: data?.results || [],
    isLoading: !error && !data && searchTerm?.length >= 2,
    error,
  };
};

const InsuranceFormModal: React.FC<InsuranceFormModalProps> = ({
  onClose,
  onSuccess,
  insurance,
  isEditMode = false,
  existingInsurances = [],
}) => {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [conceptSearchTerm, setConceptSearchTerm] = useState(insurance?.concept?.display || '');

  const { concepts, isLoading: isLoadingConcepts } = useConceptSearch(conceptSearchTerm);

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
    watch,
    setValue,
    clearErrors,
    trigger,
  } = useForm<InsuranceFormData>({
    mode: 'onChange',
    resolver: zodResolver(insuranceSchema),
    defaultValues: {
      name: insurance?.name || '',
      insuranceCategory: insurance?.category || '',
      address: insurance?.address || '',
      phone: insurance?.phone || '',
      rate: insurance?.rate?.toString() || '',
      flatFee: insurance?.flatFee || '',
      startDate: insurance ? new Date().toISOString().split('T')[0] : new Date().toISOString().split('T')[0], // Default to today for both create and edit
      conceptUuid: insurance?.concept?.uuid || '',
    },
  });

  const selectedConceptUuid = watch('conceptUuid');
  const rateValue = watch('rate');
  const flatFeeValue = watch('flatFee');
  const selectedConcept = useMemo(() => {
    if (!selectedConceptUuid || !concepts.length) {
      return null;
    }
    return concepts.find((c) => c.uuid === selectedConceptUuid);
  }, [selectedConceptUuid, concepts]);

  const onSubmit: SubmitHandler<InsuranceFormData> = async (data) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Format start date as ISO string with timezone
      const startDate = new Date(data.startDate);
      const isoStartDate = startDate.toISOString().replace('Z', '+0000');

      const insuranceData = {
        name: data.name.trim(),
        address: data.address.trim(),
        phone: data.phone.trim(),
        ...(selectedConcept && {
          concept: { uuid: selectedConcept.uuid },
        }),
        rates: [
          {
            rate: data.rate && data.rate !== '0' ? parseFloat(data.rate) : 0,
            flatFee: data.flatFee && data.flatFee !== '0' ? parseFloat(data.flatFee) : 0,
            startDate: isoStartDate,
            endDate: null,
          },
        ],
        categories: [],
      };

      let result;
      if (isEditMode && insurance) {
        // Cast to any to match the new API payload structure
        result = await updateInsurance(insurance.insuranceId, insuranceData as any);
      } else {
        // Cast to any to match the new API payload structure
        result = await createInsurance(insuranceData as any);
      }

      // Check if the API call actually succeeded (errorHandler.wrapAsync returns null on error)
      if (result) {
        // Only show success message and close modal if we got a valid result
        showSnackbar({
          title: isEditMode ? t('insuranceUpdated', 'Insurance updated') : t('insuranceCreated', 'Insurance created'),
          subtitle: t(
            isEditMode ? 'insuranceUpdatedSuccessfully' : 'insuranceCreatedSuccessfully',
            isEditMode
              ? 'Insurance "{{name}}" has been updated successfully'
              : 'Insurance "{{name}}" has been created successfully',
            {
              name: data.name,
            },
          ),
          kind: 'success',
        });

        onSuccess?.();
        onClose();
      } else {
        // API call failed but didn't throw - set error message
        setSubmitError(
          t(
            isEditMode ? 'errorUpdatingInsurance' : 'errorCreatingInsurance',
            isEditMode
              ? 'An error occurred while updating the insurance'
              : 'An error occurred while creating the insurance',
          ),
        );
      }
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.error?.message ||
        error?.message ||
        t(
          isEditMode ? 'errorUpdatingInsurance' : 'errorCreatingInsurance',
          isEditMode
            ? 'An error occurred while updating the insurance'
            : 'An error occurred while creating the insurance',
        );

      setSubmitError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const conceptOptions = useMemo(() => {
    if (!concepts.length) {
      return [];
    }
    return concepts.map((concept) => ({
      id: concept.uuid,
      text: concept.display,
      value: concept.uuid,
    }));
  }, [concepts]);

  // Generate category options from existing insurance data
  const categoryOptions = useMemo(() => {
    // Extract unique categories from existing insurances
    const uniqueCategories = [
      ...new Set(
        existingInsurances.map((ins) => ins.category).filter((category) => category && category.trim() !== ''),
      ),
    ];

    // Convert to ComboBox format
    return uniqueCategories.map((category) => ({
      id: category,
      text: category,
      value: category,
    }));
  }, [existingInsurances]);

  return (
    <React.Fragment>
      <ModalHeader closeModal={onClose} className={styles.modalHeader}>
        <h3>{isEditMode ? t('editInsurance', 'Edit Insurance') : t('addInsurance', 'Add Insurance')}</h3>
      </ModalHeader>

      <ModalBody>
        <form className={styles.form}>
          {/* Name */}
          <div className={styles.formGroup}>
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <TextInput
                  id="insurance-name"
                  labelText={t('name', 'Name')}
                  placeholder={t('enterInsuranceName', 'Enter insurance name')}
                  invalid={!!errors.name}
                  invalidText={errors.name?.message}
                  {...field}
                />
              )}
            />
          </div>

          {/* Insurance Category */}
          <div className={styles.formGroup}>
            <Controller
              name="insuranceCategory"
              control={control}
              render={({ field }) => (
                <ComboBox
                  id="insurance-category"
                  titleText={t('insuranceCategory', 'Insurance Category')}
                  placeholder={t('selectOrTypeInsuranceCategory', 'Select or type insurance category')}
                  items={categoryOptions}
                  itemToString={(item: any) => (item ? item.text : '')}
                  onInputChange={(inputValue) => {
                    // Allow custom input for new categories
                    field.onChange(inputValue);
                  }}
                  onChange={({ selectedItem, inputValue }) => {
                    // Use selected item value or custom input
                    field.onChange(selectedItem?.value || inputValue || '');
                  }}
                  selectedItem={categoryOptions.find((option) => option.value === field.value) || null}
                  invalid={!!errors.insuranceCategory}
                  invalidText={errors.insuranceCategory?.message}
                  allowCustomValue
                />
              )}
            />
          </div>

          {/* Address */}
          <div className={styles.formGroup}>
            <Controller
              name="address"
              control={control}
              render={({ field }) => (
                <TextInput
                  id="insurance-address"
                  labelText={t('address', 'Address')}
                  placeholder={t('enterAddress', 'Enter address')}
                  invalid={!!errors.address}
                  invalidText={errors.address?.message}
                  {...field}
                />
              )}
            />
          </div>

          {/* Phone and Concept Fields - Side by Side */}
          <div className={styles.twoColumnRow}>
            <div className={styles.columnField}>
              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <TextInput
                    id="insurance-phone"
                    labelText={t('phone', 'Phone')}
                    placeholder={t('enterPhone', 'Enter phone number')}
                    invalid={!!errors.phone}
                    invalidText={errors.phone?.message}
                    {...field}
                  />
                )}
              />
            </div>

            <div className={styles.columnField}>
              <Controller
                name="conceptUuid"
                control={control}
                render={({ field }) => (
                  <ComboBox
                    id="related-concept"
                    titleText={t('relatedConcept', 'Related Concept (Optional)')}
                    placeholder={
                      isLoadingConcepts ? t('searching', 'Searching...') : t('searchConcepts', 'Search concepts')
                    }
                    items={conceptOptions}
                    itemToString={(item: any) => (item ? item.text : '')}
                    onInputChange={(inputValue) => {
                      setConceptSearchTerm(inputValue);
                    }}
                    onChange={({ selectedItem }) => {
                      if (selectedItem) {
                        field.onChange(selectedItem.value);
                        setConceptSearchTerm(selectedItem.text);
                      } else {
                        field.onChange('');
                        setConceptSearchTerm('');
                      }
                    }}
                    selectedItem={
                      field.value && selectedConcept
                        ? {
                            id: selectedConcept.uuid,
                            text: selectedConcept.display,
                            value: selectedConcept.uuid,
                          }
                        : null
                    }
                    invalid={!!errors.conceptUuid}
                    invalidText={errors.conceptUuid?.message}
                    shouldFilterItem={() => true} // We handle filtering via API
                  />
                )}
              />
            </div>
          </div>

          {/* Insurance Rate Section */}
          <div className={styles.formGroup}>
            <Accordion align="start">
              <AccordionItem title={t('insuranceRate', 'Insurance Rate')}>
                <div className={styles.infoText}>
                  <p>{t('rateOrFlatFeeInfo', 'Please fill in either Rate or Flat Fee, but not both.')}</p>
                </div>

                {/* Rate */}
                <div className={`${styles.formGroup} ${styles.rateField}`}>
                  <Controller
                    name="rate"
                    control={control}
                    render={({ field }) => (
                      <TextInput
                        id="insurance-rate"
                        labelText={t('rate', 'Rate (decimal)')}
                        placeholder={t('enterRate', 'Enter rate (e.g., 0.85)')}
                        type="number"
                        min="0"
                        max="1"
                        step="0.01"
                        invalid={!!errors.rate}
                        invalidText={errors.rate?.message}
                        disabled={flatFeeValue !== '' && flatFeeValue !== '0'}
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          if (e.target.value && e.target.value !== '0') {
                            setValue('flatFee', '');
                            clearErrors('flatFee');
                          }
                          // Re-validate both fields to clear cross-field errors
                          setTimeout(() => {
                            trigger(['rate', 'flatFee']);
                          }, 0);
                        }}
                      />
                    )}
                  />
                </div>

                {/* Flat Fee */}
                <div className={`${styles.formGroup} ${styles.flatFeeField}`}>
                  <Controller
                    name="flatFee"
                    control={control}
                    render={({ field }) => (
                      <TextInput
                        id="insurance-flat-fee"
                        labelText={t('flatFee', 'Flat Fee (decimal)')}
                        placeholder={t('enterFlatFee', 'Enter flat fee')}
                        type="number"
                        min="0"
                        step="0.01"
                        invalid={!!errors.flatFee}
                        invalidText={errors.flatFee?.message}
                        disabled={rateValue !== '' && rateValue !== '0'}
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          if (e.target.value && e.target.value !== '0') {
                            setValue('rate', '');
                            clearErrors('rate');
                          }
                          // Re-validate both fields to clear cross-field errors
                          setTimeout(() => {
                            trigger(['rate', 'flatFee']);
                          }, 0);
                        }}
                      />
                    )}
                  />
                </div>

                {/* Start Date */}
                <div className={styles.formGroup}>
                  <Controller
                    name="startDate"
                    control={control}
                    render={({ field }) => (
                      <DatePicker
                        datePickerType="single"
                        onChange={(dates) => field.onChange(dates[0]?.toISOString().split('T')[0])}
                      >
                        <DatePickerInput
                          id="start-date"
                          labelText={t('startDate', 'Start Date')}
                          placeholder="dd/mm/yyyy"
                          invalid={!!errors.startDate}
                          invalidText={errors.startDate?.message}
                        />
                      </DatePicker>
                    )}
                  />
                </div>
              </AccordionItem>
            </Accordion>
          </div>

          {submitError && (
            <InlineNotification
              kind="error"
              lowContrast
              title={t('errorCreatingInsurance', 'Error creating insurance')}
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
              t('updateInsurance', 'Update Insurance')
            ) : (
              t('createInsurance', 'Create Insurance')
            )}
          </Button>
        </ButtonSet>
      </ModalFooter>
    </React.Fragment>
  );
};

export default InsuranceFormModal;
