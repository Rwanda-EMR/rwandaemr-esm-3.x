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
import { Add } from '@carbon/react/icons';
import { useTranslation } from 'react-i18next';
import { showToast, showModal, usePagination, Pagination } from '@openmrs/esm-framework';
import { getServices, type HopService } from '../api/billing';
import styles from './Service.scss';

interface ServiceProps {
  showAddButton?: boolean;
}

interface ServiceActionsProps {
  service: HopService;
  responsiveSize: string;
  onEditService: (service: HopService) => void;
}

const ServiceActions: React.FC<ServiceActionsProps> = ({ service, responsiveSize, onEditService }) => {
  const { t } = useTranslation();

  return (
    <Layer className={styles.layer}>
      <OverflowMenu align="left" aria-label={t('actionsMenu', 'Actions menu')} flipped selectorPrimaryFocus={'#edit'}>
        <OverflowMenuItem
          className={styles.menuItem}
          id="edit"
          itemText={t('editService', 'Edit service')}
          onClick={() => onEditService(service)}
        />
      </OverflowMenu>
    </Layer>
  );
};

const loadServices = async (setServices, setError, showToast, t, setIsLoading) => {
  try {
    const data = await getServices();
    setServices(data);
  } catch (error) {
    setError(error);
    showToast({
      title: t('serviceLoadError', 'Error loading services'),
      kind: 'error',
      description: error.message,
    });
  } finally {
    setIsLoading(false);
  }
};

const Service: React.FC<ServiceProps> = ({ showAddButton = true }) => {
  const { t } = useTranslation();
  const [services, setServices] = useState<Array<HopService>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { results: paginatedServices, goTo } = usePagination(services, pageSize);

  const headers = [
    { key: 'id', header: '#' },
    { key: 'name', header: t('name', 'Name') },
    { key: 'description', header: t('description', 'Description') },
    { key: 'actions', header: t('actions', 'Actions') },
  ];

  useEffect(() => {
    loadServices(setServices, setError, showToast, t, setIsLoading);
  }, [t]);

  const filteredServices = useMemo(() => {
    if (!searchTerm) {
      return services;
    }
    return services.filter(
      (service) =>
        service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        service.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [services, searchTerm]);

  const rows = filteredServices.map((service) => ({
    id: service.serviceId.toString(),
    name: service.name,
    description: service.description || 'N/A',
  }));

  // Pagination
  const totalItems = rows.length;
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedRows = rows.slice(startIndex, endIndex);

  const handlePageChange = ({ page, pageSize: newPageSize }) => {
    if (newPageSize !== pageSize) {
      setPageSize(newPageSize);
      setCurrentPage(1);
    } else {
      setCurrentPage(page);
    }
  };

  const handleAddService = () => {
    const dispose = showModal('service-form-modal', {
      onClose: () => dispose(),
      onSuccess: () => {
        loadServices(setServices, setError, showToast, t, setIsLoading);
      },
    });
  };

  const handleEditService = (service: HopService) => {
    const dispose = showModal('service-form-modal', {
      onClose: () => dispose(),
      onSuccess: () => {
        loadServices(setServices, setError, showToast, t, setIsLoading);
      },
      service: service,
      isEditMode: true,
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
            <h4>{t('serviceManagement', 'Service Management')}</h4>
          </div>
          {showAddButton && (
            <Button
              className={styles.addButton}
              kind="ghost"
              renderIcon={Add}
              iconDescription={t('add', 'Add')}
              onClick={handleAddService}
            >
              {t('addService', 'Add Service')}
            </Button>
          )}
        </div>

        <DataTable rows={paginatedRows} headers={headers} useZebraStyles size="sm" isSortable>
          {({ rows, headers, getHeaderProps, getTableProps, getRowProps }) => (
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
                      <TableHeader {...getHeaderProps({ header })}>{header.header}</TableHeader>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.length > 0 ? (
                    rows.map((row, rowIndex) => {
                      const serviceId = row.id;
                      const currentService = filteredServices.find((s) => s.serviceId.toString() === serviceId);
                      return (
                        <TableRow key={row.id} {...getRowProps({ row })}>
                          {row.cells.map((cell, index) => (
                            <TableCell key={cell.id}>
                              {index === 3 ? (
                                <ServiceActions
                                  service={currentService!}
                                  responsiveSize="sm"
                                  onEditService={handleEditService}
                                />
                              ) : (
                                cell.value
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={headers.length}>
                        <div className={styles.emptyState}>
                          <p className={styles.emptyStateTitle}>
                            {t('noMatchingServices', 'No matching services to display')}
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
          <div className={styles.paginationWrapper}>
            <Pagination
              currentItems={paginatedServices.length}
              totalItems={services.length}
              onPageNumberChange={({ page }) => {
                goTo(page);
              }}
              pageNumber={currentPage}
              pageSize={pageSize}
            />
          </div>
        )}
      </div>
    </>
  );
};

export default Service;
