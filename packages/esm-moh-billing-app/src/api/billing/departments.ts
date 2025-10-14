import { openmrsFetch } from '@openmrs/esm-framework';
import { errorHandler, commonErrorMessages } from '../../utils/error-handler';
import { API_CONFIG } from '../../constants';
import type { Department, ApiResponse } from '../types';

const BASE_API_URL = API_CONFIG.BASE_BILLING_URL;

// Type definitions
export type DepartmentResponse = ApiResponse<Department>;

/**
 * Fetches all departments
 * @returns Promise containing array of departments
 */
export const getDepartments = async (): Promise<Array<Department>> => {
  const response = await openmrsFetch<DepartmentResponse>(`${BASE_API_URL}/department`);
  return response.data.results;
};

/**
 * Creates a new department
 * @param departmentData - The department data to create
 * @returns Promise containing the created department
 */
export const createDepartment = async (departmentData: { name: string; description: string }): Promise<Department> => {
  try {
    const response = await openmrsFetch(`${BASE_API_URL}/department`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(departmentData),
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};
