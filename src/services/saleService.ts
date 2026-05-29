import api from './api';

export interface SaleCheckoutItem {
  product_id: string;
  product_variant_id?: string | null;
  quantity: number;
}

export interface SplitPayment {
  payment_method: string;
  amount: number;
}

export interface SaleCheckoutPayload {
  customer_id?: string | null;
  discount_type: 'fixed' | 'percentage';
  discount_value: number;
  payment_method: string;
  status: 'completed' | 'draft';
  notes?: string;
  paid_amount?: number;
  items: SaleCheckoutItem[];
  payments?: SplitPayment[];
}

export const getSales = async (params?: {
  search?: string;
  status?: string;
  customer_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
}) => {
  const response = await api.get('/sales', { params });
  return response.data;
};

export const createSale = async (data: SaleCheckoutPayload) => {
  const response = await api.post('/sales', data);
  return response.data;
};

export const getSaleDetails = async (id: string) => {
  const response = await api.get(`/sales/${id}`);
  return response.data;
};

export const voidSale = async (id: string) => {
  const response = await api.post(`/sales/${id}/void`);
  return response.data;
};
