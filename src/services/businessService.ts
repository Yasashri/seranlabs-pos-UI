import api from './api';

export const getBusinessProfile = async () => {
  const response = await api.get('/business');
  return response.data;
};

export const updateBusinessProfile = async (formData: FormData) => {
  const response = await api.post('/business', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};
