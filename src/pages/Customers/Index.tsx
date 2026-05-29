import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Search, Plus, User, Award, 
  Phone, Mail, MapPin, Edit2, Loader2, Check, AlertCircle 
} from 'lucide-react';
import { getCustomers, createCustomer, updateCustomer } from '../../services/customerService';

interface CustomerData {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  tax_number: string | null;
  points: number;
}

const CustomersDashboard: React.FC = () => {
  const navigate = useNavigate();

  // States
  const [customers, setCustomers] = useState<CustomerData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Modals
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCust, setSelectedCust] = useState<CustomerData | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [taxNumber, setTaxNumber] = useState('');

  // Notification
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Search debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchCustomers();
  }, [debouncedSearch]);

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const response = await getCustomers(debouncedSearch || undefined);
      setCustomers(response.data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const triggerStatus = (type: 'success' | 'error', text: string) => {
    setStatus({ type, text });
    setTimeout(() => setStatus(null), 4000);
  };

  const handleEditClick = (cust: CustomerData) => {
    setSelectedCust(cust);
    setName(cust.name);
    setPhone(cust.phone || '');
    setEmail(cust.email || '');
    setAddress(cust.address || '');
    setTaxNumber(cust.tax_number || '');
    setIsOpen(true);
  };

  const handleAddClick = () => {
    setSelectedCust(null);
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setTaxNumber('');
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const payload = {
        name,
        phone: phone || undefined,
        email: email || undefined,
        address: address || undefined,
        tax_number: taxNumber || undefined
      };

      if (selectedCust) {
        await updateCustomer(selectedCust.id, payload);
        triggerStatus('success', 'Customer profile updated successfully.');
      } else {
        await createCustomer(payload);
        triggerStatus('success', 'Loyalty customer registered successfully.');
      }

      setIsOpen(false);
      fetchCustomers();
    } catch (err: any) {
      triggerStatus('error', err.response?.data?.message || 'Failed to save customer profiles.');
    } finally {
      setIsLoading(false);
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
                Loyalty Customers
              </h1>
              <p className="text-zinc-500 text-sm mt-1 font-medium">
                Register shoppers, reward loyalty program members, and update contact coordinates.
              </p>
            </div>
          </div>
          <button
            onClick={handleAddClick}
            className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold rounded-xl flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register shopper</span>
          </button>
        </div>

        {/* Status Notification */}
        {status && (
          <div className={`p-4 border rounded-xl flex items-center gap-3 mb-4 shrink-0 transition-all ${
            status.type === 'success' 
              ? 'bg-emerald-950/40 border-emerald-900/50 text-emerald-400' 
              : 'bg-red-950/40 border-red-900/50 text-red-400'
          }`}>
            {status.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span className="text-xs font-bold uppercase tracking-wider">{status.text}</span>
          </div>
        )}

        {/* Filters */}
        <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4">
          <div className="relative w-full">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search shoppers by phone, email, or name..."
              className="w-full pl-9 pr-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-purple-500 transition-colors placeholder-zinc-650"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Catalog */}
        <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl overflow-hidden">
          {isLoading && customers.length === 0 ? (
            <div className="p-12 flex flex-col items-center justify-center text-zinc-500">
              <Loader2 className="w-8 h-8 animate-spin text-purple-500 mb-2" />
              <p className="text-sm font-semibold">Loading shopper records...</p>
            </div>
          ) : customers.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 flex flex-col items-center justify-center">
              <User className="w-12 h-12 text-zinc-800 mb-4" />
              <h3 className="text-lg font-bold text-white mb-1 font-sans">No shoppers registered</h3>
              <p className="text-sm text-zinc-650 max-w-xs leading-relaxed font-semibold">
                Start adding loyalty members to reward them with shopping points.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm text-zinc-300">
                <thead className="bg-zinc-950 border-b border-zinc-850 text-xs font-bold uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="px-6 py-4">Shopper Details</th>
                    <th className="px-6 py-4">Phone Coordinates</th>
                    <th className="px-6 py-4">Loyalty Points</th>
                    <th className="px-6 py-4">Address / Billing</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850/50">
                  {customers.map((cust) => (
                    <tr key={cust.id} className="hover:bg-zinc-900/10 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-white text-base">{cust.name}</p>
                        {cust.email && (
                          <span className="inline-flex items-center gap-1 text-xs text-zinc-500 mt-1 font-semibold">
                            <Mail className="w-3.5 h-3.5" /> {cust.email}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono text-zinc-400">
                        {cust.phone ? (
                          <span className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-zinc-600" />
                            {cust.phone}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-950/20 border border-purple-900/40 text-purple-400 rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-inner">
                          <Award className="w-4 h-4" />
                          {cust.points} Pts
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-zinc-400 max-w-xs truncate">
                        {cust.address ? (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                            {cust.address}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleEditClick(cust)}
                          className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 rounded-lg text-xs font-semibold text-purple-400 hover:text-purple-300 transition-all cursor-pointer inline-flex items-center gap-1"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* Modal: Add/Edit shopper */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scale">
            <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2 font-sans">
                <User className="w-5 h-5 text-purple-400" />
                {selectedCust ? 'Modify Shopper Profile' : 'Register Loyalty shopper'}
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Customer Name</label>
                <input
                  type="text" required
                  className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Phone Identifier</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white font-mono"
                    placeholder="+1 555..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">VAT/Tax Number</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white font-mono"
                    placeholder="VAT-..."
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Email address</label>
                <input
                  type="email"
                  className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Billing / Shipping address</label>
                <textarea
                  rows={2}
                  className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white resize-none"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-400 hover:text-white rounded-xl text-xs font-semibold uppercase tracking-wider transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold uppercase tracking-wider shadow-lg flex items-center gap-2"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{selectedCust ? 'Update profile' : 'Save registration'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default CustomersDashboard;
