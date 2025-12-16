import React, { useState } from 'react';

import {
  Button,
  Form,
  ModalBody,
  ModalFooter,
  ModalHeader,
  TextArea,
  Accordion,
  AccordionItem,
  Table,
  TableBody,
  TableRow,
  TableCell,
  FormLabel,
  FileUploaderDropContainer,
  FileUploaderItem,
  InlineNotification,
} from '@carbon/react';
import { useTranslation } from 'react-i18next';
import styles from './review-radiology-report-dialog.scss';
import { type Result } from '../../work-list/work-list.resource';
import {
  showNotification,
  showSnackbar,
  useConfig,
  useSession,
  createAttachment,
  type UploadedFile,
} from '@openmrs/esm-framework';
import { updateProdedure } from '../../test-ordered/pick-radiology-order/add-to-worklist-dialog.resource';
import { mutate } from 'swr';
import { type RadiologyConfig } from '../../../config-schema';
import { readFileAsString } from '../../../results/utils';
interface ReviewOrderDialogProps {
  order: Result;
  closeModal: () => void;
}

interface AttachmentFile {
  file: File;
  fileName: string;
  base64Content?: string;
  fileType: string;
  fileDescription?: string;
  uuid?: string;
  status: 'uploading' | 'uploaded' | 'failed';
  errorMessage?: string;
}

const ReviewOrderDialog: React.FC<ReviewOrderDialogProps> = ({ order, closeModal }) => {
  const { t } = useTranslation();
  const config = useConfig<RadiologyConfig>();
  const session = useSession();

  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const tableData = [
    { key: 'Order Urgency', value: order.urgency },
    {
      key: 'Schedule date',
      value: order.scheduledDate || new Date().toLocaleDateString(),
    },
    { key: 'Body Site', value: order.display },
    { key: 'Laterality', value: order.laterality },
    { key: 'Number of repeats', value: order.numberOfRepeats },
    { key: 'Frequency', value: order.frequency?.display },
  ];
  const procedureTableData = [{ key: 'Radiology Results: ', value: order?.procedures[0]?.procedureReport }];

  const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  const handleFilesAdded = async (addedFiles: File[]) => {
    const validFiles: AttachmentFile[] = [];

    for (const file of addedFiles) {
      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
        setUploadError(t('invalidFileType', 'Invalid file type. Only .jpg, .jpeg, .png, and .pdf files are allowed.'));
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setUploadError(t('fileTooLarge', 'File size exceeds 5MB limit.'));
        continue;
      }

      // Read file as base64 string
      const base64Content = await readFileAsString(file);

      validFiles.push({
        file,
        fileName: file.name,
        base64Content,
        fileType: file.type.startsWith('image/') ? 'image' : 'other',
        fileDescription: '',
        status: 'uploading',
      });
    }

    if (validFiles.length > 0) {
      setUploadError(null);
      setAttachments((prev) => [...prev, ...validFiles]);
    }
  };

  const handleDeleteAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const updateProcedures = async (event) => {
    event.preventDefault();

    // Include encounter in the body if we have attachments
    const body: any = {
      outcome: 'SUCCESSFUL',
    };

    // If we have attachments, include encounters array in the payload
    if (attachments.length > 0) {
      body.encounters = [
        {
          encounterDatetime: new Date().toISOString(),
          patient: order?.patient?.uuid,
          encounterType: config.procedureResultEncounterType,
          location: session?.sessionLocation?.uuid,
          encounterProviders: [
            {
              provider: session?.currentProvider?.uuid,
              encounterRole: 'a0b03050-c99b-11e0-9572-0800200c9a66', // Unknown role UUID
            },
          ],
        },
      ];
    }

    try {
      // Update the procedure (with encounter if we have attachments)
      const procedureResponse = await updateProdedure(order?.procedures[0].uuid, body);

      // Upload attachments if any
      if (attachments.length > 0) {
        // Extract encounter UUID from the procedure response
        const savedEncounterUuid = procedureResponse?.data?.encounters?.[0]?.uuid || null;

        if (!savedEncounterUuid) {
          showNotification({
            title: t('warningUploadingAttachments', 'Warning'),
            kind: 'warning',
            critical: false,
            description: t('attachmentsNotUploaded', 'Attachments could not be linked to encounter'),
          });
        } else {
          const uploadPromises = attachments.map(async (attachment, index) => {
            try {
              const uploadedFile: UploadedFile = {
                file: attachment.file,
                fileName: attachment.fileName,
                base64Content: attachment.base64Content,
                fileType: attachment.fileType,
                fileDescription:
                  attachment.fileDescription || `Review attachment for ${order?.concept?.display || 'procedure'}`,
              };

              const response = await createAttachment(order?.patient?.uuid, uploadedFile);

              setAttachments((prev) => {
                const updated = [...prev];
                updated[index] = { ...updated[index], status: 'uploaded', uuid: response.data.uuid };
                return updated;
              });

              return response;
            } catch (error) {
              setAttachments((prev) => {
                const updated = [...prev];
                updated[index] = {
                  ...updated[index],
                  status: 'failed',
                  errorMessage: error.message || 'Upload failed',
                };
                return updated;
              });
              throw error;
            }
          });

          await Promise.all(uploadPromises);
        }
      }

      showSnackbar({
        isLowContrast: true,
        title: t('createResponse', 'Create Review'),
        kind: 'success',
        subtitle: t('pickSuccessfully', 'You have successfully created a review'),
      });
      closeModal();
      mutate((key) => typeof key === 'string' && key.startsWith('/ws/rest/v1/procedure'), undefined, {
        revalidate: true,
      });

      mutate((key) => typeof key === 'string' && key.startsWith('/ws/rest/v1/order'), undefined, {
        revalidate: true,
      });
    } catch (error) {
      showNotification({
        title: t(`errorPicking', 'Error Creating Review`),
        kind: 'error',
        critical: true,
        description: error?.message,
      });
    }
  };

  return (
    <div>
      <Form onSubmit={updateProcedures}>
        <ModalHeader closeModal={closeModal} title={t('reviewReport', 'Review Radiology Report')} />
        <ModalBody>
          <div className={styles.modalBody}>
            <section className={styles.infoSection}>
              <Accordion>
                <AccordionItem title={t('procedureInstructions', 'Procedure Instructions')}>
                  <p>
                    <Table size="lg" useZebraStyles={false} aria-label="sample table">
                      <TableBody>
                        {tableData.map((row, index) => (
                          <TableRow key={index}>
                            <TableCell>{row.key}</TableCell>
                            <TableCell>{row.value}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </p>
                </AccordionItem>
                <AccordionItem title={t('procedureReport', 'Procedure Report')}>
                  <p>
                    <Table size="lg" useZebraStyles={false} aria-label="sample table">
                      <TableBody>
                        {procedureTableData.map((row, index) => (
                          <TableRow key={index}>
                            <TableCell>{row.key}</TableCell>
                            <TableCell>{row.value}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </p>
                </AccordionItem>
              </Accordion>
            </section>
            <section className={styles.textAreaInput}>
              <TextArea
                labelText={t('nextNotes', "Reviewer's notes ")}
                id="nextNotes"
                name="nextNotes"
                onChange={(e) => setNotes(e.target.value)}
              />
            </section>

            <section className={styles.attachmentSection}>
              <FormLabel className={styles.attachmentLabel}>
                {t('attachReport', 'Attach Report')} ({t('optional', 'Optional')})
              </FormLabel>
              <p className={styles.attachmentDescription}>
                {t(
                  'attachmentDescriptionReview',
                  'Upload report documents or images (.jpg, .jpeg, .png, .pdf) up to 5MB each',
                )}
              </p>

              {uploadError && (
                <InlineNotification
                  kind="error"
                  title={t('uploadError', 'Upload Error')}
                  subtitle={uploadError}
                  onCloseButtonClick={() => setUploadError(null)}
                  className={styles.uploadError}
                />
              )}

              <FileUploaderDropContainer
                accept={['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']}
                labelText={t('dragAndDropFiles', 'Drag and drop files here or click to upload')}
                multiple={true}
                onAddFiles={(event, { addedFiles }) => {
                  handleFilesAdded(addedFiles);
                }}
              />

              {attachments.length > 0 && (
                <div className={styles.attachmentList}>
                  {attachments.map((attachment, index) => (
                    <FileUploaderItem
                      key={index}
                      name={attachment.file.name}
                      status={attachment.status === 'failed' ? 'edit' : 'complete'}
                      iconDescription={t('deleteAttachment', 'Delete attachment')}
                      onDelete={() => handleDeleteAttachment(index)}
                      errorSubject={attachment.status === 'failed' ? t('uploadFailed', 'Upload failed') : undefined}
                      errorBody={attachment.errorMessage}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button kind="danger" onClick={closeModal}>
            {t('cancel', 'Cancel')}
          </Button>
          <Button kind="primary" type="submit">
            {t('approve', 'Approve')}
          </Button>
        </ModalFooter>
      </Form>
    </div>
  );
};

export default ReviewOrderDialog;
