import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import ReportFilterForm from './report-filter-form.component';
import { EmptyState } from '@openmrs/esm-patient-common-lib';
import {
  DataTable,
  Table,
  TableHead,
  TableHeader,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  TableExpandedRow,
  TableExpandHeader,
  TableExpandRow,
  DataTableSkeleton,
  Button,
  Pagination,
  InlineNotification,
} from '@carbon/react';
import styles from './billing-reports.scss';
import * as XLSX from 'xlsx';
import {
  fetchClinicalDetailedReport,
  fetchAllClinicalDetailedReport,
  type ClinicalDetailedReportRow,
} from './api/billing-reports';
import { showSnackbar } from '@openmrs/esm-framework';
import dayjs from 'dayjs';
import { getInsurances } from '../api/billing';

interface FilterData {
  patientIdentifier?: string;
  startDate?: Date;
  endDate?: Date;
  insurance?: number;
}

const ClinicalDetailedReport: React.FC = () => {
  const { t } = useTranslation();
  const headerTitle = t('clinicalDetailedReport', 'Clinical Detailed Report');

  const [reportData, setReportData] = useState<ClinicalDetailedReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [currentFilters, setCurrentFilters] = useState<FilterData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    pageSize: 50,
    totalRecords: 0,
    totalPages: 1,
  });

  const insuranceOptions = useInsuranceOptions(t);

  const handleSearch = async (formData: Record<string, any>) => {
    const filters = buildFilterData(formData);
    setCurrentFilters(filters);
    setHasSearched(true);
    setErrorMessage(null);
    setLoading(true);

    try {
      const filterStrings = convertFiltersToStrings(filters);
      const response = await fetchClinicalDetailedReport(
        filterStrings.patientIdStr,
        filterStrings.startDateStr,
        filterStrings.endDateStr,
        filterStrings.insuranceStr,
        1,
        pagination.pageSize,
      );

      setReportData(response.results);
      setPagination((prev) => ({
        ...prev,
        currentPage: 1,
        totalRecords: response.total,
        totalPages: Math.ceil(response.total / prev.pageSize),
      }));

      if (response.results.length === 0) {
        showSnackbar({
          title: t('noDataFound', 'No Data Found'),
          subtitle: t('noDataForPatient', 'No clinical data found for the specified patient identifier'),
          kind: 'info',
        });
      }
    } catch (error) {
      handleError(error, t, setErrorMessage, setReportData);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = async ({ page, pageSize }: { page: number; pageSize: number }) => {
    if (!currentFilters) {
      return;
    }

    setLoading(true);
    try {
      const filterStrings = convertFiltersToStrings(currentFilters);
      const response = await fetchClinicalDetailedReport(
        filterStrings.patientIdStr,
        filterStrings.startDateStr,
        filterStrings.endDateStr,
        filterStrings.insuranceStr,
        page,
        pageSize,
      );

      setReportData(response.results);
      setPagination({
        currentPage: page,
        pageSize,
        totalRecords: response.total,
        totalPages: Math.ceil(response.total / pageSize),
      });
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : t('errorFetchingReport', 'Failed to load clinical detailed report.');
      showSnackbar({
        title: t('errorFetchingReport', 'Failed to load clinical detailed report.'),
        subtitle: errorMsg,
        kind: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExportToExcel = async () => {
    if (!currentFilters) {
      return;
    }

    try {
      const filterStrings = convertFiltersToStrings(currentFilters);
      const allData = await fetchAllClinicalDetailedReport(
        filterStrings.patientIdStr,
        filterStrings.startDateStr,
        filterStrings.endDateStr,
        filterStrings.insuranceStr,
      );

      if (allData.length === 0) {
        showSnackbar({
          title: t('noDataToExport', 'No Data to Export'),
          subtitle: t('noDataAvailable', 'There is no data available to export.'),
          kind: 'warning',
        });
        return;
      }

      const exportData = prepareExportData(allData);
      const filename = generateExportFilename(filterStrings);
      exportToExcel(exportData, filename);

      showSnackbar({
        title: t('exportSuccess', 'Export Successful'),
        subtitle: t('reportExported', 'Report has been exported successfully.'),
        kind: 'success',
      });
    } catch (error) {
      console.error('Error exporting data:', error);
      showSnackbar({
        title: t('exportError', 'Export Failed'),
        subtitle: t('exportErrorMessage', 'Failed to export report data.'),
        kind: 'error',
      });
    }
  };

  const headers = [
    { key: 'patient_id', header: t('patientId', 'Patient ID') },
    { key: 'given_name', header: t('givenName', 'Given Name') },
    { key: 'family_name', header: t('familyName', 'Family Name') },
    { key: 'gender', header: t('gender', 'Gender') },
    { key: 'age', header: t('age', 'Age') },
    { key: 'encounter_datetime', header: t('encounterDate', 'Encounter Date') },
    { key: 'insurance', header: t('insurance', 'Insurance') },
    { key: 'admission_service', header: t('admissionService', 'Admission Service') },
  ];

  const expandedHeaders = [
    { key: 'household_name', header: t('householdName', 'Household Name') },
    { key: 'birth_date', header: t('birthDate', 'Birth Date') },
    { key: 'age_at_encounter', header: t('ageAtEncounter', 'Age at Encounter') },
    { key: 'weight', header: t('weight', 'Weight (kg)') },
    { key: 'height', header: t('height', 'Height (cm)') },
    { key: 'temperature', header: t('temperature', 'Temperature (°C)') },
    { key: 'province', header: t('province', 'Province') },
    { key: 'district', header: t('district', 'District') },
    { key: 'sector', header: t('sector', 'Sector') },
    { key: 'cell', header: t('cell', 'Cell') },
    { key: 'case_status', header: t('caseStatus', 'Case Status') },
    { key: 'chief_complaint', header: t('chiefComplaint', 'Chief Complaint') },
    { key: 'treatment', header: t('treatment', 'Treatment') },
    { key: 'provider_name', header: t('providerName', 'Provider Name') },
    { key: 'visit_type', header: t('visitType', 'Visit Type') },
    { key: 'primary_diagnosis', header: t('primaryDiagnosis', 'Primary Diagnosis') },
    { key: 'secondary_diagnosis', header: t('secondaryDiagnosis', 'Secondary Diagnosis') },
    { key: 'presumptive_diagnosis', header: t('presumptiveDiagnosis', 'Presumptive Diagnosis') },
    { key: 'type_of_discharge', header: t('typeOfDischarge', 'Type of Discharge') },
    { key: 'department', header: t('department', 'Department') },
  ];

  const rows = transformReportDataToRows(reportData);

  return (
    <div className={styles.reportContainer}>
      <div className={styles.filterSection}>
        <ReportFilterForm
          fields={['startDate', 'endDate', 'insurance', 'patientIdentifier']}
          onSearch={handleSearch}
          insuranceOptions={insuranceOptions}
        />
      </div>

      {errorMessage && (
        <InlineNotification
          kind="error"
          title={t('error', 'Error')}
          subtitle={errorMessage}
          lowContrast
          hideCloseButton={false}
          onClose={() => setErrorMessage(null)}
          className={styles.notification}
        />
      )}

      {loading && <DataTableSkeleton role="progressbar" columnCount={headers.length} rowCount={5} zebra />}

      {!loading && hasSearched && reportData.length === 0 && (
        <EmptyState
          displayText={t('noDataToDisplay', 'No data to display')}
          headerTitle={headerTitle}
          launchForm={() => {}}
        />
      )}

      {!loading && reportData.length > 0 && (
        <>
          <div className={styles.exportButtonContainer}>
            <Button kind="primary" onClick={handleExportToExcel}>
              {t('exportToExcel', 'Export to Excel')}
            </Button>
          </div>

          <DataTable rows={rows} headers={headers} isSortable useZebraStyles>
            {({ rows, headers, getHeaderProps, getRowProps, getTableProps, getTableContainerProps }) => (
              <TableContainer {...getTableContainerProps()}>
                <Table {...getTableProps()} aria-label={headerTitle}>
                  <TableHead>
                    <TableRow>
                      <TableExpandHeader aria-label="expand row" />
                      {headers.map((header, i) => (
                        <TableHeader key={i} {...getHeaderProps({ header })} isSortable>
                          {header.header}
                        </TableHeader>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((row) => (
                      <React.Fragment key={row.id}>
                        <TableExpandRow {...getRowProps({ row })}>
                          {row.cells.map((cell) => (
                            <TableCell key={cell.id}>{cell.value}</TableCell>
                          ))}
                        </TableExpandRow>
                        <TableExpandedRow colSpan={headers.length + 1}>
                          <div className={styles.expandedRowContent}>
                            <h6>{t('additionalDetails', 'Additional Details')}</h6>
                            <div className={styles.detailsGrid}>
                              {expandedHeaders.map((header) => (
                                <div key={header.key} className={styles.detailItem}>
                                  <strong>{header.header}:</strong>{' '}
                                  {row.cells.find((c) => c.id.includes(header.key))?.value || row[header.key] || 'N/A'}
                                </div>
                              ))}
                            </div>
                          </div>
                        </TableExpandedRow>
                      </React.Fragment>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </DataTable>

          {pagination.totalPages > 1 && (
            <Pagination
              page={pagination.currentPage}
              pageSize={pagination.pageSize}
              pageSizes={[10, 20, 50, 100]}
              totalItems={pagination.totalRecords}
              onChange={handlePageChange}
              className={styles.pagination}
            />
          )}
        </>
      )}
    </div>
  );
};

export default ClinicalDetailedReport;

// ==================== Hooks ====================

/**
 * Custom hook to fetch and manage insurance options
 */
function useInsuranceOptions(t: (key: string, fallback: string) => string) {
  const [insuranceOptions, setInsuranceOptions] = useState<{ label: string; value: number }[]>([]);

  useEffect(() => {
    const fetchInsuranceCompanies = async () => {
      try {
        const insurances = await getInsurances();
        const options = insurances.map((insurance) => ({
          label: insurance.name,
          value: insurance.insuranceId,
        }));
        setInsuranceOptions(options);
      } catch (error) {
        console.error('Error fetching insurance companies:', error);
        showSnackbar({
          title: t('errorFetchingInsurances', 'Failed to load insurance companies.'),
          kind: 'error',
        });
      }
    };

    fetchInsuranceCompanies();
  }, [t]);

  return insuranceOptions;
}

// ==================== Utility Functions ====================

/**
 * Formats timestamp or date array to DD/MM/YYYY format
 */
function formatDate(timestamp: number | number[] | null): string {
  if (!timestamp) {
    return 'N/A';
  }

  // Handle array format [year, month, day, hour, minute]
  if (Array.isArray(timestamp)) {
    const [year, month, day] = timestamp;
    return dayjs(new Date(year, month - 1, day)).format('DD/MM/YYYY');
  }

  // Handle timestamp in milliseconds
  return dayjs(timestamp).format('DD/MM/YYYY');
}

/**
 * Builds FilterData object from form data
 */
function buildFilterData(formData: Record<string, any>): FilterData {
  return {
    patientIdentifier: formData.patientIdentifier?.trim(),
    startDate: formData.startDate,
    endDate: formData.endDate,
    insurance: formData.insurance,
  };
}

/**
 * Converts filter data to API-compatible string formats
 */
function convertFiltersToStrings(filters: FilterData) {
  return {
    startDateStr: filters.startDate ? filters.startDate.toISOString().split('T')[0] : '',
    endDateStr: filters.endDate ? filters.endDate.toISOString().split('T')[0] : '',
    insuranceStr: filters.insurance ? String(filters.insurance) : '',
    patientIdStr: filters.patientIdentifier || '',
  };
}

/**
 * Handles API errors and displays appropriate notifications
 */
function handleError(
  error: any,
  t: (key: string, fallback: string) => string,
  setErrorMessage: (msg: string) => void,
  setReportData: (data: any[]) => void,
) {
  console.error('Error fetching clinical detailed report:', error);
  const errorMsg =
    error instanceof Error ? error.message : t('errorFetchingReport', 'Failed to load clinical detailed report.');
  setErrorMessage(errorMsg);
  setReportData([]);
  showSnackbar({
    title: t('errorFetchingReport', 'Failed to load clinical detailed report.'),
    subtitle: errorMsg,
    kind: 'error',
  });
}

/**
 * Transforms report data to table rows with formatted values
 */
function transformReportDataToRows(reportData: ClinicalDetailedReportRow[]) {
  return reportData.map((row) => ({
    ...row,
    id: row.id.toString(),
    encounter_datetime: formatDate(row.encounter_datetime),
    birth_date: formatDate(row.birth_date),
    weight: row.weight ?? 'N/A',
    height: row.height ?? 'N/A',
    temperature: row.temperature ?? 'N/A',
    household_name: row.household_name || 'N/A',
    case_status: row.case_status || 'N/A',
    chief_complaint: row.chief_complaint || 'N/A',
    treatment: row.treatment || 'N/A',
    provider_name: row.provider_name || 'N/A',
    visit_type: row.visit_type || 'N/A',
    primary_diagnosis: row.primary_diagnosis || 'N/A',
    secondary_diagnosis: row.secondary_diagnosis || 'N/A',
    presumptive_diagnosis: row.presumptive_diagnosis || 'N/A',
    admission_service: row.admission_service || 'N/A',
    insurance: row.insurance || 'N/A',
    type_of_discharge: row.type_of_discharge || 'N/A',
    department: row.department || 'N/A',
  }));
}

/**
 * Prepares data for Excel export
 */
function prepareExportData(allData: ClinicalDetailedReportRow[]) {
  return allData.map((row, index) => ({
    No: index + 1,
    'Patient ID': row.patient_id,
    'Given Name': row.given_name || '',
    'Family Name': row.family_name || '',
    'Household Name': row.household_name || '',
    Gender: row.gender || '',
    'Birth Date': formatDate(row.birth_date),
    Age: row.age || '',
    'Age at Encounter': row.age_at_encounter || '',
    Weight: row.weight ?? '',
    Height: row.height ?? '',
    Temperature: row.temperature ?? '',
    Country: row.country || '',
    Province: row.province || '',
    District: row.district || '',
    Sector: row.sector || '',
    Cell: row.cell || '',
    Umudugudu: row.umudugudu || '',
    'Case Status': row.case_status || '',
    'Catchment Area': row.catchment_area || '',
    'Encounter Date': formatDate(row.encounter_datetime),
    'Chief Complaint': row.chief_complaint || '',
    Treatment: row.treatment || '',
    'Provider Name': row.provider_name || '',
    'Visit Type': row.visit_type || '',
    'Primary Diagnosis': row.primary_diagnosis || '',
    'Secondary Diagnosis': row.secondary_diagnosis || '',
    'Presumptive Diagnosis': row.presumptive_diagnosis || '',
    'Admission Service': row.admission_service || '',
    Insurance: row.insurance || '',
    'Type of Discharge': row.type_of_discharge || '',
    Department: row.department || '',
  }));
}

/**
 * Generates filename based on applied filters
 */
function generateExportFilename(filterStrings: ReturnType<typeof convertFiltersToStrings>): string {
  const filenameParts = ['Clinical-Detailed-Report'];
  if (filterStrings.patientIdStr) {
    filenameParts.push(`Patient-${filterStrings.patientIdStr}`);
  }
  if (filterStrings.startDateStr) {
    filenameParts.push(`From-${filterStrings.startDateStr}`);
  }
  if (filterStrings.endDateStr) {
    filenameParts.push(`To-${filterStrings.endDateStr}`);
  }
  return `${filenameParts.join('-')}.xlsx`;
}

/**
 * Exports data to Excel file
 */
function exportToExcel(exportData: any[], filename: string) {
  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Clinical Detailed Report');
  XLSX.writeFile(wb, filename);
}
