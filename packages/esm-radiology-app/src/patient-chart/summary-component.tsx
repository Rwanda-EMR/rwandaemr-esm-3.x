import React from 'react';
import { useOrdersWorklist } from '../hooks/useOrdersWorklist';
import { useTranslation } from 'react-i18next';
import {
  DataTable,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  TableExpandHeader,
  TableExpandRow,
  TableExpandedRow,
  DataTableSkeleton,
} from '@carbon/react';
import styles from './summary.scss';
import { EmptyState, PatientChartPagination } from '@openmrs/esm-patient-common-lib';
import { ErrorState, useLayoutType, usePagination } from '@openmrs/esm-framework';
import { ordersCount } from '../constants';
import OrderDetailsComponent from './order-details.component';

interface SummaryComponentProps {
  patient: fhir.Patient;
}

const SummaryComponent: React.FC<SummaryComponentProps> = ({ patient }) => {
  const { t } = useTranslation();
  const { workListEntries, isLoading, isError } = useOrdersWorklist('', 'COMPLETED', patient.id);
  const { results: paginatedOrders, goTo, currentPage } = usePagination(workListEntries ?? [], ordersCount);
  const urlLabel = t('seeAll', 'See all');
  const pageUrl = `\${openmrsSpaBase}/patient/${patient.id}/chart/Radiology`;
  const layout = useLayoutType();
  const isDesktop = layout === 'small-desktop' || layout === 'large-desktop';
  const displayText = t('radiology', 'Radiology');
  const headerTitle = t('radiology', 'Radiology');

  const tableHeaders = [
    { key: 'orderNo', header: t('orderNo', 'Order No') },
    { key: 'orderDate', header: t('orderDate', 'Order date') },
    { key: 'orderType', header: t('orderType', 'Order type') },
    { key: 'performer', header: t('performer', 'Performer') },
  ];

  const tableRows = workListEntries.map((entry) => ({
    id: entry.uuid,
    orderNo: entry.orderNumber,
    orderDate: new Date(entry.dateActivated).toLocaleDateString(),
    orderType: entry.concept.display,
    performer: entry.orderer?.display || t('notAssigned', 'Not assigned'),
  }));

  if (isLoading) {
    return <DataTableSkeleton role="progressbar" compact={isDesktop} zebra />;
  }

  if (isError) {
    return <ErrorState error={isError} headerTitle={headerTitle} />;
  }

  if (workListEntries.length === 0) {
    return <EmptyState displayText={displayText} headerTitle={headerTitle} />;
  }

  return (
    <div>
      <div>
        <DataTable rows={tableRows} headers={tableHeaders} isSortable>
          {({
            getExpandHeaderProps,
            getHeaderProps,
            getRowProps,
            getTableContainerProps,
            getTableProps,
            headers,
            rows,
          }) => (
            <TableContainer {...getTableContainerProps}>
              <Table aria-label={t('completedOrdersTable', 'Completed Orders Table')}>
                <TableHead>
                  <TableRow>
                    <TableExpandHeader enableToggle {...getExpandHeaderProps()} />
                    {headers.map((header) => (
                      <TableHeader
                        className={styles.tableHeader}
                        {...getHeaderProps({
                          header,
                        })}
                      >
                        {header.header}
                      </TableHeader>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row, i) => {
                    const currentOrder = workListEntries?.find((order) => order.uuid === row.id);
                    return (
                      <React.Fragment key={row.id}>
                        <TableExpandRow {...getRowProps({ row })}>
                          {row.cells.map((cell) => (
                            <TableCell key={cell.id} className={styles.tableCells}>
                              {cell.value}
                            </TableCell>
                          ))}
                        </TableExpandRow>
                        {row.isExpanded ? (
                          <TableExpandedRow colSpan={headers.length + 1}>
                            <div className={styles.container} key={i}>
                              <OrderDetailsComponent order={currentOrder} />
                              <p>i am here</p>
                            </div>
                          </TableExpandedRow>
                        ) : (
                          <TableExpandedRow className={styles.hiddenRow} colSpan={headers.length + 2} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DataTable>
        <PatientChartPagination
          currentItems={paginatedOrders.length}
          onPageNumberChange={({ page }) => goTo(page)}
          pageNumber={currentPage}
          pageSize={ordersCount}
          dashboardLinkUrl={pageUrl}
          dashboardLinkLabel={urlLabel}
          totalItems={workListEntries.length}
        />
      </div>
    </div>
  );
};

export default SummaryComponent;
