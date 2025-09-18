import { openmrsFetch, restBaseUrl } from '@openmrs/esm-framework';
import useSWR from 'swr';

export function useLabEncounters(patientUuid: string) {
  const { data, error, isLoading } = useSWR<{ data: { results: Array<any> } }, Error>(
    `${restBaseUrl}/order?patient=${patientUuid}&orderType=89da4d80-f1a3-11e1-bf88-bc305be7bdd2&fromDate=${
      new Date().toISOString().split('T')[0]
    }`,
    openmrsFetch,
  );

  return {
    data: data?.data?.results ?? [],
    isLoading,
    isError: error,
  };
}

export function updateLabOrder(orderUuid: string, payload: any, abortController: AbortController) {
  return openmrsFetch(`${restBaseUrl}/order/${orderUuid}/fulfillerdetails`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: abortController.signal,
  });
}
