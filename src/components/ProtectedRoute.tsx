import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';

interface ProtectedRouteProps {
  requiredPermission?: string;
  allowedRoles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ requiredPermission, allowedRoles }) => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  if (!isAuthenticated || !user) {
    // Redirect to login if user is not authenticated
    return <Navigate to="/login" replace />;
  }

  // Role-based authorization check
  if (allowedRoles && !allowedRoles.includes(user.role.slug)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Permission-based authorization check.
  // Wildcard '*' represents global authorization (e.g., Owner)
  if (
    requiredPermission && 
    !user.permissions.includes('*') && 
    !user.permissions.includes(requiredPermission)
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Render child routes if authorization matches
  return <Outlet />;
};

export default ProtectedRoute;
