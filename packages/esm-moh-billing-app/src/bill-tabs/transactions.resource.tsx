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

export type MappedTransaction = {
  id: string;
  patientName?: string;
  patientUuid?: string;
  amount?: number;
  collectedBy?: string;
  reason?: string;
  date?: string; // yyyy-mm-dd
  billId?: string;
  transactionId?: number;
  patientAccount?: any;
  collector?: any;
  transactionDate?: string;
};

export interface TransactionResponse {
  results: Transaction[];
}

export function usePatientTransactions() {
  const { data, isLoading, error, mutate } = useSWR<{ data: TransactionResponse }, Error>(
    `${restBaseUrl}/mohbilling/transaction?v=custom:(transactionId,patientAccount:(patient:(uuid,person:(display,gender,age))),amount,reason,transactionDate,reason,collector:(person:(display,uuid)))`,
    openmrsFetch,
  );

  return {
    transactions: data?.data?.results || [],
    isLoading,
    error,
    mutateTransactionsList: mutate,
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

export function saveTransaction(transaction: Partial<MappedTransaction>) {
  return openmrsFetch(`${restBaseUrl}/mohbilling/transaction/${transaction.transactionId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(transaction),
  });
}
