import api from './api';

export const getReportSummary = async () => {
  const response = await api.get('/reports/summary');
  return response.data;
};

export const getSalesChart = async (days: number = 30) => {
  const response = await api.get('/reports/sales-chart', {
    params: { days },
  });
  return response.data;
};

export const getLowStock = async () => {
  const response = await api.get('/reports/low-stock');
  return response.data;
};

export const getSalesExportUrl = (startDate?: string, endDate?: string) => {
  const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1';
  let url = `${baseURL}/reports/export-sales`;
  const params = [];
  if (startDate) params.push(`start_date=${startDate}`);
  if (endDate) params.push(`end_date=${endDate}`);
  if (params.length > 0) {
    url += `?${params.join('&')}`;
  }
  return url;
};
