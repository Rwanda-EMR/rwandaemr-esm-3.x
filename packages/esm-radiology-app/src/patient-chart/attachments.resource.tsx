import { openmrsFetch, restBaseUrl } from '@openmrs/esm-framework';
import useSWR from 'swr';

type SystemSettingResult = { value?: string } | { [key: string]: any };

let cachedAttachmentConcepts: string[] | null = null;

const fetchAttachmentConcepts = async (): Promise<string[]> => {
  if (cachedAttachmentConcepts) {
    return cachedAttachmentConcepts;
  }

  try {
    const response = await openmrsFetch(
      `${restBaseUrl}/systemsetting?q=attachments.conceptComplexUuidList&v=custom:(value)`,
    );

    const results: SystemSettingResult[] = response?.data?.results ?? [];

    if (!Array.isArray(results) || results.length === 0) {
      cachedAttachmentConcepts = [];
      return cachedAttachmentConcepts;
    }

    const rawValue = results[0]?.value ?? '';

    let uuids: string[] = [];

    try {
      uuids = JSON.parse(rawValue);
    } catch {
      uuids = String(rawValue)
        .split(',')
        .map((s) =>
          s
            .trim()
            .replace(/^\[|\]$/g, '')
            .replace(/"/g, ''),
        )
        .filter(Boolean);
    }

    cachedAttachmentConcepts = uuids;

    return cachedAttachmentConcepts;
  } catch (err) {
    console.error('Failed to fetch attachment concept list', err);
    cachedAttachmentConcepts = [];
    return cachedAttachmentConcepts;
  }
};

export function useAttachmentConceptsForPatient(patientUuid?: string, orderUuid?: string) {
  // concepts SWR - fetch the async list of concept UUIDs and cache it with SWR
  const {
    data: concepts,
    error: conceptsError,
    isValidating: conceptsValidating,
    isLoading: conceptsLoading,
  } = useSWR<string[], Error>('attachmentConcepts', fetchAttachmentConcepts);

  const conceptsParam = Array.isArray(concepts) && concepts.length > 0 ? concepts.join(',') : '';

  const apiUrl =
    patientUuid && conceptsParam
      ? `/ws/rest/v1/obs?patient=${patientUuid}&concepts=${encodeURIComponent(
          conceptsParam,
        )}&v=custom:(uuid,order,value,concept:(uuid,display,conceptClass,answers,datatype))`
      : null;

  const {
    data: observations,
    error: obsError,
    isValidating: obsValidating,
    isLoading: obsLoading,
    mutate: mutateObs,
  } = useSWR<{ data: { results: Array<any> } }, Error>(apiUrl, openmrsFetch);

  const attachments = observations?.data?.results?.filter((obs) => obs?.order?.uuid === orderUuid) || [];

  const isLoading = Boolean(conceptsLoading || obsLoading);
  const isError = obsError || conceptsError;

  return {
    attachments,
    isLoading,
    isError,
    mutate: mutateObs,
  };
}
