import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { 
  LogOut, Store, Users, DollarSign, ShoppingBag, 
  Shield, TrendingUp, AlertTriangle, Settings, RefreshCw 
} from 'lucide-react';
import type { RootState } from '../../store/store';
import { logout } from '../../store/slices/authSlice';
import { useBusiness } from '../../context/BusinessContext';
import { getReportSummary } from '../../services/reportService';

interface DashboardStats {
  total_sales: number;
  net_income: number;
  total_transactions: number;
  low_stock_count: number;
}

const Dashboard: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  const { business } = useBusiness();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Metrics state
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setIsLoading(true);
      const data = await getReportSummary();
      setStats(data);
    } catch (e) {
      console.error("Failed to load dashboard metrics: ", e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const getCurrencySymbol = () => {
    return business?.currency === 'EUR' ? '€' : business?.currency === 'GBP' ? '£' : '$';
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans antialiased">
      {/* Navbar header */}
      <header className="bg-zinc-900/50 backdrop-blur-md border-b border-zinc-800/80 px-6 py-4 flex items-center justify-between sticky top-0 z-50 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-md shadow-purple-500/10">
            <Store className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">{business?.name || 'Mega POS'}</h1>
            <p className="text-zinc-500 text-xs font-semibold">Store Dashboard</p>
          </div>
        </div>

        {/* User profile controls */}
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-zinc-200">{user?.name}</p>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-purple-400 bg-purple-950/40 px-2 py-0.5 border border-purple-900/50 rounded-full mt-0.5">
              <Shield className="w-3 h-3" />
              {user?.role.name}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="w-10 h-10 bg-zinc-900 border border-zinc-850 hover:bg-zinc-800 hover:border-zinc-700/80 rounded-xl flex items-center justify-center text-zinc-400 hover:text-red-400 transition-all duration-200 cursor-pointer"
            title="Log Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Workspace Panel */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 space-y-8 overflow-y-auto">
        
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white bg-gradient-to-r from-zinc-50 to-zinc-400 bg-clip-text">
              Welcome back, {user?.name.split(' ')[0]}!
            </h2>
            <p className="text-zinc-500 text-sm mt-1 font-medium">
              Here is the performance report for <span className="text-purple-400 font-semibold">{user?.branch?.name || 'All Branches'}</span>.
            </p>
          </div>

          {/* Quick POS action button */}
          <div className="flex gap-2">
            <button 
              onClick={fetchStats}
              className="w-12 h-12 bg-zinc-900 border border-zinc-800 hover:bg-zinc-855 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button 
              onClick={() => navigate('/pos')}
              className="px-5 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm uppercase tracking-wider rounded-xl shadow-lg shadow-purple-500/15 flex items-center justify-center gap-2 transition-all duration-200 transform active:scale-98 cursor-pointer"
            >
              <Store className="w-5 h-5" />
              <span>Open POS Screen</span>
            </button>
          </div>
        </div>

        {/* Dashboard Stat Cards */}
        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center text-zinc-500 bg-zinc-900/10 border border-zinc-850 rounded-2xl">
            <RefreshCw className="w-8 h-8 animate-spin text-purple-500 mb-2" />
            <p className="text-xs font-bold uppercase tracking-wider">Syncing branch data...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6 transition-all hover:border-zinc-800/80 hover:bg-zinc-900/50">
              <div className="flex items-center justify-between mb-4">
                <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Gross Sales</span>
                <div className="w-10 h-10 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
              <p className="text-3xl font-bold tracking-tight text-white">{getCurrencySymbol()}{stats?.total_sales.toFixed(2)}</p>
              <span className="text-xs text-zinc-500 font-semibold mt-2 block">Accumulated gross income</span>
            </div>

            <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6 transition-all hover:border-zinc-800/80 hover:bg-zinc-900/50">
              <div className="flex items-center justify-between mb-4">
                <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Net profit</span>
                <div className="w-10 h-10 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-center justify-center text-purple-400">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <p className="text-3xl font-bold tracking-tight text-white">{getCurrencySymbol()}{stats?.net_income.toFixed(2)}</p>
              <span className="text-xs text-purple-400 font-semibold mt-2 block">Deducting costs and expenses</span>
            </div>

            <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6 transition-all hover:border-zinc-800/80 hover:bg-zinc-900/50">
              <div className="flex items-center justify-between mb-4">
                <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Completed Sales</span>
                <div className="w-10 h-10 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-center justify-center text-blue-400">
                  <ShoppingBag className="w-5 h-5" />
                </div>
              </div>
              <p className="text-3xl font-bold tracking-tight text-white">{stats?.total_transactions}</p>
              <span className="text-xs text-zinc-500 font-medium mt-2 block">Registered checkout bills</span>
            </div>

            <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6 transition-all hover:border-zinc-800/80 hover:bg-zinc-900/50">
              <div className="flex items-center justify-between mb-4">
                <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Low Stock alerts</span>
                <div className="w-10 h-10 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-center text-amber-400">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </div>
              <p className="text-3xl font-bold tracking-tight text-white">{stats?.low_stock_count}</p>
              <span className={`text-xs font-semibold mt-2 block ${stats && stats.low_stock_count > 0 ? 'text-amber-400' : 'text-zinc-500'}`}>
                {stats && stats.low_stock_count > 0 ? 'Reorder needed' : 'All counts healthy'}
              </span>
            </div>

          </div>
        )}

        {/* Action Panels */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {/* Register Card */}
          <div className="bg-zinc-900/20 border border-zinc-850 rounded-2xl p-6 text-center flex flex-col items-center justify-between min-h-[250px]">
            <div className="flex flex-col items-center">
              <Store className="w-10 h-10 text-purple-400 mb-3" />
              <h3 className="text-lg font-bold text-white mb-2">POS Register</h3>
              <p className="text-zinc-500 text-xs font-semibold max-w-xs mb-4 leading-relaxed">
                Barcode scanning, split payments, and thermal receipt printing interface.
              </p>
            </div>
            <button
              onClick={() => navigate('/pos')}
              className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer w-full uppercase tracking-wider"
            >
              Launch POS
            </button>
          </div>

          {/* Inventory Card (Manager, Owner, and Inventory-staff) */}
          {user && ['owner', 'super-admin', 'manager', 'inventory-staff'].includes(user.role.slug) && (
            <div className="bg-zinc-900/20 border border-zinc-850 rounded-2xl p-6 text-center flex flex-col items-center justify-between min-h-[250px]">
              <div className="flex flex-col items-center">
                <ShoppingBag className="w-10 h-10 text-blue-400 mb-3" />
                <h3 className="text-lg font-bold text-white mb-2">Inventory Manager</h3>
                <p className="text-zinc-500 text-xs font-semibold max-w-xs mb-4 leading-relaxed">
                  Manage product catalog items, adjust branch stock levels, and upload CSV lists.
                </p>
              </div>
              <button
                onClick={() => navigate('/inventory/products')}
                className="px-5 py-2.5 bg-zinc-900 border border-zinc-850 hover:bg-zinc-850 text-zinc-300 hover:text-white text-xs font-bold rounded-xl transition-all cursor-pointer w-full uppercase tracking-wider"
              >
                Manage Stock
              </button>
            </div>
          )}

          {/* Loyalty Customers Card */}
          <div className="bg-zinc-900/20 border border-zinc-850 rounded-2xl p-6 text-center flex flex-col items-center justify-between min-h-[250px]">
            <div className="flex flex-col items-center">
              <Users className="w-10 h-10 text-emerald-400 mb-3" />
              <h3 className="text-lg font-bold text-white mb-2">Loyalty Shoppers</h3>
              <p className="text-zinc-500 text-xs font-semibold max-w-xs mb-4 leading-relaxed">
                Add customers, edit contact details, and check shopper loyalty point ledgers.
              </p>
            </div>
            <button
              onClick={() => navigate('/customers')}
              className="px-5 py-2.5 bg-zinc-900 border border-zinc-850 hover:bg-zinc-850 text-zinc-300 hover:text-white text-xs font-bold rounded-xl transition-all cursor-pointer w-full uppercase tracking-wider"
            >
              View Customers
            </button>
          </div>

          {/* Financial Statements Card (Owner, accountant, manager) */}
          {user && ['owner', 'super-admin', 'manager', 'accountant'].includes(user.role.slug) && (
            <div className="bg-zinc-900/20 border border-zinc-850 rounded-2xl p-6 text-center flex flex-col items-center justify-between min-h-[250px]">
              <div className="flex flex-col items-center">
                <TrendingUp className="w-10 h-10 text-teal-400 mb-3" />
                <h3 className="text-lg font-bold text-white mb-2">Analytical Reports</h3>
                <p className="text-zinc-500 text-xs font-semibold max-w-xs mb-4 leading-relaxed">
                  Analyze sales statements, profit logs, charts, and download CSV datasheets.
                </p>
              </div>
              <button
                onClick={() => navigate('/reports')}
                className="px-5 py-2.5 bg-zinc-900 border border-zinc-850 hover:bg-zinc-850 text-zinc-300 hover:text-white text-xs font-bold rounded-xl transition-all cursor-pointer w-full uppercase tracking-wider"
              >
                Open Analytics
              </button>
            </div>
          )}

          {/* Settings Card (Owner only) */}
          {user?.role.slug === 'owner' && (
            <div className="bg-zinc-900/20 border border-zinc-850 rounded-2xl p-6 text-center flex flex-col items-center justify-between min-h-[250px]">
              <div className="flex flex-col items-center">
                <Settings className="w-10 h-10 text-indigo-400 mb-3" />
                <h3 className="text-lg font-bold text-white mb-2">Business settings</h3>
                <p className="text-zinc-500 text-xs font-semibold max-w-xs mb-4 leading-relaxed">
                  Customize logo, receipt footer, currency parameters, and branches.
                </p>
              </div>
              <button
                onClick={() => navigate('/settings/business')}
                className="px-5 py-2.5 bg-zinc-900 border border-zinc-855 hover:bg-zinc-850 text-zinc-300 hover:text-white text-xs font-bold rounded-xl transition-all cursor-pointer w-full uppercase tracking-wider"
              >
                Configure Settings
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
