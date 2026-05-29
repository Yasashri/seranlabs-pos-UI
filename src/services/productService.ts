import api from './api';

// Categories API
export const getCategories = async () => {
  const response = await api.get('/categories');
  return response.data;
};

export const createCategory = async (data: { name: string; description?: string }) => {
  const response = await api.post('/categories', data);
  return response.data;
};

// Brands API
export const getBrands = async () => {
  const response = await api.get('/brands');
  return response.data;
};

export const createBrand = async (data: { name: string; description?: string }) => {
  const response = await api.post('/brands', data);
  return response.data;
};

// Products API
export const getProducts = async (params?: { category_id?: string; brand_id?: string; search?: string; page?: number }) => {
  const response = await api.get('/products', { params });
  return response.data;
};

export const createProduct = async (data: any) => {
  const response = await api.post('/products', data);
  return response.data;
};

export const updateProduct = async (id: string, data: any) => {
  const response = await api.put(`/products/${id}`, data);
  return response.data;
};

export const deleteProduct = async (id: string) => {
  const response = await api.delete(`/products/${id}`);
  return response.data;
};

// Stock Adjustments API
export const adjustStock = async (data: { 
  product_id: string; 
  product_variant_id?: string | null; 
  quantity: number; 
  type: 'in' | 'out' | 'adjustment' | 'damaged'; 
  remarks?: string;
}) => {
  const response = await api.post('/products/adjust-stock', data);
  return response.data;
};

// CSV Upload API
export const importProductsCsv = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post('/products/import-csv', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};
