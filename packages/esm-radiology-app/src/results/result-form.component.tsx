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
import { ExtensionSlot, showNotification, showToast, usePatient, useConfig } from '@openmrs/esm-framework';
import { Result } from '../radiology-tabs/work-list/work-list.resource';
import { useForm } from 'react-hook-form';
import {
  saveProcedureReport,
  useGetOrderConceptByUuid,
  uploadAttachment,
  getAttachmentsByOrder,
  AttachmentResponse,
} from './result-form.resource';
import { type RadiologyConfig } from '../config-schema';

interface ResultFormProps {
  patientUuid: string;
  order: Result;
}

interface AttachmentFile {
  file: File;
  uuid?: string;
  status: 'uploading' | 'uploaded' | 'failed';
  errorMessage?: string;
}

const ProcedureReportForm: React.FC<ResultFormProps> = ({ order, patientUuid }) => {
  const [report, setProcedureReport] = useState('');
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [savedAttachments, setSavedAttachments] = useState<AttachmentResponse[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isLoadingSavedAttachments, setIsLoadingSavedAttachments] = useState(true);
  const [selectedAttachment, setSelectedAttachment] = useState<AttachmentResponse | null>(null);
  const { t } = useTranslation();
  const config = useConfig<RadiologyConfig>();
  const {
    formState: { isSubmitting, errors },
    handleSubmit,
  } = useForm<{ testResult: string }>({
    defaultValues: {},
  });

  const { patient, isLoading } = usePatient(patientUuid);
  const { concept, isLoading: isLoadingConcepts } = useGetOrderConceptByUuid(order.concept.uuid);

  // Fetch existing attachments
  useEffect(() => {
    const fetchExistingAttachments = async () => {
      try {
        const response = await getAttachmentsByOrder(order.uuid);
        if (response.data?.results) {
          setSavedAttachments(response.data.results);
        }
      } catch (error) {
        console.error('Error fetching attachments:', error);
      } finally {
        setIsLoadingSavedAttachments(false);
      }
    };

    fetchExistingAttachments();
  }, [order.uuid]);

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

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) {
      return;
    }

    const fileArray = Array.from(files);
    const validFiles: AttachmentFile[] = [];

    fileArray.forEach((file) => {
      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
        setUploadError(t('invalidFileType', 'Invalid file type. Only .jpg, .jpeg, and .png files are allowed.'));
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        setUploadError(t('fileTooLarge', 'File size exceeds 5MB limit.'));
        return;
      }

      validFiles.push({
        file,
        status: 'uploading',
      });
    });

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
      encounters: [],
    };

    try {
      // Save the procedure report first
      await saveProcedureReport(reportPayload);

      // Upload attachments if any - using the configured concept UUID for complex obs (image)
      const attachmentConceptUuid = config.radiologyAttachmentConceptUuid;

      if (attachments.length > 0) {
        const uploadPromises = attachments.map(async (attachment, index) => {
          try {
            const response = await uploadAttachment(patientUuid, attachment.file, order.uuid, attachmentConceptUuid);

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
                rules={{
                  required: true,
                }}
                invalidText="Required"
                autofocus
                onChange={(e) => setProcedureReport(e.target.value)}
              />

              {/* Existing saved attachments */}
              {!isLoadingSavedAttachments && savedAttachments.length > 0 && (
                <div className={styles.savedAttachmentSection}>
                  <h3 className={styles.savedAttachmentTitle}>{t('existingAttachments', 'Existing Attachments')}</h3>
                  <div className={styles.savedAttachmentList}>
                    {savedAttachments.map((attachment) => {
                      const imageUrl = attachment.value?.links?.find((link) => link.rel === 'self')?.uri;
                      return (
                        <div
                          key={attachment.uuid}
                          className={styles.attachmentThumbnail}
                          onClick={() => setSelectedAttachment(attachment)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              setSelectedAttachment(attachment);
                            }
                          }}
                        >
                          {imageUrl && <img src={imageUrl} alt={attachment.display || 'Attachment'} loading="lazy" />}
                          <div className={styles.attachmentName} title={attachment.display}>
                            {attachment.display || t('attachment', 'Attachment')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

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
                    const validFiles: AttachmentFile[] = [];

                    addedFiles.forEach((file) => {
                      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
                        setUploadError(
                          t('invalidFileType', 'Invalid file type. Only .jpg, .jpeg, and .png files are allowed.'),
                        );
                        return;
                      }

                      if (file.size > MAX_FILE_SIZE) {
                        setUploadError(t('fileTooLarge', 'File size exceeds 5MB limit.'));
                        return;
                      }

                      validFiles.push({
                        file,
                        status: 'uploading',
                      });
                    });

                    if (validFiles.length > 0) {
                      setUploadError(null);
                      setAttachments((prev) => [...prev, ...validFiles]);
                    }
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

      {/* Image viewer modal */}
      {selectedAttachment && (
        <Modal
          open={!!selectedAttachment}
          onRequestClose={() => setSelectedAttachment(null)}
          modalHeading={selectedAttachment.display || t('viewAttachment', 'View Attachment')}
          passiveModal
          size="lg"
        >
          <div style={{ textAlign: 'center', padding: '1rem' }}>
            <img
              src={selectedAttachment.value?.links?.find((link) => link.rel === 'self')?.uri}
              alt={selectedAttachment.display || 'Attachment'}
              style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
            />
          </div>
        </Modal>
      )}
    </>
  );
};

export default ProcedureReportForm;
