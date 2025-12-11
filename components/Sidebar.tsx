import React from 'react';
import { LayoutGrid, ShoppingCart, Shirt, History, LogOut, Settings, Wallet } from 'lucide-react';
import { ViewState, StoreSettings, UserRole } from '../types';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  onLogout?: () => void;
  settings?: StoreSettings;
  userRole: UserRole | null;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, onLogout, settings, userRole }) => {
  const allMenuItems = [
    { id: 'POS', label: 'Kassa', icon: ShoppingCart, roles: ['ADMIN', 'CASHIER'] },
    { id: 'INVENTORY', label: 'Ombor', icon: Shirt, roles: ['ADMIN', 'CASHIER'] },
    { id: 'DASHBOARD', label: 'Statistika', icon: LayoutGrid, roles: ['ADMIN'] },
    { id: 'EXPENSES', label: 'Xarajatlar', icon: Wallet, roles: ['ADMIN'] },
    { id: 'HISTORY', label: 'Tarix', icon: History, roles: ['ADMIN', 'CASHIER'] },
    { id: 'SETTINGS', label: 'Sozlamalar', icon: Settings, roles: ['ADMIN'] },
  ];

  const menuItems = allMenuItems.filter(item => userRole && item.roles.includes(userRole));

  return (
    <div className="h-screen w-20 md:w-64 bg-slate-900 text-white flex flex-col justify-between transition-all duration-300">
      <div>
        <div className="p-6 flex flex-col md:flex-row items-center justify-center md:justify-start gap-3 border-b border-slate-700">
          {settings?.logoUrl ? (
             <img src={settings.logoUrl} alt="Logo" className="w-12 h-12 object-contain bg-white rounded-lg p-1" />
          ) : (
            <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center font-bold text-xl">
                A
            </div>
          )}
          <span className="hidden md:block font-bold text-lg tracking-wide truncate">{settings?.storeName || 'ABR POS'}</span>
        </div>

        <div className="px-6 pt-4 pb-2">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                {userRole === 'ADMIN' ? 'Rahbar Moduli' : 'Kassir Moduli'}
            </span>
        </div>

        <nav className="mt-2 flex flex-col gap-2 px-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeView(item.id as ViewState)}
                className={`flex items-center gap-3 p-3 rounded-xl transition-all duration-200 group ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon size={22} className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'} />
                <span className="hidden md:block font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-700">
        <button 
          onClick={onLogout}
          className="flex items-center gap-3 p-3 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-xl w-full transition-colors"
        >
          <LogOut size={22} />
          <span className="hidden md:block font-medium">Chiqish</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;