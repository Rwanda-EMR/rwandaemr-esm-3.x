import React, { useMemo, useState } from 'react';
import styles from './grouped-orders-table.scss';
import { useTranslation } from 'react-i18next';
import { usePagination } from '@openmrs/esm-framework';
import { type GroupedOrdersTableProps } from './radiologyProps.resource';
import { useSearchGroupedResults } from '../../hooks/useSearchGroupedResults';
import {
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableExpandRow,
  TableExpandedRow,
  TableExpandHeader,
  TableCell,
  DataTable,
  TableContainer,
  Search,
} from '@carbon/react';
import ListOrderDetails from './listOrderDetails.component';
import TransitionLatestQueueEntryButton from '../test-ordered/transition-patient-new-queue/transition-latest-queue-entry-button.component';
import { CardHeader, EmptyState } from '@openmrs/esm-patient-common-lib';
import { OrdersDateRangePicker } from './orders-date-range-picker';

const extractPatientName = (displayString: string): string => {
  if (!displayString) {
    return '';
  }
  const parts = displayString.split(' - ').filter((part) => part.trim() !== '');
  if (parts.length >= 2) {
    return parts.slice(1).join(' - ').trim();
  }
  return displayString.trim();
};

const GroupedOrdersTable: React.FC<GroupedOrdersTableProps> = (props) => {
  const workListEntries = props.orders;
  const { t } = useTranslation();
  const [currentPageSize, setCurrentPageSize] = useState<number>(10);
  const [searchString, setSearchString] = useState<string>('');

  function groupOrdersById(orders) {
    if (orders && orders.length > 0) {
      const groupedOrders = orders.reduce((acc, item) => {
        if (!acc[item.patient.uuid]) {
          acc[item.patient.uuid] = [];
        }
        acc[item.patient.uuid].push(item);
        return acc;
      }, {});

      // Convert the result to an array of objects with patientId and orders
      return Object.keys(groupedOrders).map((patientId) => ({
        patientId: patientId,
        orders: groupedOrders[patientId],
      }));
    } else {
      return [];
    }
  }
  const groupedOrdersByPatient = groupOrdersById(workListEntries);
  const searchResults = useSearchGroupedResults(groupedOrdersByPatient, searchString);
  const { goTo, results: paginatedResults, currentPage } = usePagination(searchResults, currentPageSize);

  const pageSizes = [10, 20, 30, 40, 50];

  const rowData = useMemo(() => {
    return paginatedResults.map((patient) => ({
      id: patient.patientId,
      patientname: extractPatientName(patient.orders[0].patient?.display || ''),
      orders: patient.orders,
      totalorders: patient.orders?.length,
      fulfillerStatus: patient.orders[0].fulfillerStatus,
      action:
        patient.orders[0].fulfillerStatus === 'COMPLETED' ? (
          <TransitionLatestQueueEntryButton patientUuid={patient?.patientId} />
        ) : null,
    }));
  }, [paginatedResults]);

  const tableColumns = useMemo(() => {
    const showActionColumn = workListEntries.some((order) => order.fulfillerStatus === 'COMPLETED');

    const columns = [
      { id: 0, header: t('patientName', 'Patient Name'), key: 'patientname' },
      { id: 1, header: t('totalorders', 'Total Orders'), key: 'totalorders' },
    ];

    if (showActionColumn) {
      columns.push({
        id: 2,
        header: t('action', 'Action'),
        key: 'action',
      });
    }

    return columns;
  }, [workListEntries, t]);
  return (
    <>
      <div className={styles.widgetCard}>
        <CardHeader title={props?.title}>
          <div className={styles.elementContainer}>
            <OrdersDateRangePicker />
            <Search
              labelText={t('searchByPatientName', 'Search by patient name')}
              onChange={(event) => setSearchString(event.target.value)}
              placeholder={t('searchByPatientName', 'Search by patient name')}
              size="md"
            />
          </div>
        </CardHeader>
      </div>

      <DataTable size="md" useZebraStyles rows={rowData} headers={tableColumns}>
        {({
          rows,
          headers,
          getHeaderProps,
          getRowProps,
          getExpandedRowProps,
          getTableProps,
          getTableContainerProps,
        }) => (
          <TableContainer className={styles.dataTable} {...getTableContainerProps()}>
            {rows.length <= 0 && (
              <EmptyState
                headerTitle={t('noOrdersFound', 'No Orders Found')}
                displayText={t('NoOrdersFound', 'There are no orders to display for this patient')}
              />
            )}
            {rows.length > 0 && (
              <Table {...getTableProps()} aria-label="sample table">
                <TableHead>
                  <TableRow>
                    <TableExpandHeader aria-label="expand row" />
                    {headers.map((header, i) => (
                      <TableHeader
                        key={i}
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
                  {rows.map((row) => (
                    <React.Fragment key={row.id}>
                      <TableExpandRow
                        {...getRowProps({
                          row,
                        })}
                      >
                        {row.cells.map((cell) => (
                          <TableCell key={cell.id}>{cell.value}</TableCell>
                        ))}
                      </TableExpandRow>
                      <TableExpandedRow
                        colSpan={headers.length + 1}
                        className="demo-expanded-td"
                        {...getExpandedRowProps({
                          row,
                        })}
                      >
                        <ListOrderDetails
                          actions={props.actions}
                          groupedOrders={groupedOrdersByPatient.find((item) => item.patientId === row.id)}
                          showActions={props.showActions}
                          showOrderType={props.showOrderType}
                          showStartButton={props.showStartButton}
                          showStatus={props.showStatus}
                        />
                      </TableExpandedRow>
                    </React.Fragment>
                  ))}
                </TableBody>
              </Table>
            )}
          </TableContainer>
        )}
      </DataTable>
    </>
  );
};

export default GroupedOrdersTable;
