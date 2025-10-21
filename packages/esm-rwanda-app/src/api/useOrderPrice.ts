import { type FetchResponse, fhirBaseUrl, openmrsFetch, restBaseUrl } from '@openmrs/esm-framework';
import useSWR from 'swr';
import { useMemo } from 'react';
import { Order } from '@openmrs/esm-patient-common-lib';

export const useOrderPrice = (orderItemUuid: string) => {
  // const {
  //   data: orderData,
  //   isLoading: orderLoading,
  //   error: orderError,
  // } = useSWR<FetchResponse<Order>>(orderItemUuid ? `${restBaseUrl}/order/${orderItemUuid}` : null, openmrsFetch);

  // console.log('Order Data in useOrderPrice:', orderData);
  // const conceptUuid = orderData?.data?.concept?.uuid;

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
