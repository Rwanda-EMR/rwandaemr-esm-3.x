import React, { useState, useMemo, useEffect, useCallback, act } from 'react';
import { useTranslation } from 'react-i18next';
import { launchWorkspace, navigate, showToast } from '@openmrs/esm-framework';
import {
  DataTable,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  Layer,
  Tile,
  Button,
  Form,
  Stack,
  Select,
  SelectItem,
  DatePicker,
  DatePickerInput,
  NumberInput,
} from '@carbon/react';
import { Edit } from '@carbon/react/icons';
import styles from './transactions.scss';
import { usePatientTransactions, fetchPatientByUuid, type Transaction } from './transactions.resource';

interface Transactions {
  id: string;
  patientName: string;
  patientUuid: string;
  amount: number;
  collectedBy: string;
  reason: string;
  date: string;
  billId: string;
  transactionId: number;
}

const TransactionsComponent: React.FC = () => {
  const { t } = useTranslation();

  const [amountFilter, setAmountFilter] = useState('');
  const [reasonFilter, setReasonFilter] = useState('');
  const [collectedByFilter, setCollectedByFilter] = useState('');
  const [dateFromFilter, setDateFromFilter] = useState('');
  const [dateToFilter, setDateToFilter] = useState('');

  const [hasSearched, setHasSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [patientNames, setPatientNames] = useState<{ [uuid: string]: string }>({});

  const {
    transactions,
    isLoading: admissionsLoading,
    error: admissionsError,
    mutateTransactionsList,
  } = usePatientTransactions();

  const transformedTransactionBills: Transactions[] = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      return [];
    }

    return transactions.map((transaction: Transaction) => ({
      id: String(transaction.transactionId),
      patientName:
        patientNames[transaction.patientAccount.patient.uuid] ||
        transaction.patientAccount.patient.display ||
        'Unknown Patient',
      patientUuid: transaction.patientAccount.patient.uuid,
      amount: Math.abs(transaction.amount),
      collectedBy: 'System',
      reason: transaction.reason,
      date: transaction.transactionDate.split('T')[0],
      billId: `TXN-${transaction.transactionId}`,
      transactionId:
        typeof transaction.transactionId === 'number' ? transaction.transactionId : Number(transaction.transactionId),
    }));
  }, [transactions, patientNames]);

  useEffect(() => {
    const fetchPatientNames = async () => {
      if (!transactions || transactions.length === 0) {
        return;
      }

      const uniquePatientUuids = [...new Set(transactions.map((t) => t.patientAccount.patient.uuid))];
      const namePromises = uniquePatientUuids.map(async (uuid) => {
        if (patientNames[uuid]) {
          return null;
        }

        const patient = await fetchPatientByUuid(uuid);
        return {
          uuid,
          name: patient?.person?.display || patient?.display || 'Unknown Patient',
        };
      });

      const results = await Promise.all(namePromises);
      const newNames = results.reduce((acc, result) => {
        if (result) {
          acc[result.uuid] = result.name;
        }
        return acc;
      }, {} as { [uuid: string]: string });

      if (Object.keys(newNames).length > 0) {
        setPatientNames((prev) => ({ ...prev, ...newNames }));
      }
    };

    fetchPatientNames();
  }, [transactions, patientNames]);

  const uniqueReasons = useMemo(() => {
    return [...new Set(transformedTransactionBills.map((bill) => bill.reason))];
  }, [transformedTransactionBills]);

  const uniqueCollectors = useMemo(() => {
    return [...new Set(transformedTransactionBills.map((bill) => bill.collectedBy))];
  }, [transformedTransactionBills]);

  const filteredBills = useMemo(() => {
    return transformedTransactionBills.filter((bill) => {
      const matchesAmount = !amountFilter || bill.amount >= parseInt(amountFilter);
      const matchesReason = !reasonFilter || bill.reason === reasonFilter;
      const matchesCollector = !collectedByFilter || bill.collectedBy === collectedByFilter;
      const matchesDateFrom = !dateFromFilter || new Date(bill.date) >= new Date(dateFromFilter);
      const matchesDateTo = !dateToFilter || new Date(bill.date) <= new Date(dateToFilter);

      return matchesAmount && matchesReason && matchesCollector && matchesDateFrom && matchesDateTo;
    });
  }, [transformedTransactionBills, amountFilter, reasonFilter, collectedByFilter, dateFromFilter, dateToFilter]);

  const handleSearch = () => {
    setErrorMessage('');
    setHasSearched(true);

    if (admissionsError) {
      setErrorMessage(t('errorFetchingData', 'An error occurred while fetching data.'));
      showToast({
        title: t('error', 'Error'),
        description: admissionsError.message,
        kind: 'error',
      });
    }
  };

  const handleEditBill = useCallback(
    (transaction: any) => {
      launchWorkspace('transaction-form-workspace', {
        workspaceTitle: t('editTransaction', 'Edit Transaction'),
        transaction: transaction,
        onSuccess: mutateTransactionsList,
      });
    },
    [mutateTransactionsList, t],
  );

  const headers = [
    { header: t('patientName', 'Patient Name'), key: 'patientName' },
    { header: t('amount', 'Amount (RWF)'), key: 'amount' },
    { header: t('collectedBy', 'Collected By'), key: 'collectedBy' },
    { header: t('reason', 'Reason'), key: 'reason' },
    { header: t('date', 'Date'), key: 'date' },
    { header: t('actions', 'Actions'), key: 'actions' },
  ];

  const rows = filteredBills.map((bill) => ({
    id: bill.id,
    patientName: bill.patientName,
    amount: bill.amount.toLocaleString(),
    collectedBy: bill.collectedBy,
    reason: bill.reason,
    date: new Date(bill.date).toLocaleDateString(),
    actions: (
      <Button
        kind="ghost"
        size="sm"
        renderIcon={Edit}
        iconDescription={t('editBill', 'Edit Bill')}
        onClick={() => handleEditBill(bill)}
      >
        {t('edit', 'Edit')}
      </Button>
    ),
  }));

  const clearFilters = () => {
    setAmountFilter('');
    setReasonFilter('');
    setCollectedByFilter('');
    setDateFromFilter('');
    setDateToFilter('');
  };

  const renderFiltersSection = () => {
    return (
      <div className={styles.filtersContainer}>
        <h5 className={styles.filtersHeading}>{t('filters', 'Filters')}</h5>
        <div className={styles.filtersGrid}>
          <div className={`${styles.filterItem} ${styles['filterItem--amount']}`}>
            <NumberInput
              id="amount-filter"
              label={t('minimumAmount', 'Minimum Amount (RWF)')}
              value={amountFilter}
              onChange={(e: any) => setAmountFilter(e.target.value)}
              placeholder={t('enterMinAmount', 'Enter minimum amount')}
            />
          </div>

          <div className={`${styles.filterItem} ${styles['filterItem--select']}`}>
            <Select
              id="reason-filter"
              labelText={t('reason', 'Reason')}
              value={reasonFilter}
              onChange={(e: any) => setReasonFilter(e.target.value)}
            >
              <SelectItem value="" text={t('allReasons', 'All Reasons')} />
              {uniqueReasons.map((reason) => (
                <SelectItem key={reason} value={reason} text={reason} />
              ))}
            </Select>
          </div>

          <div className={`${styles.filterItem} ${styles['filterItem--select']}`}>
            <Select
              id="collector-filter"
              labelText={t('collectedBy', 'Collected By')}
              value={collectedByFilter}
              onChange={(e: any) => setCollectedByFilter(e.target.value)}
            >
              <SelectItem value="" text={t('allCollectors', 'All Collectors')} />
              {uniqueCollectors.map((collector) => (
                <SelectItem key={collector} value={collector} text={collector} />
              ))}
            </Select>
          </div>

          <div className={`${styles.filterItem} ${styles['filterItem--date']}`}>
            <DatePicker
              datePickerType="single"
              onChange={(dates: Date[]) => setDateFromFilter(dates[0]?.toISOString().split('T')[0] || '')}
            >
              <DatePickerInput
                id="date-from-filter"
                placeholder="mm/dd/yyyy"
                labelText={t('dateFrom', 'Date From')}
                size="md"
              />
            </DatePicker>
          </div>

          <div className={`${styles.filterItem} ${styles['filterItem--date']}`}>
            <DatePicker
              datePickerType="single"
              onChange={(dates: Date[]) => setDateToFilter(dates[0]?.toISOString().split('T')[0] || '')}
            >
              <DatePickerInput
                id="date-to-filter"
                placeholder="mm/dd/yyyy"
                labelText={t('dateTo', 'Date To')}
                size="md"
              />
            </DatePicker>
          </div>
        </div>

        <div className={styles.filterActions}>
          <Button onClick={handleSearch} disabled={admissionsLoading} kind="primary">
            {admissionsLoading ? t('searching', 'Searching...') : t('search', 'Search')}
          </Button>
          <Button onClick={clearFilters} kind="secondary">
            {t('clearFilters', 'Clear Filters')}
          </Button>
        </div>
      </div>
    );
  };

  const renderResultsTable = () => {
    if (admissionsLoading) {
      return null;
    }

    if (!filteredBills || filteredBills.length === 0) {
      return (
        <div className={styles.filterEmptyState}>
          <Layer>
            <Tile className={styles.filterEmptyStateTile}>
              <p className={styles.filterEmptyStateContent}>
                {t('noMatchingItemsToDisplay', 'No matching admission bills to display')}
              </p>
              <p className={styles.filterEmptyStateHelper}>
                {t('checkFilters', 'Check the filters above or try different search criteria')}
              </p>
            </Tile>
          </Layer>
        </div>
      );
    }

    return (
      <div className={styles.tableContainer}>
        <DataTable rows={rows} headers={headers}>
          {({ rows, headers, getTableProps, getHeaderProps, getRowProps }) => (
            <Table {...getTableProps()} useZebraStyles>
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
                {rows.map((row) => (
                  <TableRow key={row.id} {...getRowProps({ row })}>
                    {row.cells.map((cell) => (
                      <TableCell key={cell.id}>{cell.value}</TableCell>
                    ))}
                  </TableRow>
                ))}
                ;
              </TableBody>
            </Table>
          )}
        </DataTable>
      </div>
    );
  };

  return (
    <div className={styles.container}>
      <Form className={styles.searchContainer}>
        <Stack gap={5}>
          <h4 className={styles.heading}>{t('admissionBills', 'Admission Bills')}</h4>
          {renderFiltersSection()}
        </Stack>
      </Form>

      {errorMessage && <div className={styles.error}>{errorMessage}</div>}
      {renderResultsTable()}
    </div>
  );
};

export default TransactionsComponent;
