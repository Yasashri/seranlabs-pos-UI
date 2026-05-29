import api from './api';

export const getBranches = async () => {
  const response = await api.get('/branches');
  return response.data;
};

export const createBranch = async (data: {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  tax_number?: string;
  is_active?: boolean;
}) => {
  const response = await api.post('/branches', data);
  return response.data;
};

export const updateBranch = async (id: string, data: any) => {
  const response = await api.put(`/branches/${id}`, data);
  return response.data;
};
