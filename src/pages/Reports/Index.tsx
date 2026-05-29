import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, DollarSign, ShoppingBag, 
  AlertTriangle, TrendingUp, Download, RefreshCw, FileText 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from 'recharts';
import { getReportSummary, getSalesChart, getLowStock } from '../../services/reportService';
import { useBusiness } from '../../context/BusinessContext';

interface ReportSummaryData {
  total_sales: number;
  total_cost: number;
  gross_profit: number;
  total_expenses: number;
  net_income: number;
  total_transactions: number;
  low_stock_count: number;
}

interface ChartRow {
  date: string;
  sales: number;
  profit: number;
  orders: number;
}

const ReportsDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { business } = useBusiness();

  // Summary Metrics States
  const [summary, setSummary] = useState<ReportSummaryData | null>(null);
  const [chartData, setChartData] = useState<ChartRow[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Date filters for export
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchReportDetails();
  }, []);

  const fetchReportDetails = async () => {
    setIsLoading(true);
    try {
      const summaryRes = await getReportSummary();
      const chartRes = await getSalesChart(30);
      const lowStockRes = await getLowStock();
      
      setSummary(summaryRes);
      setChartData(chartRes);
      setLowStockProducts(lowStockRes);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const getCurrencySymbol = () => {
    return business?.currency === 'EUR' ? '€' : business?.currency === 'GBP' ? '£' : '$';
  };



  const handleDownloadBlob = async () => {
    try {
      const api = (await import('../../services/api')).default;
      const response = await api.get('/reports/export-sales', {
        params: {
          start_date: startDate || undefined,
          end_date: endDate || undefined
        },
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `sales_report_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error("CSV download failed: ", e);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-8 antialiased">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="w-10 h-10 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white transition-all cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white bg-clip-text bg-gradient-to-r from-zinc-50 to-zinc-400">
                Analytical Statements
              </h1>
              <p className="text-zinc-500 text-sm mt-1 font-medium">
                Track revenue margins, download reports, and audit branch registers.
              </p>
            </div>
          </div>
          <button
            onClick={fetchReportDetails}
            className="px-4 py-2.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-300 hover:text-white text-xs font-bold uppercase rounded-xl flex items-center gap-2 transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh Dashboard</span>
          </button>
        </div>

        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center text-zinc-500">
            <RefreshCw className="w-8 h-8 animate-spin text-purple-500 mb-2" />
            <p className="text-xs font-bold uppercase tracking-wider">Compiling analytical metrics...</p>
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              
              <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Gross Sales</span>
                  <div className="w-9 h-9 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-center text-emerald-400">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white">
                  {getCurrencySymbol()}{summary?.total_sales.toFixed(2)}
                </h3>
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mt-1 block">
                  Transactions count: {summary?.total_transactions}
                </span>
              </div>

              <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Net Profit</span>
                  <div className="w-9 h-9 bg-purple-500/10 border border-purple-500/20 rounded-lg flex items-center justify-center text-purple-400">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white">
                  {getCurrencySymbol()}{summary?.net_income.toFixed(2)}
                </h3>
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mt-1 block">
                  Margins margin: {summary && summary.total_sales > 0 ? ((summary.net_income / summary.total_sales) * 100).toFixed(1) : 0}%
                </span>
              </div>

              <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Expenses</span>
                  <div className="w-9 h-9 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center justify-center text-red-400">
                    <FileText className="w-5 h-5" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white">
                  {getCurrencySymbol()}{summary?.total_expenses.toFixed(2)}
                </h3>
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mt-1 block">
                  Operations and salaries
                </span>
              </div>

              <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Low Stock alerts</span>
                  <div className="w-9 h-9 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center justify-center text-amber-400">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white">
                  {summary?.low_stock_count}
                </h3>
                <span className={`text-[10px] font-bold uppercase tracking-wider mt-1 block ${
                  summary && summary.low_stock_count > 0 ? 'text-red-400' : 'text-zinc-500'
                }`}>
                  {summary && summary.low_stock_count > 0 ? 'Reorder immediately' : 'Healthy count'}
                </span>
              </div>

            </div>

            {/* Sales Chart Section */}
            <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6">
              <h3 className="text-base font-bold text-white mb-6 uppercase tracking-wider">30-Day Sales & Profit Trends</h3>
              <div className="h-80 w-full font-mono text-[10px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="date" stroke="#71717a" />
                    <YAxis stroke="#71717a" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px' }}
                      labelStyle={{ color: '#a1a1aa', fontWeight: 'bold' }}
                    />
                    <Area type="monotone" dataKey="sales" name="Sales" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                    <Area type="monotone" dataKey="profit" name="Net Profit" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Reports Exporters & Low Stock panels */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* CSV Exporter panel */}
              <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6 lg:col-span-1 space-y-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Export Data Sheets</h3>
                  <p className="text-zinc-500 text-xs leading-relaxed font-semibold">
                    Download chronological spreadsheets of all register transactions for bookkeeping.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-zinc-400 text-[10px] font-bold uppercase tracking-wider mb-2">Start Date</label>
                    <input
                      type="date"
                      className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-400 text-[10px] font-bold uppercase tracking-wider mb-2">End Date</label>
                    <input
                      type="date"
                      className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  onClick={handleDownloadBlob}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download CSV Sheet</span>
                </button>
              </div>

              {/* Low stock panel */}
              <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6 lg:col-span-2 space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Low Stock Inventory Alerts</h3>
                
                <div className="overflow-y-auto max-h-72 pr-1 space-y-3">
                  {lowStockProducts.length === 0 ? (
                    <div className="py-12 text-center text-zinc-650 flex flex-col items-center justify-center">
                      <ShoppingBag className="w-10 h-10 mb-2" />
                      <p className="text-xs font-bold uppercase">All stock counts healthy</p>
                    </div>
                  ) : (
                    lowStockProducts.map(prod => (
                      <div key={prod.id} className="p-3 bg-zinc-950/40 border border-zinc-850 rounded-xl flex items-center justify-between gap-3">
                        <div>
                          <p className="font-extrabold text-white text-xs">{prod.name}</p>
                          <p className="text-[10px] text-zinc-500 font-semibold mt-0.5">SKU: {prod.sku}</p>
                        </div>
                        <div className="text-right">
                          <span className="inline-block text-[10px] bg-red-950/40 border border-red-900/50 text-red-400 font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg">
                            Stock: {prod.stock_quantity} / Alert: {prod.alert_quantity}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </>
        )}

      </div>
    </div>
  );
};

export default ReportsDashboard;
