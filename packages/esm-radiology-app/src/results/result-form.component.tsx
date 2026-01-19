import React, { useMemo, useState, useEffect } from 'react';
import { mutate } from 'swr';
import styles from './result-form.scss';
import {
  Button,
  InlineLoading,
  ModalBody,
  ModalFooter,
  TextArea,
  FormLabel,
  FileUploaderDropContainer,
  FileUploaderItem,
  InlineNotification,
  Modal,
} from '@carbon/react';
import { useTranslation } from 'react-i18next';
import { closeOverlay } from '../components/overlay/hook';
import {
  ExtensionSlot,
  showNotification,
  showToast,
  usePatient,
  useConfig,
  createAttachment,
  restBaseUrl,
  useSession,
  type UploadedFile,
} from '@openmrs/esm-framework';
import { type Result } from '../radiology-tabs/work-list/work-list.resource';
import { useForm } from 'react-hook-form';
import { saveProcedureReport, useGetOrderConceptByUuid, updateObsWithOrder } from './result-form.resource';
import { type RadiologyConfig } from '../config-schema';
import { readFileAsString } from './utils';

interface ResultFormProps {
  patientUuid: string;
  order: Result;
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

const ProcedureReportForm: React.FC<ResultFormProps> = ({ order, patientUuid }) => {
  const [report, setProcedureReport] = useState('');
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { t } = useTranslation();
  const config = useConfig<RadiologyConfig>();
  const session = useSession();
  const {
    formState: { isSubmitting, errors },
    handleSubmit,
  } = useForm<{ testResult: string }>({
    defaultValues: {},
  });

  const { patient, isLoading } = usePatient(patientUuid);
  const { concept, isLoading: isLoadingConcepts } = useGetOrderConceptByUuid(order.concept.uuid);

  const bannerState = useMemo(() => {
    if (patient) {
      return {
        patient,
        patientUuid,
        hideActionsOverflow: true,
      };
    }
  }, [patient, patientUuid]);

  if (isLoadingConcepts) {
    return <div>{t('loadingTestDetails', 'Loading test details')}</div>;
  }

  const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  const handleFilesAdded = async (addedFiles: File[]) => {
    const validFiles: AttachmentFile[] = [];

    for (const file of addedFiles) {
      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
        setUploadError(t('invalidFileType', 'Invalid file type. Only .jpg, .jpeg, and .png files are allowed.'));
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

  const onSubmit = async (data, e) => {
    e.preventDefault();

    const reportPayload = {
      patient: patientUuid,
      procedureOrder: order.uuid,
      concept: order.concept.uuid,
      status: 'COMPLETED',
      procedureReport: report,
      encounters: [
        {
          encounterDatetime: new Date().toISOString(),
          patient: patientUuid,
          encounterType: config.procedureResultEncounterType,
          location: session?.sessionLocation?.uuid,
          encounterProviders: [
            {
              provider: session?.currentProvider?.uuid,
              encounterRole: 'a0b03050-c99b-11e0-9572-0800200c9a66', // Unknown role UUID
            },
          ],
        },
      ],
    };

    try {
      // Save the procedure report first and get the response
      const procedureResponse = await saveProcedureReport(reportPayload);

      // Extract encounter UUID from the procedure response if available
      const savedEncounterUuid = procedureResponse?.procedure?.encounters?.[0]?.uuid || null;

      // Upload attachments if any using the standard attachment API
      if (attachments.length > 0) {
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
                fileDescription: attachment.fileDescription || `Radiology image for ${concept?.display || 'procedure'}`,
              };

              const response = await createAttachment(patientUuid, uploadedFile);
              const attachmentUuid = response?.data?.uuid;

              if (!attachmentUuid) {
                console.error('Attachment uploaded but no UUID returned');
                showNotification({
                  title: t('warningUploadingAttachments', 'Warning'),
                  kind: 'warning',
                  critical: false,
                  description: t('attachmentNotLinkedToOrder', 'Attachment uploaded but could not be linked to order'),
                });
                setAttachments((prev) => {
                  const updated = [...prev];
                  updated[index] = { ...updated[index], status: 'uploaded', uuid: undefined };
                  return updated;
                });
                return response;
              }

              try {
                await updateObsWithOrder(attachmentUuid, order.uuid);
              } catch (obsError) {
                console.error('Failed to link attachment to order:', obsError);
                showNotification({
                  title: t('warningLinkingAttachment', 'Warning'),
                  kind: 'warning',
                  critical: false,
                  description: t('attachmentNotLinkedToOrder', 'Attachment uploaded but could not be linked to order'),
                });
              }

              setAttachments((prev) => {
                const updated = [...prev];
                updated[index] = { ...updated[index], status: 'uploaded', uuid: attachmentUuid };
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

      showToast({
        critical: true,
        title: t('saveReport', 'Report updated successfully'),
        kind: 'success',
        description: t('generateSuccessfully', 'You have successfully saved the report'),
      });

      closeOverlay();
      mutate((key) => typeof key === 'string' && key.startsWith('/ws/rest/v1/order'), undefined, {
        revalidate: true,
      });
      // Also invalidate attachments cache
      mutate((key) => typeof key === 'string' && key.startsWith(`${restBaseUrl}/attachment`), undefined, {
        revalidate: true,
      });
    } catch (err) {
      showNotification({
        title: t('errorSavingReport', 'Error occurred while saving the report'),
        kind: 'error',
        critical: true,
        description: err?.message,
      });
    }
  };
  return (
    <>
      <div className="">
        <ModalBody>
          {isLoading && (
            <InlineLoading
              className={styles.bannerLoading}
              iconDescription="Loading"
              description="Loading banner"
              status="active"
            />
          )}
          {patient && <ExtensionSlot name="patient-header-slot" state={bannerState} />}
          <section className={styles.section}>
            <form>
              <FormLabel className={styles.textArea}>{concept?.display}</FormLabel>
              {Object.keys(errors).length > 0 && <div className={styles.errorDiv}>Procedure report is required</div>}
              <TextArea
                id="procedureReport"
                name="procedureReport"
                required={true}
                invalidText="Required"
                labelText={t('procedureReportLabelText', 'Procedure Report')}
                onChange={(e) => setProcedureReport(e.target.value)}
              />

              <div className={styles.attachmentSection}>
                <FormLabel className={styles.attachmentLabel}>
                  {t('addAttachments', 'Add Attachments')} ({t('optional', 'Optional')})
                </FormLabel>
                <p className={styles.attachmentDescription}>
                  {t('attachmentDescription', 'Upload images (.jpg, .jpeg, .png) up to 5MB each')}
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
                  accept={['image/jpeg', 'image/jpg', 'image/png']}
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
              </div>
            </form>
          </section>
        </ModalBody>

        <ModalFooter>
          <Button disabled={isSubmitting} onClick={() => closeOverlay()} kind="secondary">
            {t('cancel', 'Cancel')}
          </Button>
          <Button onClick={handleSubmit(onSubmit)} disabled={isSubmitting}>
            {isSubmitting ? t('saving', 'Saving...') : t('saveReport', 'Save report')}
          </Button>
        </ModalFooter>
      </div>
    </>
  );
};

export default ProcedureReportForm;
