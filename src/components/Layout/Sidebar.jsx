import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { 
  LayoutDashboard, 
  Users, 
  UserCircle,
  FileText, 
  FileCheck, 
  CheckSquare, 
  ShoppingCart, 
  Receipt, 
  Activity, 
  BarChart2,
  Settings,
  Bell
} from 'lucide-react';

export default function Sidebar() {
  const { user } = useAuthStore();
  const role = user?.role || 'admin';

  // Define exact links as requested by user
  const roleLinks = {
    admin: [
      { to: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
      { to: '/users', icon: <UserCircle size={20} />, label: 'Users' },
      { to: '/vendors', icon: <Users size={20} />, label: 'Vendors' },
      { to: '/rfqs', icon: <FileText size={20} />, label: 'RFQs' },
      { to: '/quotations', icon: <FileCheck size={20} />, label: 'Quotations' },
      { to: '/approvals', icon: <CheckSquare size={20} />, label: 'Approvals' },
      { to: '/purchase-orders', icon: <ShoppingCart size={20} />, label: 'Purchase Orders' },
      { to: '/invoices', icon: <Receipt size={20} />, label: 'Invoices' },
      { to: '/reports', icon: <BarChart2 size={20} />, label: 'Reports' },
      { to: '/activity', icon: <Activity size={20} />, label: 'Activity Logs' },
      { to: '/settings', icon: <Settings size={20} />, label: 'Settings' }
    ],
    procurement_officer: [
      { to: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
      { to: '/vendors', icon: <Users size={20} />, label: 'Vendors' },
      { to: '/rfqs', icon: <FileText size={20} />, label: 'RFQs' },
      { to: '/quotations', icon: <FileCheck size={20} />, label: 'Quotations' },
      { to: '/purchase-orders', icon: <ShoppingCart size={20} />, label: 'Purchase Orders' },
      { to: '/invoices', icon: <Receipt size={20} />, label: 'Invoices' },
      { to: '/reports', icon: <BarChart2 size={20} />, label: 'Reports' },
      { to: '/activity', icon: <Activity size={20} />, label: 'Activity Logs' }
    ],
    manager: [
      { to: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
      { to: '/approvals', icon: <CheckSquare size={20} />, label: 'Approvals' },
      { to: '/rfqs', icon: <FileText size={20} />, label: 'RFQs (Read Only)' },
      { to: '/quotations', icon: <FileCheck size={20} />, label: 'Quotations (Read Only)' },
      { to: '/reports', icon: <BarChart2 size={20} />, label: 'Reports' },
      { to: '/activity', icon: <Activity size={20} />, label: 'Activity Logs' }
    ],
    vendor: [
      { to: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
      { to: '/rfqs', icon: <FileText size={20} />, label: 'My RFQs' },
      { to: '/quotations', icon: <FileCheck size={20} />, label: 'My Quotations' },
      { to: '/purchase-orders', icon: <ShoppingCart size={20} />, label: 'Purchase Orders' },
      { to: '/invoices', icon: <Receipt size={20} />, label: 'Invoices' },
      { to: '/notifications', icon: <Bell size={20} />, label: 'Notifications' }
    ]
  };

  const visibleLinks = roleLinks[role] || roleLinks['admin'];

  return (
    <div className="w-64 bg-gray-900 h-screen fixed top-0 left-0 border-r border-gray-800 flex flex-col">
      <div className="p-6 flex items-center gap-3 border-b border-gray-800">
        <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center font-bold text-white">V</div>
        <h1 className="text-xl font-bold text-white tracking-wide">VendorBridge</h1>
      </div>
      <div className="flex-1 overflow-y-auto py-4 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
        <nav className="flex flex-col gap-1 px-3">
          {visibleLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-indigo-500/10 text-indigo-400 font-medium'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                }`
              }
            >
              {link.icon}
              <span className="text-[15px]">{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
