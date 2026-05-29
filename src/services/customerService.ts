import api from './api';

export const getCustomers = async (search?: string) => {
  const response = await api.get('/customers', {
    params: search ? { search } : {},
  });
  return response.data;
};

export const createCustomer = async (data: {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  tax_number?: string;
}) => {
  const response = await api.post('/customers', data);
  return response.data;
};

export const updateCustomer = async (id: string, data: any) => {
  const response = await api.put(`/customers/${id}`, data);
  return response.data;
};
