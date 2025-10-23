import { type FetchResponse, openmrsFetch } from '@openmrs/esm-framework';
import useSWR from 'swr';
import { useMemo } from 'react';

export const useOrderPrice = (orderItemUuid: string) => {
  const { data, isLoading, error } = useSWR<FetchResponse<{ data: { results: OrderPriceData[] } }>>(
    orderItemUuid ? `/ws/rest/v1/mohbilling/facilityServicePrice?concept=${orderItemUuid}` : null,
    openmrsFetch,
  );

  return useMemo(
    () => ({
      data: data?.data?.data?.results ?? null,
      isLoading,
      error,
    }),
    [data?.data, isLoading, error],
  );
};

export interface OrderPriceData {
  resourceType: string;
  id: string;
  meta: {
    lastUpdated: string;
  };
  type: string;
  link: {
    relation: string;
    url: string;
  }[];
  entry: {
    resource: {
      resourceType: string;
      id: string;
      name: string;
      status: string;
      date: string;
      propertyGroup: {
        priceComponent: {
          type: string;
          amount: {
            value: number;
            currency: string;
          };
        }[];
      }[];
    };
  }[];
}
