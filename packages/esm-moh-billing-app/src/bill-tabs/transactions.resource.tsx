import { openmrsFetch, restBaseUrl } from '@openmrs/esm-framework';
import useSWR from 'swr';

export interface Transaction {
  transactionId: number;
  patientAccount: {
    patientAccountId: number;
    patient: {
      uuid: string;
      display: string;
      links: Array<{
        rel: string;
        uri: string;
        resourceAlias: string;
      }>;
    };
    balance: number;
    links: Array<{
      rel: string;
      uri: string;
      resourceAlias: string;
    }>;
  };
  amount: number;
  transactionDate: string;
  reason: string;
  links: Array<{
    rel: string;
    uri: string;
    resourceAlias: string;
  }>;
}

export interface TransactionResponse {
  results: Transaction[];
}

export function usePatientTransactions() {
  const { data, isLoading, error } = useSWR<{ data: TransactionResponse }, Error>(
    `${restBaseUrl}/mohbilling/transaction`,
    openmrsFetch,
  );

  return {
    transactions: data?.data?.results || [],
    isLoading,
    error,
  };
}

export async function fetchPatientByUuid(patientUuid: string) {
  try {
    const response = await openmrsFetch(`${restBaseUrl}/patient/${patientUuid}?v=full`);
    return response.data;
  } catch (error) {
    console.error('Error fetching patient:', error);
    return null;
  }
}
