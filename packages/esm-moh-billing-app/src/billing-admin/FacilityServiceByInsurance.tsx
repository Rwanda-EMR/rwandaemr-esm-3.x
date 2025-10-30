import React, { useState, useCallback, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Button,
  DataTable,
  DataTableSkeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
  OverflowMenu,
  OverflowMenuItem,
} from '@carbon/react';
import { Add } from '@carbon/react/icons';
import { showToast, showModal } from '@openmrs/esm-framework';
import {
  getFacilityServicePriceById,
  getBillableServicesByFacilityServicePrice,
  voidBillableService,
  type FacilityServicePrice,
  type BillableService,
} from '../api/billing';
import styles from './FacilityServicePrice.scss';

const FacilityServiceByInsurance: React.FC = () => {
  const { t } = useTranslation();
  const { facilityServiceId } = useParams<{ facilityServiceId: string }>();

  const [facilityService, setFacilityService] = useState<FacilityServicePrice | null>(null);
  const [billableServices, setBillableServices] = useState<Array<BillableService>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFacilityServiceDetails = useCallback(async () => {
    if (!facilityServiceId) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Fetch facility service price details
      const serviceData = await getFacilityServicePriceById(facilityServiceId);
      setFacilityService(serviceData);

      // Fetch billable services (insurance rates) for this facility service
      const billableServicesData = await getBillableServicesByFacilityServicePrice(facilityServiceId);
      setBillableServices(billableServicesData.results || []);
    } catch (error) {
      setError(error?.message || t('errorLoadingData', 'Error loading data'));
      showToast({
        title: t('error', 'Error'),
        kind: 'error',
        description: error?.message || t('errorLoadingData', 'Error loading data'),
      });
    } finally {
      setIsLoading(false);
    }
  }, [facilityServiceId, t]);

  useEffect(() => {
    loadFacilityServiceDetails();
  }, [loadFacilityServiceDetails]);

  const handleAddInsuranceService = () => {
    const dispose = showModal('insurance-service-form-modal', {
      onClose: () => dispose(),
      onSuccess: () => {
        loadFacilityServiceDetails();
        dispose();
      },
      facilityServicePriceId: parseInt(facilityServiceId),
      isEditMode: false,
    });
  };

  const handleEditInsuranceService = (insuranceService: BillableService) => {
    const dispose = showModal('insurance-service-form-modal', {
      onClose: () => dispose(),
      onSuccess: () => {
        loadFacilityServiceDetails();
        dispose();
      },
      facilityServicePriceId: parseInt(facilityServiceId),
      insuranceService,
      isEditMode: true,
    });
  };

  const handleVoidInsuranceService = async (insuranceService: BillableService) => {
    try {
      await voidBillableService(insuranceService.serviceId);
      showToast({
        title: t('insuranceServiceVoided', 'Insurance Service Voided'),
        kind: 'success',
        description: t('insuranceServiceVoidedSuccessfully', 'Insurance service has been voided successfully'),
      });
      loadFacilityServiceDetails();
    } catch (error) {
      showToast({
        title: t('errorVoidingService', 'Error voiding service'),
        kind: 'error',
        description: error?.message || t('unknownError', 'An unknown error occurred'),
      });
    }
  };

  const headers = [
    { key: 'insurance', header: t('insurance', 'Insurance') },
    { key: 'rate', header: t('rate', 'Rate') },
    { key: 'flatFee', header: t('flatFee', 'Flat Fee') },
    { key: 'maximumToPay', header: t('maximumToPay', 'Maximum to Pay') },
    { key: 'serviceCategory', header: t('serviceCategory', 'Service Category') },
    { key: 'actions', header: t('actions', 'Actions') },
  ];

  const rows = billableServices
    .filter((service) => !service.retired)
    .map((service) => ({
      id: service.serviceId.toString(),
      insurance: service.insurance?.name || t('notAvailable', 'N/A'),
      rate: service.insurance?.rate ? `${(service.insurance.rate * 100).toFixed(0)}%` : t('notAvailable', 'N/A'),
      flatFee: service.insurance?.flatFee ? `${service.insurance.flatFee} RWF` : t('notAvailable', 'N/A'),
      maximumToPay: service.maximaToPay ? `${service.maximaToPay} RWF` : t('notAvailable', 'N/A'),
      serviceCategory: t('notAvailable', 'N/A'), // Service category relationship not available in current API
      originalData: service,
    }));

  if (isLoading) {
    return (
      <div className={styles.loaderContainer}>
        <DataTableSkeleton
          data-testid="loader"
          columnCount={headers.length}
          showHeader={false}
          showToolbar={false}
          zebra
        />
      </div>
    );
  }

  if (error || !facilityService) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorMessage}>
          <h4>{t('error', 'Error')}</h4>
          <p>{error || t('facilityServiceNotFound', 'Facility service not found')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.widgetCard}>
      {/* Header Section with Facility Service Details */}
      <div className={styles.headerSection}>
        <div className={styles.titleContainer}>
          <div className={styles.title}>
            <h4>{facilityService.name}</h4>
          </div>
        </div>
        <div className={styles.detailsGrid}>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>{t('fullPrice', 'Full Price')}:</span>
            <span className={styles.detailValue}>{facilityService.fullPrice} RWF</span>
          </div>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>{t('itemType', 'Item Type')}:</span>
            <span className={styles.detailValue}>
              {facilityService.itemType === 1 ? t('ordinary', 'Ordinary') : String(facilityService.itemType)}
            </span>
          </div>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>{t('status', 'Status')}:</span>
            <Tag type={facilityService.hidden ? 'red' : 'green'}>
              {facilityService.hidden ? t('notAvailable', 'Not Available') : t('available', 'Available')}
            </Tag>
          </div>
        </div>
      </div>

      {/* Insurance Rates Table Section */}
      <div className={styles.tableSection}>
        <div className={styles.titleContainer}>
          <div className={styles.title}>
            <h5>{t('insuranceRates', 'Insurance Rates')}</h5>
          </div>
          <Button
            className={styles.addButton}
            kind="ghost"
            renderIcon={Add}
            iconDescription={t('add', 'Add')}
            onClick={handleAddInsuranceService}
          >
            {t('addInsuranceService', 'Add Insurance Service')}
          </Button>
        </div>

        <DataTable rows={rows} headers={headers} useZebraStyles size="sm">
          {({ rows, headers, getHeaderProps, getTableProps }) => (
            <TableContainer>
              <Table {...getTableProps()} className={styles.table}>
                <TableHead>
                  <TableRow>
                    {headers.map((header) => (
                      <TableHeader key={header.key} {...getHeaderProps({ header })}>
                        {header.header}
                      </TableHeader>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.length > 0 ? (
                    rows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{row.cells[0].value}</TableCell>
                        <TableCell>{row.cells[1].value}</TableCell>
                        <TableCell>{row.cells[2].value}</TableCell>
                        <TableCell>{row.cells[3].value}</TableCell>
                        <TableCell>{row.cells[4].value}</TableCell>
                        <TableCell>
                          <OverflowMenu size="sm" flipped>
                            <OverflowMenuItem
                              itemText={t('edit', 'Edit')}
                              onClick={() => {
                                const service = billableServices.find((s) => s.serviceId.toString() === row.id);
                                if (service) {
                                  handleEditInsuranceService(service);
                                }
                              }}
                            />
                            <OverflowMenuItem
                              itemText={t('void', 'Void')}
                              onClick={() => {
                                const service = billableServices.find((s) => s.serviceId.toString() === row.id);
                                if (service) {
                                  handleVoidInsuranceService(service);
                                }
                              }}
                              hasDivider
                              isDelete
                            />
                          </OverflowMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={headers.length}>
                        <div className={styles.emptyState}>
                          <p className={styles.emptyStateTitle}>
                            {t('noInsuranceRates', 'No insurance rates to display')}
                          </p>
                          <p className={styles.emptyStateText}>
                            {t('addInsuranceRateMessage', 'Click the "Add Insurance Service" button to get started')}
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DataTable>
      </div>
    </div>
  );
};

export default FacilityServiceByInsurance;
