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
  ComboBox,
  TextInput,
  DatePicker,
  DatePickerInput,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from '@carbon/react';
import { showSnackbar } from '@openmrs/esm-framework';
import {
  createBillableService,
  updateBillableService,
  type BillableService,
  getInsurances,
  getAllServiceCategories,
  getFacilityServicePrices,
} from '../api/billing';
import useSWR from 'swr';
import styles from './insurance-service-form-modal.scss';

interface InsuranceServiceFormModalProps {
  onClose: () => void;
  onSuccess?: () => void;
  facilityServicePriceId?: number;
  insuranceService?: BillableService;
  isEditMode?: boolean;
}

// Validation schema
const insuranceServiceSchema = z.object({
  insuranceId: z.string().min(1, 'Insurance is required'),
  serviceCategoryId: z.string().optional(),
  facilityServicePriceId: z.string().min(1, 'Facility service is required'),
  maximaToPay: z
    .string()
    .min(1, 'Maximum rate is required')
    .refine((val) => !isNaN(Number(val)) && Number(val) >= 0, 'Maximum rate must be a valid positive number'),
  startDate: z.string().min(1, 'Start date is required'),
});

type InsuranceServiceFormData = z.infer<typeof insuranceServiceSchema>;

const InsuranceServiceFormModal: React.FC<InsuranceServiceFormModalProps> = ({
  onClose,
  onSuccess,
  facilityServicePriceId,
  insuranceService,
  isEditMode = false,
}) => {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fetch insurances
  const { data: insurances, isLoading: isLoadingInsurances } = useSWR('insurances', getInsurances);

  // Fetch all service categories without filters
  const { data: serviceCategoriesData, isLoading: isLoadingCategories } = useSWR(
    'all-service-categories',
    getAllServiceCategories,
  );

  // Fetch all facility service prices
  const { data: facilityServicePricesData, isLoading: isLoadingFacilityServices } = useSWR(
    'facility-service-prices',
    () => getFacilityServicePrices(0, 100), // Limit to 100 items
  );

  const serviceCategories = useMemo(() => serviceCategoriesData?.results || [], [serviceCategoriesData]);
  const facilityServicePrices = useMemo(() => facilityServicePricesData?.results || [], [facilityServicePricesData]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<InsuranceServiceFormData>({
    resolver: zodResolver(insuranceServiceSchema),
    defaultValues: {
      insuranceId: insuranceService?.insurance?.insuranceId?.toString() || '',
      serviceCategoryId: '',
      facilityServicePriceId:
        facilityServicePriceId?.toString() ||
        insuranceService?.facilityServicePrice?.facilityServicePriceId?.toString() ||
        '',
      maximaToPay: insuranceService?.maximaToPay?.toString() || '',
      startDate: insuranceService?.startDate ? new Date(insuranceService.startDate).toISOString().split('T')[0] : '',
    },
  });

  const onSubmit: SubmitHandler<InsuranceServiceFormData> = async (data) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        insurance: { insuranceId: parseInt(data.insuranceId) },
        facilityServicePrice: { facilityServicePriceId: parseInt(data.facilityServicePriceId) },
        ...(data.serviceCategoryId && { serviceCategory: { serviceCategoryId: parseInt(data.serviceCategoryId) } }),
        maximaToPay: parseFloat(data.maximaToPay),
        startDate: new Date(data.startDate).toISOString(),
      };

      if (isEditMode && insuranceService?.serviceId) {
        await updateBillableService(insuranceService.serviceId, payload);
        showSnackbar({
          title: t('insuranceServiceUpdated', 'Insurance service updated'),
          kind: 'success',
          subtitle: t('insuranceServiceUpdatedSuccessfully', 'Insurance service has been updated successfully'),
        });
      } else {
        await createBillableService(payload);
        showSnackbar({
          title: t('insuranceServiceCreated', 'Insurance service created'),
          kind: 'success',
          subtitle: t('insuranceServiceCreatedSuccessfully', 'Insurance service has been created successfully'),
        });
      }

      onSuccess?.();
    } catch (error) {
      setSubmitError(error?.message || t('unknownError', 'An unknown error occurred'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const insuranceItems = useMemo(
    () =>
      insurances?.map((insurance) => ({
        id: insurance.insuranceId.toString(),
        text: insurance.name,
      })) || [],
    [insurances],
  );

  const categoryItems = useMemo(
    () =>
      serviceCategories?.map((category) => ({
        id: category.serviceCategoryId.toString(),
        text: category.name,
      })) || [],
    [serviceCategories],
  );

  const facilityServiceItems = useMemo(
    () =>
      facilityServicePrices?.map((service) => ({
        id: service.facilityServicePriceId.toString(),
        text: service.name,
      })) || [],
    [facilityServicePrices],
  );

  return (
    <div>
      <ModalHeader
        closeModal={onClose}
        title={
          isEditMode
            ? t('editInsuranceService', 'Edit Insurance Service')
            : t('addInsuranceService', 'Add Insurance Service')
        }
      />
      <ModalBody>
        <form onSubmit={handleSubmit(onSubmit)}>
          {submitError && (
            <InlineNotification
              kind="error"
              title={t('error', 'Error')}
              subtitle={submitError}
              lowContrast
              style={{ marginBottom: '1rem' }}
            />
          )}

          <div className={styles.formGrid}>
            <Controller
              name="insuranceId"
              control={control}
              render={({ field }) => (
                <ComboBox
                  id="insurance"
                  titleText={t('insurance', 'Insurance')}
                  placeholder={t('selectInsurance', 'Select insurance')}
                  items={insuranceItems}
                  itemToString={(item) => item?.text || ''}
                  selectedItem={insuranceItems.find((item) => item.id === field.value)}
                  onChange={({ selectedItem }) => field.onChange(selectedItem?.id || '')}
                  invalid={!!errors.insuranceId}
                  invalidText={errors.insuranceId?.message}
                  disabled={isLoadingInsurances}
                />
              )}
            />

            <Controller
              name="serviceCategoryId"
              control={control}
              render={({ field }) => (
                <ComboBox
                  id="serviceCategory"
                  titleText={t('serviceCategory', 'Service Category')}
                  placeholder={t('selectServiceCategory', 'Select service category (optional)')}
                  items={categoryItems}
                  itemToString={(item) => item?.text || ''}
                  selectedItem={categoryItems.find((item) => item.id === field.value)}
                  onChange={({ selectedItem }) => field.onChange(selectedItem?.id || '')}
                  disabled={isLoadingCategories}
                />
              )}
            />

            <Controller
              name="facilityServicePriceId"
              control={control}
              render={({ field }) => (
                <ComboBox
                  id="facilityService"
                  titleText={t('facilityService', 'Facility Service')}
                  placeholder={t('selectFacilityService', 'Select facility service')}
                  items={facilityServiceItems}
                  itemToString={(item) => item?.text || ''}
                  selectedItem={facilityServiceItems.find((item) => item.id === field.value)}
                  onChange={({ selectedItem }) => field.onChange(selectedItem?.id || '')}
                  invalid={!!errors.facilityServicePriceId}
                  invalidText={errors.facilityServicePriceId?.message}
                  disabled={isLoadingFacilityServices}
                />
              )}
            />

            <Controller
              name="maximaToPay"
              control={control}
              render={({ field }) => (
                <TextInput
                  id="maximaToPay"
                  labelText={t('maximumRate', 'Maximum Rate')}
                  placeholder={t('enterMaximumRate', 'Enter maximum rate')}
                  invalid={!!errors.maximaToPay}
                  invalidText={errors.maximaToPay?.message}
                  {...field}
                />
              )}
            />

            <Controller
              name="startDate"
              control={control}
              render={({ field }) => (
                <DatePicker
                  datePickerType="single"
                  dateFormat="Y-m-d"
                  value={field.value}
                  onChange={([date]) => field.onChange(date ? date.toISOString().split('T')[0] : '')}
                >
                  <DatePickerInput
                    id="startDate"
                    labelText={t('startDate', 'Start Date')}
                    placeholder="yyyy-mm-dd"
                    invalid={!!errors.startDate}
                    invalidText={errors.startDate?.message}
                  />
                </DatePicker>
              )}
            />
          </div>
        </form>
      </ModalBody>
      <ModalFooter>
        <ButtonSet>
          <Button kind="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('cancel', 'Cancel')}
          </Button>
          <Button kind="primary" onClick={handleSubmit(onSubmit)} disabled={isSubmitting}>
            {isSubmitting ? (
              <InlineLoading description={t('saving', 'Saving...')} />
            ) : isEditMode ? (
              t('update', 'Update')
            ) : (
              t('add', 'Add')
            )}
          </Button>
        </ButtonSet>
      </ModalFooter>
    </div>
  );
};

export default InsuranceServiceFormModal;
