import React from 'react';
import { useAuthStore } from '../store/authStore';
import AdminDashboard from './dashboards/AdminDashboard';
import ProcurementDashboard from './dashboards/ProcurementDashboard';
import ManagerDashboard from './dashboards/ManagerDashboard';
import VendorDashboard from './dashboards/VendorDashboard';

export default function Dashboard() {
  const { user } = useAuthStore();
  
  // Default to Admin Dashboard if no role is set (for development)
  const role = user?.role || 'admin';

  switch (role) {
    case 'procurement_officer':
      return <ProcurementDashboard />;
    case 'manager':
      return <ManagerDashboard />;
    case 'vendor':
      return <VendorDashboard />;
    case 'admin':
    default:
      return <AdminDashboard />;
  }
}
