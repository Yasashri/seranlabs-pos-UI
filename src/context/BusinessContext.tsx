import React, { createContext, useState, useContext, useEffect } from 'react';
import { getBusinessProfile } from '../services/businessService';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';

export interface BusinessData {
  id: string;
  name: string;
  logo_path: string | null;
  tax_number: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  currency: string;
  address: string | null;
  receipt_footer_text: string | null;
}

interface BusinessContextType {
  business: BusinessData | null;
  isLoading: boolean;
  refreshBusiness: () => Promise<void>;
}

const BusinessContext = createContext<BusinessContextType | undefined>(undefined);

export const BusinessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [business, setBusiness] = useState<BusinessData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  const fetchBusiness = async () => {
    if (!isAuthenticated) {
      setBusiness(null);
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const data = await getBusinessProfile();
      setBusiness(data.business);
    } catch (error) {
      console.error('Failed to load business profile', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBusiness();
  }, [isAuthenticated]);

  return (
    <BusinessContext.Provider value={{ business, isLoading, refreshBusiness: fetchBusiness }}>
      {children}
    </BusinessContext.Provider>
  );
};

export const useBusiness = () => {
  const context = useContext(BusinessContext);
  if (!context) {
    throw new Error('useBusiness must be used within a BusinessProvider');
  }
  return context;
};
