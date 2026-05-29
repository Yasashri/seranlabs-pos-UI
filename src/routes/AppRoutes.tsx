import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import ProtectedRoute from '../components/ProtectedRoute';
import Login from '../pages/Auth/Login';
import Unauthorized from '../pages/Auth/Unauthorized';
import Dashboard from '../pages/Dashboard/Index';
import BusinessSettings from '../pages/Settings/BusinessSettings';
import ProductsCatalog from '../pages/Inventory/Products';
import POSRegister from '../pages/POS/Index';
import ReportsDashboard from '../pages/Reports/Index';
import CustomersDashboard from '../pages/Customers/Index';

const AppRoutes: React.FC = () => {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  return (
    <Routes>
      {/* Root redirect */}
      <Route path="/" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} />

      {/* Public Auth routes */}
      <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" replace />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/settings/business" element={<BusinessSettings />} />
        <Route path="/inventory/products" element={<ProductsCatalog />} />
        <Route path="/pos" element={<POSRegister />} />
        <Route path="/reports" element={<ReportsDashboard />} />
        <Route path="/customers" element={<CustomersDashboard />} />
      </Route>

      {/* Fallback route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
