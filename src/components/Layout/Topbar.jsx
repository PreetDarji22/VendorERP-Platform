import React from 'react';
import { useAuthStore } from '../../store/authStore';
import { auth } from '../../firebase';
import { signOut } from 'firebase/auth';
import { LogOut, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Topbar() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <header className="h-16 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-6 sticky top-0 z-10 w-full">
      <div className="flex-1"></div>
      
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="text-right hidden md:block">
            <p className="text-sm font-medium text-white">{user?.displayName || 'User'}</p>
            <p className="text-xs text-gray-400 capitalize">{user?.role?.replace('_', ' ') || 'Admin'}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-indigo-500 border border-gray-700">
            <User size={20} />
          </div>
        </div>
        <div className="w-px h-8 bg-gray-800 mx-2"></div>
        <button 
          onClick={handleLogout}
          className="text-gray-400 hover:text-red-400 transition-colors p-2"
          title="Logout"
        >
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
}
