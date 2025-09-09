import useSWR from "swr";
import { openmrsFetch, restBaseUrl } from "@openmrs/esm-framework";

export function useConceptAnswers(conceptUuid: string) {
  const url = conceptUuid
    ? `${restBaseUrl}/concept/${conceptUuid}?v=custom:(answers:(uuid,display))`
    : null;
  const { data, error, isLoading } = useSWR(url, openmrsFetch);
  const answers =
    data?.data && (data.data as any).answers ? (data.data as any).answers : [];
  return {
    answers,
    isLoading,
    error,
  };
}
