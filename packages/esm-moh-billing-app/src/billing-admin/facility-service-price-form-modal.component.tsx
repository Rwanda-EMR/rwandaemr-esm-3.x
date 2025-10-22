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
  TextArea,
  ComboBox,
  Select,
  SelectItem,
  DatePicker,
  DatePickerInput,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from '@carbon/react';
import { showSnackbar, useSession, openmrsFetch } from '@openmrs/esm-framework';
import {
  createFacilityServicePrice,
  updateFacilityServicePrice,
  type FacilityServicePrice,
  getServices,
} from '../api/billing';
import useSWR from 'swr';
import styles from './facility-service-price-form-modal.scss';

interface FacilityServicePriceFormModalProps {
  onClose: () => void;
  onSuccess?: () => void;
  facilityService?: FacilityServicePrice;
  isEditMode?: boolean;
}

// Validation schema
const facilityServicePriceSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  shortName: z.string().max(50, 'Short name must be less than 50 characters').optional(),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  fullPrice: z
    .string()
    .min(1, 'Price is required')
    .refine((val) => !isNaN(Number(val)) && Number(val) > 0, 'Price must be a valid positive number'),
  startDate: z.string().min(1, 'Start date is required'),
  category: z.string().max(50, 'Category must be less than 50 characters').optional(),
  conceptUuid: z.string().optional(),
  itemType: z.string().min(1, 'Item type is required'),
});

type FacilityServicePriceFormData = z.infer<typeof facilityServicePriceSchema>;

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

// Service categories from HopService (linked to mod_bill_hop_service)
const useServiceCategories = () => {
  const { data, error } = useSWR('/ws/rest/v1/mohbilling/hopService', () => getServices(), {
    revalidateOnFocus: false,
  });

  const categories = useMemo(() => {
    if (!data) {
      return [];
    }

    // Extract unique categories from services, filtering out empty ones
    const uniqueCategories = [...new Set(data.map((service) => service.name).filter(Boolean))];
    return uniqueCategories.sort();
  }, [data]);

  return {
    categories,
    isLoading: !error && !data,
    error,
  };
};

const FacilityServicePriceFormModal: React.FC<FacilityServicePriceFormModalProps> = ({
  onClose,
  onSuccess,
  facilityService,
  isEditMode = false,
}) => {
  const { t } = useTranslation();
  const session = useSession();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [conceptSearchTerm, setConceptSearchTerm] = useState(facilityService?.concept?.display || '');

  const { concepts, isLoading: isLoadingConcepts } = useConceptSearch(conceptSearchTerm);
  const { categories, isLoading: isLoadingCategories } = useServiceCategories();

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
    watch,
  } = useForm<FacilityServicePriceFormData>({
    mode: 'onChange',
    resolver: zodResolver(facilityServicePriceSchema),
    defaultValues: {
      name: facilityService?.name || '',
      shortName: facilityService?.shortName || '',
      description: facilityService?.description || '',
      fullPrice: facilityService?.fullPrice?.toString() || '',
      startDate: facilityService ? new Date().toISOString().split('T')[0] : new Date().toISOString().split('T')[0], // Default to today
      category: facilityService?.category || '',
      conceptUuid: facilityService?.concept?.uuid || '',
      itemType: facilityService ? facilityService.itemType.toString() : '1', // Default to Ordinary Item
    },
  });

  const selectedConceptUuid = watch('conceptUuid');
  const selectedConcept = useMemo(() => {
    if (!selectedConceptUuid || !concepts.length) {
      return null;
    }
    return concepts.find((c) => c.uuid === selectedConceptUuid);
  }, [selectedConceptUuid, concepts]);

  const onSubmit: SubmitHandler<FacilityServicePriceFormData> = async (data) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const facilityServiceData = {
        name: data.name.trim(),
        shortName: data.shortName?.trim() || undefined,
        description: data.description?.trim() || undefined,
        fullPrice: parseFloat(Number(data.fullPrice).toFixed(2)),
        startDate: new Date(data.startDate).toISOString(),
        location: {
          uuid: session?.sessionLocation?.uuid || '',
        },
        category: data.category?.trim() || undefined,
        concept: data.conceptUuid ? { uuid: data.conceptUuid } : undefined,
        itemType: parseInt(data.itemType, 10),
      };

      if (isEditMode && facilityService) {
        await updateFacilityServicePrice(facilityService.facilityServicePriceId, {
          ...facilityServiceData,
          endDate: null, // Keep service active by default
        });
        showSnackbar({
          title: t('facilityServiceUpdated', 'Facility Service updated'),
          subtitle: t(
            'facilityServiceUpdatedSuccessfully',
            'Facility Service "{{name}}" has been updated successfully',
            {
              name: data.name,
            },
          ),
          kind: 'success',
        });
      } else {
        await createFacilityServicePrice(facilityServiceData);
        showSnackbar({
          title: t('facilityServiceCreated', 'Facility Service created'),
          subtitle: t(
            'facilityServiceCreatedSuccessfully',
            'Facility Service "{{name}}" has been created successfully',
            {
              name: data.name,
            },
          ),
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
          isEditMode ? 'errorUpdatingFacilityService' : 'errorCreatingFacilityService',
          isEditMode
            ? 'An error occurred while updating the facility service'
            : 'An error occurred while creating the facility service',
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

  const categoryOptions = useMemo(() => {
    if (!categories.length) {
      return [];
    }
    return categories.map((category) => ({
      id: category,
      text: category,
      value: category,
    }));
  }, [categories]);

  const itemTypeOptions = [
    { id: '1', text: t('ordinaryItem', 'Ordinary Item'), value: '1' },
    { id: '2', text: t('dcpItem', 'DCP Item'), value: '2' },
  ];

  return (
    <React.Fragment>
      <ModalHeader closeModal={onClose} className={styles.modalHeader}>
        <h3>
          {isEditMode
            ? t('editFacilityService', 'Edit Facility Service')
            : t('addFacilityService', 'Add Facility Service')}
        </h3>
      </ModalHeader>

      <ModalBody>
        <form className={styles.form}>
          <div className={styles.formGrid}>
            {/* Name */}
            <div className={styles.formGroup}>
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <TextInput
                    id="facility-service-name"
                    labelText={t('facilityServiceName', 'Name')}
                    placeholder={t('enterFacilityServiceName', 'Enter facility service name')}
                    invalid={!!errors.name}
                    invalidText={errors.name?.message}
                    {...field}
                  />
                )}
              />
            </div>

            {/* Short Name */}
            <div className={styles.formGroup}>
              <Controller
                name="shortName"
                control={control}
                render={({ field }) => (
                  <TextInput
                    id="facility-service-short-name"
                    labelText={t('shortName', 'Short Name')}
                    placeholder={t('enterShortName', 'Enter short name')}
                    invalid={!!errors.shortName}
                    invalidText={errors.shortName?.message}
                    {...field}
                  />
                )}
              />
            </div>

            {/* Related Concept */}
            <div className={styles.formGroup}>
              <Controller
                name="conceptUuid"
                control={control}
                render={({ field }) => (
                  <ComboBox
                    id="related-concept"
                    titleText={t('relatedConcept', 'Related Concept')}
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

            {/* Price */}
            <div className={styles.formGroup}>
              <Controller
                name="fullPrice"
                control={control}
                render={({ field }) => (
                  <TextInput
                    id="facility-service-price"
                    labelText={t('price', 'Price (RWF)')}
                    placeholder={t('enterPrice', 'Enter price')}
                    type="number"
                    min="0"
                    step="0.01"
                    invalid={!!errors.fullPrice}
                    invalidText={errors.fullPrice?.message}
                    {...field}
                  />
                )}
              />
            </div>

            {/* Service Category */}
            <div className={styles.formGroup}>
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <ComboBox
                    id="service-category"
                    titleText={t('serviceCategory', 'Service Category')}
                    placeholder={
                      isLoadingCategories
                        ? t('loading', 'Loading...')
                        : t('selectOrEnterCategory', 'Select or enter category')
                    }
                    items={categoryOptions}
                    itemToString={(item: any) => (item ? item.text : '')}
                    onChange={({ selectedItem }) => field.onChange(selectedItem?.value || '')}
                    onInputChange={(inputValue) => field.onChange(inputValue)}
                    selectedItem={
                      field.value
                        ? {
                            id: field.value,
                            text: field.value,
                            value: field.value,
                          }
                        : null
                    }
                    invalid={!!errors.category}
                    invalidText={errors.category?.message}
                  />
                )}
              />
            </div>

            {/* Item Type */}
            <div className={styles.formGroup}>
              <Controller
                name="itemType"
                control={control}
                render={({ field }) => (
                  <ComboBox
                    id="item-type"
                    titleText={t('itemType', 'Item Type')}
                    placeholder={t('selectItemType', 'Select item type')}
                    items={itemTypeOptions}
                    itemToString={(item: any) => (item ? item.text : '')}
                    onChange={({ selectedItem }) => field.onChange(selectedItem?.value || '')}
                    selectedItem={itemTypeOptions.find((option) => option.value === field.value) || null}
                    invalid={!!errors.itemType}
                    invalidText={errors.itemType?.message}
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

            {/* Location - Display current user location */}
            <div className={styles.formGroup}>
              <TextInput
                id="location"
                labelText={t('location', 'Location')}
                value={session?.sessionLocation?.display || t('unknownLocation', 'Unknown Location')}
                readOnly
              />
            </div>

            {/* Description */}
            <div className={styles.formGroupFull}>
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <TextArea
                    id="facility-service-description"
                    labelText={t('description', 'Description')}
                    placeholder={t('enterFacilityServiceDescription', 'Enter facility service description')}
                    rows={3}
                    invalid={!!errors.description}
                    invalidText={errors.description?.message}
                    {...field}
                  />
                )}
              />
            </div>
          </div>

          {submitError && (
            <InlineNotification
              kind="error"
              lowContrast
              title={t('errorCreatingFacilityService', 'Error creating facility service')}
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
              t('updateFacilityService', 'Update Facility Service')
            ) : (
              t('createFacilityService', 'Create Facility Service')
            )}
          </Button>
        </ButtonSet>
      </ModalFooter>
    </React.Fragment>
  );
};

export default FacilityServicePriceFormModal;
