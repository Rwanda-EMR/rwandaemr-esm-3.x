import { openmrsFetch } from '@openmrs/esm-framework';
import { errorHandler, commonErrorMessages } from '../../utils/error-handler';
import { API_CONFIG } from '../../constants';
import type { HopService, ServiceCategory, BillableService, FacilityServicePrice, ApiResponse } from '../types';

const BASE_API_URL = API_CONFIG.BASE_BILLING_URL;

// Type definitions
export type ServiceResponse = ApiResponse<HopService>;
export type ServiceCategoryResponse = ApiResponse<ServiceCategory>;
export type BillableServiceResponse = ApiResponse<BillableService>;

export interface FacilityServicePriceResponse {
  results: Array<FacilityServicePrice>;
}

export interface PaginatedFacilityServicePriceResponse extends FacilityServicePriceResponse {
  links?: Array<{ rel: string; uri: string }>;
  totalCount?: number;
}

/**
 * Fetches all services
 * @returns Promise containing array of services
 */
export const getServices = async (): Promise<Array<HopService>> => {
  const response = await openmrsFetch<ServiceResponse>(`${BASE_API_URL}/hopService`);
  return response.data.results;
};

/**
 * Fetches services by department ID
 * @param departmentId - The department ID to fetch services for
 * @returns Promise containing array of services for the department
 */
export const getServicesByDepartment = async (departmentId: number | string): Promise<Array<HopService>> => {
  const response = await openmrsFetch<ServiceResponse>(`${BASE_API_URL}/hopService?department=${departmentId}`);
  return response.data.results;
};

/**
 * Creates a new service
 * @param serviceData - The service data to create
 * @returns Promise containing the created service
 */
export const createHopService = async (serviceData: { name: string; description: string }): Promise<HopService> => {
  try {
    const response = await openmrsFetch(`${BASE_API_URL}/hopService`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(serviceData),
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Updates an existing service
 * @param serviceId - The ID of the service to update
 * @param serviceData - The service data to update
 * @returns Promise containing the updated service
 */
export const updateHopService = async (
  serviceId: number,
  serviceData: { name: string; description: string },
): Promise<HopService> => {
  try {
    const response = await openmrsFetch(`${BASE_API_URL}/hopService/${serviceId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(serviceData),
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Fetches service categories for a specific department
 *
 * @param departmentId - The department ID
 * @param ipCardNumber - The insurance policy card number
 * @returns Promise with service categories
 */
export const getServiceCategories = async (
  departmentId: string,
  ipCardNumber: string = '0',
): Promise<ServiceCategoryResponse> => {
  const handler = errorHandler.createComponentHandler('billing-api');

  return (
    errorHandler.wrapAsync(
      async () => {
        const response = await openmrsFetch<ServiceCategoryResponse>(
          `${BASE_API_URL}/serviceCategory?departmentId=${departmentId}&ipCardNumber=${ipCardNumber}`,
        );
        return response.data;
      },
      { component: 'billing-api', action: 'getServiceCategories', metadata: { departmentId, ipCardNumber } },
      commonErrorMessages.fetchError,
    ) || { results: [] }
  );
};

/**
 * Fetches all service categories without filters
 *
 * @returns Promise with all service categories
 */
export const getAllServiceCategories = async (): Promise<ServiceCategoryResponse> => {
  return (
    errorHandler.wrapAsync(
      async () => {
        const response = await openmrsFetch<ServiceCategoryResponse>(`${BASE_API_URL}/serviceCategory`);
        return response.data;
      },
      { component: 'billing-api', action: 'getAllServiceCategories' },
      commonErrorMessages.fetchError,
    ) || { results: [] }
  );
};

/**
 * Fetches billable services for a specific service category
 *
 * @param serviceCategoryId - The service category ID
 * @returns Promise with billable services
 */
export const getBillableServices = async (serviceCategoryId: string): Promise<BillableServiceResponse> => {
  return (
    errorHandler.wrapAsync(
      async () => {
        const response = await openmrsFetch<BillableServiceResponse>(
          `${BASE_API_URL}/billableService?serviceCategoryId=${serviceCategoryId}`,
        );
        return response.data;
      },
      { component: 'billing-api', action: 'getBillableServices', metadata: { serviceCategoryId } },
      commonErrorMessages.fetchError,
    ) || { results: [] }
  );
};

/**
 * Fetches facility service prices with pagination
 *
 * @param startIndex - Starting index for pagination
 * @param limit - Number of items per page
 * @returns Promise with paginated facility service prices
 */
export const getFacilityServicePrices = async (
  startIndex: number = 0,
  limit: number = 10,
  searchQuery?: string,
): Promise<PaginatedFacilityServicePriceResponse> => {
  // Build URL with optional search parameter
  let url = `${BASE_API_URL}/facilityServicePrice?startIndex=${startIndex}&limit=${limit}`;

  if (searchQuery && searchQuery.trim()) {
    url += `&q=${encodeURIComponent(searchQuery.trim())}`;
  }

  const response = await openmrsFetch<PaginatedFacilityServicePriceResponse>(url);
  return response.data;
};

/**
 * Fetches facility service prices using query parameters extracted from pagination links
 * @param url - The full URL from pagination links (extracts startIndex, limit, and search query)
 * @returns Promise containing paginated facility service price response
 */
export const getFacilityServicePricesByUrl = async (url: string): Promise<PaginatedFacilityServicePriceResponse> => {
  // Extract query parameters from the full URL to avoid CORS issues
  const urlObj = new URL(url);
  const startIndex = urlObj.searchParams.get('startIndex') || '0';
  const limit = urlObj.searchParams.get('limit') || '10';
  const searchQuery = urlObj.searchParams.get('q');

  // Build URL with extracted parameters
  let requestUrl = `${BASE_API_URL}/facilityServicePrice?startIndex=${startIndex}&limit=${limit}`;

  if (searchQuery) {
    requestUrl += `&q=${encodeURIComponent(searchQuery)}`;
  }

  const response = await openmrsFetch<PaginatedFacilityServicePriceResponse>(requestUrl);
  return response.data;
};

/**
 * Gets the billable service ID by querying with facilityServicePriceId and serviceCategoryId
 *
 * @param serviceCategoryId - The service category ID
 * @param facilityServicePriceId - The facility service price ID
 * @returns Promise with the billable service ID if found, null otherwise
 */
export const getBillableServiceId = async (
  serviceCategoryId: string | number,
  facilityServicePriceId: string | number,
): Promise<number | null> => {
  try {
    const url = `${BASE_API_URL}/billableService?facilityServicePriceId=${facilityServicePriceId}&serviceCategoryId=${serviceCategoryId}`;
    const response = await openmrsFetch(url);

    if (response.data && response.data.results && response.data.results.length > 0) {
      const billableService = response.data.results[0];

      if (billableService.serviceId !== undefined) {
        return billableService.serviceId;
      }

      errorHandler.handleWarning(
        'No serviceId found in billable service response',
        { billableService },
        { component: 'billing-api', action: 'getBillableServiceId' },
      );
      return null;
    } else {
      errorHandler.handleWarning(
        'No billable services found for the selected combination',
        { serviceCategoryId, facilityServicePriceId },
        { component: 'billing-api', action: 'getBillableServiceId' },
      );
      return null;
    }
  } catch (error) {
    errorHandler.handleError(
      error,
      {
        component: 'billing-api',
        action: 'getBillableServiceId',
        metadata: { serviceCategoryId, facilityServicePriceId },
      },
      { title: 'Error fetching billable service', kind: 'error' },
    );
    return null;
  }
};

/**
 * Creates a new facility service price
 * @param facilityServiceData - The facility service price data to create
 * @returns Promise containing the created facility service price
 */
export const createFacilityServicePrice = async (facilityServiceData: {
  name: string;
  shortName?: string;
  description?: string;
  fullPrice: number;
  startDate: string;
  location: { uuid: string };
  category?: string;
  concept?: { uuid: string };
  itemType?: number;
}): Promise<FacilityServicePrice> => {
  try {
    const response = await openmrsFetch(`${BASE_API_URL}/facilityServicePrice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: facilityServiceData,
    });
    return response.data;
  } catch (error) {
    errorHandler.handleError(
      error,
      {
        component: 'billing-api',
        action: 'createFacilityServicePrice',
        metadata: { facilityServiceData },
      },
      { title: 'Error creating facility service price', kind: 'error' },
    );
    throw error;
  }
};

/**
 * Updates an existing facility service price
 * @param facilityServicePriceId - The ID of the facility service price to update
 * @param facilityServiceData - The updated facility service price data
 * @returns Promise containing the updated facility service price
 */
export const updateFacilityServicePrice = async (
  facilityServicePriceId: number | string,
  facilityServiceData: {
    name: string;
    shortName?: string;
    description?: string;
    fullPrice: number;
    startDate: string;
    location: { uuid: string };
    category?: string;
    concept?: { uuid: string };
    itemType?: number;
    endDate?: string | null;
    hidden?: boolean;
  },
): Promise<FacilityServicePrice> => {
  try {
    const response = await openmrsFetch(`${BASE_API_URL}/facilityServicePrice/${facilityServicePriceId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: facilityServiceData,
    });
    return response.data;
  } catch (error) {
    errorHandler.handleError(
      error,
      {
        component: 'billing-api',
        action: 'updateFacilityServicePrice',
        metadata: { facilityServicePriceId, facilityServiceData },
      },
      { title: 'Error updating facility service price', kind: 'error' },
    );
    throw error;
  }
};

/**
 * Updates the availability status (hidden field) of a facility service price
 * @param facilityServicePriceId - The ID of the facility service price to update
 * @param hidden - The new hidden status (true = unavailable, false = available)
 * @returns Promise containing the updated facility service price
 */
export const updateFacilityServiceAvailability = async (
  facilityServicePriceId: number | string,
  hidden: boolean,
): Promise<FacilityServicePrice> => {
  try {
    const response = await openmrsFetch(`${BASE_API_URL}/facilityServicePrice/${facilityServicePriceId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: { hidden },
    });
    return response.data;
  } catch (error) {
    errorHandler.handleError(
      error,
      {
        component: 'billing-api',
        action: 'updateFacilityServiceAvailability',
        metadata: { facilityServicePriceId, hidden },
      },
      { title: 'Error updating facility service availability', kind: 'error' },
    );
    throw error;
  }
};

/**
 * Fetches a single facility service price by ID
 * @param facilityServicePriceId - The ID of the facility service price to fetch
 * @returns Promise containing the facility service price
 */
export const getFacilityServicePriceById = async (
  facilityServicePriceId: number | string,
): Promise<FacilityServicePrice | null> => {
  try {
    const response = await openmrsFetch(`${BASE_API_URL}/facilityServicePrice/${facilityServicePriceId}`);
    return response.data;
  } catch (error) {
    errorHandler.handleError(
      error,
      {
        component: 'billing-api',
        action: 'getFacilityServicePriceById',
        metadata: { facilityServicePriceId },
      },
      { title: 'Error fetching facility service price', kind: 'error' },
    );
    return null;
  }
};

/**
 * Fetches billable services for a specific facility service price
 * @param facilityServicePriceId - The facility service price ID
 * @returns Promise with billable services
 */
export const getBillableServicesByFacilityServicePrice = async (
  facilityServicePriceId: string | number,
  startIndex: number = 0,
  limit: number = 10,
  searchQuery: string = '',
): Promise<BillableServiceResponse> => {
  return (
    errorHandler.wrapAsync(
      async () => {
        let url = `${BASE_API_URL}/billableService?facilityServicePriceId=${facilityServicePriceId}&startIndex=${startIndex}&limit=${limit}`;
        if (searchQuery) {
          url += `&q=${encodeURIComponent(searchQuery)}`;
        }
        const response = await openmrsFetch<BillableServiceResponse>(url);
        return response.data;
      },
      {
        component: 'billing-api',
        action: 'getBillableServicesByFacilityServicePrice',
        metadata: { facilityServicePriceId, startIndex, limit, searchQuery },
      },
      commonErrorMessages.fetchError,
    ) || { results: [] }
  );
};

/**
 * Fetches billable services by facility service price using a custom URL
 * @param url - The custom URL to fetch from
 * @returns Promise containing the billable services response
 */
export const getBillableServicesByUrl = async (url: string): Promise<BillableServiceResponse> => {
  return (
    errorHandler.wrapAsync(
      async () => {
        const response = await openmrsFetch<BillableServiceResponse>(url);
        return response.data;
      },
      {
        component: 'billing-api',
        action: 'getBillableServicesByUrl',
        metadata: { url },
      },
      commonErrorMessages.fetchError,
    ) || { results: [] }
  );
};

/**
 * Creates a new billable service (insurance service rate)
 * @param billableServiceData - The billable service data to create
 * @returns Promise containing the created billable service
 */
export const createBillableService = async (billableServiceData: {
  insurance: { insuranceId: number };
  facilityServicePrice: { facilityServicePriceId: number };
  serviceCategory?: { serviceCategoryId: number };
  maximaToPay: number;
  startDate: string;
}): Promise<BillableService> => {
  try {
    const response = await openmrsFetch(`${BASE_API_URL}/billableService`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: billableServiceData,
    });
    return response.data;
  } catch (error) {
    errorHandler.handleError(
      error,
      {
        component: 'billing-api',
        action: 'createBillableService',
        metadata: { billableServiceData },
      },
      { title: 'Error creating billable service', kind: 'error' },
    );
    throw error;
  }
};

/**
 * Updates an existing billable service
 * @param serviceId - The ID of the billable service to update
 * @param billableServiceData - The updated billable service data
 * @returns Promise containing the updated billable service
 */
export const updateBillableService = async (
  serviceId: number,
  billableServiceData: {
    insurance?: { insuranceId: number };
    facilityServicePrice?: { facilityServicePriceId: number };
    serviceCategory?: { serviceCategoryId: number };
    maximaToPay?: number;
    startDate?: string;
    endDate?: string | null;
  },
): Promise<BillableService> => {
  try {
    const response = await openmrsFetch(`${BASE_API_URL}/billableService/${serviceId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: billableServiceData,
    });
    return response.data;
  } catch (error) {
    errorHandler.handleError(
      error,
      {
        component: 'billing-api',
        action: 'updateBillableService',
        metadata: { serviceId, billableServiceData },
      },
      { title: 'Error updating billable service', kind: 'error' },
    );
    throw error;
  }
};

/**
 * Voids a billable service (soft delete)
 * @param serviceId - The ID of the billable service to void
 * @returns Promise containing the voided billable service
 */
export const voidBillableService = async (serviceId: number): Promise<BillableService> => {
  try {
    const response = await openmrsFetch(`${BASE_API_URL}/billableService/${serviceId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: { retired: true },
    });
    return response.data;
  } catch (error) {
    errorHandler.handleError(
      error,
      {
        component: 'billing-api',
        action: 'voidBillableService',
        metadata: { serviceId },
      },
      { title: 'Error voiding billable service', kind: 'error' },
    );
    throw error;
  }
};
