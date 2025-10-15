import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DataTable,
  DataTableSkeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  ModalHeader,
  ModalBody,
  InlineNotification,
} from '@carbon/react';
import { getServicesByDepartment, type HopService } from '../api/billing';
import styles from './department-services-modal.scss';

interface DepartmentServicesModalProps {
  onClose: () => void;
  departmentId: number;
  departmentName: string;
}

const DepartmentServicesModal: React.FC<DepartmentServicesModalProps> = ({ onClose, departmentId, departmentName }) => {
  const { t } = useTranslation();
  const [services, setServices] = useState<HopService[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const headers = [
    { key: 'name', header: t('serviceName', 'Service Name') },
    { key: 'description', header: t('description', 'Description') },
  ];

  useEffect(() => {
    const loadServices = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await getServicesByDepartment(departmentId);
        setServices(data);
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.error?.message ||
          err?.message ||
          t('errorLoadingServices', 'Failed to load services for this department');
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    if (departmentId) {
      loadServices();
    }
  }, [departmentId, t]);

  const rows = services.map((service) => ({
    id: service.serviceId?.toString() || Math.random().toString(),
    name: service.name || t('unknownService', 'Unknown Service'),
    description: service.description || t('noDescription', 'No description available'),
  }));

  return (
    <React.Fragment>
      <ModalHeader closeModal={onClose} className={styles.modalHeader}>
        <h3>{t('servicesFor', 'Services for {{departmentName}}', { departmentName })}</h3>
      </ModalHeader>

      <ModalBody className={styles.modalBody}>
        {isLoading ? (
          <DataTableSkeleton role="progressbar" zebra headers={headers} rowCount={5} />
        ) : error ? (
          <InlineNotification
            kind="error"
            lowContrast
            title={t('errorLoadingServices', 'Error loading services')}
            subtitle={error}
            role="alert"
            className={styles.errorNotification}
          />
        ) : services.length === 0 ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyStateTitle}>{t('noServices', 'No services found')}</p>
            <p className={styles.emptyStateText}>
              {t('noServicesDescription', 'This department currently has no services assigned.')}
            </p>
          </div>
        ) : (
          <DataTable rows={rows} headers={headers} useZebraStyles size="sm">
            {({ rows, headers, getTableProps, getHeaderProps, getRowProps }) => (
              <TableContainer className={styles.tableContainer}>
                <Table {...getTableProps()}>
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
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </DataTable>
        )}
      </ModalBody>
    </React.Fragment>
  );
};

export default DepartmentServicesModal;
