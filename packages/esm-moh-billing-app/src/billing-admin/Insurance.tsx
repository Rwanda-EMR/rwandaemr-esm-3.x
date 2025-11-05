import React, { useEffect, useMemo, useState } from 'react';
import {
  Button,
  DataTable,
  DataTableSkeleton,
  Layer,
  OverflowMenu,
  OverflowMenuItem,
  Search,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbarContent,
} from '@carbon/react';
import { Add, Edit, TrashCan } from '@carbon/react/icons';
import { useTranslation } from 'react-i18next';
import { showToast, showSnackbar, usePagination, showModal } from '@openmrs/esm-framework';
import { getInsurances, type Insurance as InsuranceType } from '../api/billing';
import styles from './Insurance.scss';

interface InsuranceProps {
  showAddButton?: boolean;
}

interface InsuranceActionsProps {
  insurance: any;
  responsiveSize: string;
  onEditInsurance: (insurance: InsuranceType) => void;
  onVoidInsurance: (insurance: InsuranceType) => void;
}

const InsuranceActions: React.FC<InsuranceActionsProps> = ({
  insurance,
  responsiveSize,
  onEditInsurance,
  onVoidInsurance,
}) => {
  const { t } = useTranslation();

  return (
    <Layer className={styles.layer}>
      <OverflowMenu align="left" aria-label={t('actionsMenu', 'Actions menu')} flipped selectorPrimaryFocus={'#edit'}>
        <OverflowMenuItem
          className={styles.menuItem}
          id="edit"
          itemText={t('editInsurance', 'Edit insurance')}
          onClick={() => onEditInsurance(insurance)}
        />
        <OverflowMenuItem
          className={styles.menuItem}
          hasDivider
          id="void"
          itemText={t('voidInsurance', 'Void insurance')}
          onClick={() => onVoidInsurance(insurance)}
          isDelete
        />
      </OverflowMenu>
    </Layer>
  );
};

const loadInsurances = async (setInsurances, setError, showToast, t, setIsLoading) => {
  try {
    const data = await getInsurances();
    setInsurances(data);
  } catch (error) {
    setError(error);
    showToast({
      title: t('insuranceLoadError', 'Error loading insurances'),
      kind: 'error',
      description: error.message,
    });
  } finally {
    setIsLoading(false);
  }
};

const Insurance: React.FC<InsuranceProps> = ({ showAddButton = true }) => {
  const { t } = useTranslation();
  const defaultPageSize = 10;
  const [insurances, setInsurances] = useState<Array<InsuranceType>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const headers = [
    { key: 'id', header: '#' },
    { key: 'name', header: t('name', 'Name') },
    { key: 'category', header: t('category', 'Category') },
    { key: 'address', header: t('address', 'Address') },
    { key: 'phone', header: t('phone', 'Phone') },
    { key: 'rate', header: t('rate', 'Rate') },
    { key: 'serviceCategory', header: t('serviceCategory', 'Service Category') },
    { key: 'actions', header: t('actions', 'Actions') },
  ];

  useEffect(() => {
    loadInsurances(setInsurances, setError, showToast, t, setIsLoading);
  }, [t]);

  const filteredInsurances = useMemo(() => {
    if (!searchTerm) {
      return insurances;
    }
    return insurances.filter(
      (insurance) =>
        insurance.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        insurance.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        insurance.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        insurance.phone?.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [insurances, searchTerm]);

  const rows = filteredInsurances.map((insurance) => ({
    ...insurance,
    id: insurance.insuranceId.toString(),
    name: insurance.name,
    category: insurance.category || 'N/A',
    address: insurance.address,
    phone: insurance.phone,
    rate: insurance.rate ? `${(insurance.rate * 100).toFixed(1)}%` : 'N/A',
    serviceCategory: '(32)', // Placeholder
  }));

  const { results: paginatedRows, goTo, currentPage } = usePagination(rows, defaultPageSize);

  // Modal handlers
  const handleOpenAddModal = () => {
    const dispose = showModal('insurance-form-modal', {
      onClose: () => dispose(),
      onSuccess: () => {
        loadInsurances(setInsurances, setError, showToast, t, setIsLoading);
        dispose();
      },
      isEditMode: false,
      existingInsurances: insurances,
    });
  };

  const handleEditInsurance = (insurance: InsuranceType) => {
    const dispose = showModal('insurance-form-modal', {
      onClose: () => dispose(),
      onSuccess: () => {
        loadInsurances(setInsurances, setError, showToast, t, setIsLoading);
        dispose();
      },
      insurance,
      isEditMode: true,
      existingInsurances: insurances,
    });
  };

  const handleVoidInsurance = (insurance: InsuranceType) => {
    const dispose = showModal('void-insurance-confirmation-modal', {
      onClose: () => dispose(),
      onSuccess: () => {
        loadInsurances(setInsurances, setError, showToast, t, setIsLoading);
        dispose();
      },
      insurance,
    });
  };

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

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorMessage}>
          <h4>{t('error', 'Error')}</h4>
          <p>{error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={styles.widgetCard}>
        <div className={styles.titleContainer}>
          <div className={styles.title}>
            <h4>{t('insuranceManagement', 'Insurance Management')}</h4>
          </div>
          {showAddButton && (
            <Button
              className={styles.addButton}
              kind="ghost"
              renderIcon={Add}
              iconDescription={t('addInsurance', 'Add Insurance')}
              onClick={handleOpenAddModal}
            >
              {t('addInsurance', 'Add Insurance')}
            </Button>
          )}
        </div>

        <DataTable rows={paginatedRows} headers={headers} useZebraStyles size="sm" isSortable>
          {({ rows, headers, getHeaderProps, getTableProps }) => (
            <TableContainer>
              <div className={styles.toolbarContent}>
                <TableToolbarContent>
                  <Layer>
                    <Search
                      size="lg"
                      isExpanded
                      labelText=""
                      closeButtonLabelText={t('clearSearch', 'Clear search input')}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={t('searchTable', 'Search table')}
                    />
                  </Layer>
                </TableToolbarContent>
              </div>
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
                        {row.cells.map((cell, index) => (
                          <TableCell key={cell.id}>
                            {index === 7 ? (
                              <InsuranceActions
                                insurance={filteredInsurances.find((ins) => ins.insuranceId.toString() === row.id)}
                                responsiveSize="sm"
                                onEditInsurance={handleEditInsurance}
                                onVoidInsurance={handleVoidInsurance}
                              />
                            ) : (
                              cell.value
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={headers.length}>
                        <div className={styles.emptyState}>
                          <p className={styles.emptyStateTitle}>
                            {t('noMatchingInsurances', 'No matching insurances to display')}
                          </p>
                          <p className={styles.emptyStateText}>{t('checkFilters', 'Check the filters above')}</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DataTable>

        {rows.length > 0 && (
          <div className={styles.paginationContainer}>
            <div>
              {t('showing', 'Showing')} {Math.min((currentPage - 1) * defaultPageSize + 1, rows.length)} -{' '}
              {Math.min(currentPage * defaultPageSize, rows.length)} {t('of', 'of')} {rows.length} {t('items', 'items')}
            </div>
            <div className={styles.pagination}>
              <Button kind="ghost" size="sm" disabled={currentPage === 1} onClick={() => goTo(currentPage - 1)}>
                {t('previous', 'Previous')}
              </Button>
              <Button
                kind="ghost"
                size="sm"
                disabled={currentPage === Math.ceil(rows.length / defaultPageSize)}
                onClick={() => goTo(currentPage + 1)}
              >
                {t('next', 'Next')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Insurance;
