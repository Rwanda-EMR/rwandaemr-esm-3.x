import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  DataTable,
  DataTableSkeleton,
  Layer,
  Search,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbarContent,
  Tag,
  OverflowMenu,
  OverflowMenuItem,
  Pagination,
} from '@carbon/react';
import { useTranslation } from 'react-i18next';
import { showToast, showModal } from '@openmrs/esm-framework';
import {
  type FacilityServicePrice as FacilityServicePriceType,
  getFacilityServicePrices,
  getFacilityServicePricesByUrl,
  updateFacilityServiceAvailability,
} from '../api/billing';
import styles from './FacilityServicePrice.scss';
import { Add, Edit } from '@carbon/react/icons';

interface FacilityServicePriceProps {
  showAddButton?: boolean;
}

const FacilityServicePrice: React.FC<FacilityServicePriceProps> = ({ showAddButton = true }) => {
  const { t } = useTranslation();
  const [facilityServices, setFacilityServices] = useState<Array<FacilityServicePriceType>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Server-side pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [nextPageUrl, setNextPageUrl] = useState<string | null>(null);
  const [prevPageUrl, setPrevPageUrl] = useState<string | null>(null);

  const loadFacilityServices = useCallback(
    async (page: number = 1, size: number = 20, search: string = '') => {
      setIsLoading(true);
      setError(null);

      try {
        const startIndex = (page - 1) * size;
        const response = await getFacilityServicePrices(startIndex, size);

        if (response && response.results) {
          setFacilityServices(response.results);

          // Extract pagination links from response
          const links = response.links || [];
          const nextLink = links.find((link) => link.rel === 'next');
          const prevLink = links.find((link) => link.rel === 'prev');

          setNextPageUrl(nextLink?.uri || null);
          setPrevPageUrl(prevLink?.uri || null);

          // Use totalCount if available, otherwise estimate
          if (response.totalCount !== undefined) {
            setTotalItems(response.totalCount);
          } else {
            // Estimate based on response size and pagination links
            const hasMore = !!nextLink;
            const estimatedTotal = hasMore
              ? startIndex + response.results.length + 1 // +1 indicates there might be more
              : startIndex + response.results.length;
            setTotalItems(estimatedTotal);
          }
        }
      } catch (error) {
        setError(error);
        showToast({
          title: t('facilityServiceLoadError', 'Error loading facility services'),
          kind: 'error',
          description: error.message,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [t],
  );

  const loadFacilityServicesByUrl = useCallback(
    async (url: string, targetPage: number) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await getFacilityServicePricesByUrl(url);

        if (response && response.results) {
          setFacilityServices(response.results);
          setCurrentPage(targetPage);

          // Extract pagination links from response
          const links = response.links || [];
          const nextLink = links.find((link) => link.rel === 'next');
          const prevLink = links.find((link) => link.rel === 'prev');

          setNextPageUrl(nextLink?.uri || null);
          setPrevPageUrl(prevLink?.uri || null);

          // Use totalCount if available, otherwise estimate
          if (response.totalCount !== undefined) {
            setTotalItems(response.totalCount);
          }
        }
      } catch (error) {
        setError(error);
        showToast({
          title: t('facilityServiceLoadError', 'Error loading facility services'),
          kind: 'error',
          description: error.message,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [t],
  );

  const handleAddItem = () => {
    const dispose = showModal('facility-service-price-form-modal', {
      onClose: () => dispose(),
      onSuccess: () => {
        loadFacilityServices();
        dispose();
      },
      isEditMode: false,
    });
  };

  const handleEditItem = (facilityService: FacilityServicePriceType) => {
    const dispose = showModal('facility-service-price-form-modal', {
      onClose: () => dispose(),
      onSuccess: () => {
        loadFacilityServices();
        dispose();
      },
      facilityService,
      isEditMode: true,
    });
  };

  const handleToggleAvailability = async (facilityService: FacilityServicePriceType) => {
    try {
      const newHiddenStatus = !facilityService.hidden;

      // Optimistically update the UI immediately before sending the actual request (genius!)
      setFacilityServices((prevServices) =>
        prevServices.map((service) =>
          service.facilityServicePriceId === facilityService.facilityServicePriceId
            ? { ...service, hidden: newHiddenStatus }
            : service,
        ),
      );

      await updateFacilityServiceAvailability(facilityService.facilityServicePriceId, newHiddenStatus);

      showToast({
        title: t('availabilityUpdated', 'Availability Updated'),
        kind: 'success',
        description: t('facilityServiceAvailabilityChanged', 'Facility service is now {{status}}', {
          name: facilityService.name,
          status: newHiddenStatus ? t('unavailable', 'unavailable') : t('available', 'available'),
        }),
      });
    } catch (error) {
      setFacilityServices((prevServices) =>
        prevServices.map((service) =>
          service.facilityServicePriceId === facilityService.facilityServicePriceId
            ? { ...service, hidden: facilityService.hidden }
            : service,
        ),
      );

      showToast({
        title: t('errorUpdatingAvailability', 'Error updating availability'),
        kind: 'error',
        description: error?.message || t('unknownError', 'An unknown error occurred'),
      });
    }
  };

  // Load initial data
  useEffect(() => {
    loadFacilityServices(currentPage, pageSize, searchTerm);
  }, [loadFacilityServices, currentPage, pageSize]);

  // Handle search changes with debouncing - reset to first page only when search term changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      // Reset to first page when searching
      setCurrentPage(1);
      loadFacilityServices(1, pageSize, searchTerm);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, loadFacilityServices, pageSize]);

  // Since we're doing server-side pagination, we don't need client-side filtering
  const rows = facilityServices.map((service) => ({
    id: service.facilityServicePriceId.toString(),
    name: service.name,
    category: service.category,
    description: service.description,
    relatedConcept: service.concept?.display || '',
    fullPrice: service.fullPrice,
    itemType: service.itemType === 1 ? 'Ordinary' : String(service.itemType),
    serviceStatus: service.hidden ? 'Not Available' : 'Available',
    originalData: service, // Keep original data for actions
  }));

  // Pagination handlers
  const handlePageChange = ({ page, pageSize: newPageSize }) => {
    // Handle page size changes
    if (newPageSize !== pageSize) {
      setPageSize(newPageSize);
      setCurrentPage(1); // Reset to first page when page size changes
      loadFacilityServices(1, newPageSize, searchTerm);
      return;
    }

    // Handle page navigation using links when available
    if (page > currentPage && nextPageUrl) {
      // Going to next page - use next link
      loadFacilityServicesByUrl(nextPageUrl, page);
    } else if (page < currentPage && prevPageUrl) {
      // Going to previous page - use prev link
      loadFacilityServicesByUrl(prevPageUrl, page);
    } else {
      // Fallback to manual calculation (for jump navigation or when links aren't available)
      setCurrentPage(page);
      loadFacilityServices(page, pageSize, searchTerm);
    }
  };

  const headers = [
    { key: 'name', header: t('name', 'Name') },
    { key: 'category', header: t('category', 'Category') },
    { key: 'description', header: t('description', 'Description') },
    { key: 'relatedConcept', header: t('relatedConcept', 'Related Concept') },
    { key: 'fullPrice', header: t('fullPrice', 'Full Price') },
    { key: 'itemType', header: t('itemType', 'Item Type') },
    { key: 'serviceStatus', header: t('serviceStatus', 'Item Status') },
    { key: 'actions', header: t('actions', 'Actions') },
  ];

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
            <h4>{t('facilityServiceManagement', 'Manage Facility Services')}</h4>
          </div>
          {showAddButton && (
            <Button
              className={styles.addButton}
              kind="ghost"
              renderIcon={Add}
              iconDescription={t('add', 'Add')}
              onClick={handleAddItem}
            >
              {t('add', 'Add')}
            </Button>
          )}
        </div>

        <DataTable rows={rows} headers={headers} useZebraStyles size="sm">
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
                      <TableHeader {...getHeaderProps({ header })}>{header.header}</TableHeader>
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
                        <TableCell>{row.cells[4].value} RWF</TableCell>
                        <TableCell>{row.cells[5].value}</TableCell>
                        <TableCell>
                          <Tag type={row.cells[6].value === 'Available' ? 'green' : 'red'}>{row.cells[6].value}</Tag>
                        </TableCell>
                        <TableCell>
                          <OverflowMenu size="sm" flipped>
                            <OverflowMenuItem
                              itemText={t('edit', 'Edit')}
                              onClick={() => {
                                const service = facilityServices.find(
                                  (s) => s.facilityServicePriceId.toString() === row.id,
                                );
                                if (service) {
                                  handleEditItem(service);
                                }
                              }}
                            />
                            <OverflowMenuItem
                              itemText={(() => {
                                const service = facilityServices.find(
                                  (s) => s.facilityServicePriceId.toString() === row.id,
                                );
                                return service?.hidden
                                  ? t('markAsAvailable', 'Mark as Available')
                                  : t('markAsUnavailable', 'Mark as Unavailable');
                              })()}
                              onClick={() => {
                                const service = facilityServices.find(
                                  (s) => s.facilityServicePriceId.toString() === row.id,
                                );
                                if (service) {
                                  handleToggleAvailability(service);
                                }
                              }}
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

        {/* Carbon Pagination Component */}
        <Pagination
          backwardText={t('previousPage', 'Previous page')}
          forwardText={t('nextPage', 'Next page')}
          itemsPerPageText={t('itemsPerPage', 'Items per page:')}
          page={currentPage}
          pageNumberText={t('pageNumber', 'Page Number')}
          pageSize={pageSize}
          pageSizes={[10, 20, 30, 40, 50]}
          totalItems={totalItems}
          onChange={handlePageChange}
          size="md"
        />
      </div>
    </>
  );
};

export default FacilityServicePrice;
