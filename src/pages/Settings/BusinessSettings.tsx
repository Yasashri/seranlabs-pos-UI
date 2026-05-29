import React, { useState, useEffect } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { updateBusinessProfile } from '../../services/businessService';
import { Building2, Save, Upload, AlertCircle, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const BusinessSettings: React.FC = () => {
  const { business, refreshBusiness } = useBusiness();
  const navigate = useNavigate();

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [address, setAddress] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('');

  // Logo file state
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  // Status states
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Populate data when business context loads
  useEffect(() => {
    if (business) {
      setName(business.name || '');
      setEmail(business.email || '');
      setPhone(business.phone || '');
      setWebsite(business.website || '');
      setTaxNumber(business.tax_number || '');
      setCurrency(business.currency || 'USD');
      setAddress(business.address || '');
      setReceiptFooter(business.receipt_footer_text || '');
      
      if (business.logo_path) {
        // If logo is hosted locally on the backend, append the backend URL
        const backendBase = import.meta.env.VITE_API_BASE_URL 
          ? import.meta.env.VITE_API_BASE_URL.replace('/api/v1', '') 
          : 'http://127.0.0.1:8000';
        setLogoPreview(`${backendBase}${business.logo_path}`);
      }
    }
  }, [business]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setErrorMsg('Logo file exceeds 2MB maximum limit');
        return;
      }
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
      setErrorMsg(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('phone', phone);
      formData.append('website', website);
      formData.append('tax_number', taxNumber);
      formData.append('currency', currency);
      formData.append('address', address);
      formData.append('receipt_footer_text', receiptFooter);

      if (logoFile) {
        formData.append('logo', logoFile);
      }

      await updateBusinessProfile(formData);
      await refreshBusiness();
      
      setSuccessMsg('Business configurations updated successfully.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      if (err.response?.data?.errors) {
        const errors = err.response.data.errors;
        const firstKey = Object.keys(errors)[0];
        setErrorMsg(errors[firstKey][0]);
      } else {
        setErrorMsg(err.response?.data?.message || 'Failed to update business profile.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-8 antialiased selection:bg-purple-600 selection:text-white">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Breadcrumb Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-10 h-10 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800/80 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white transition-all cursor-pointer"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white bg-clip-text bg-gradient-to-r from-zinc-50 to-zinc-400">
              Business Configuration
            </h1>
            <p className="text-zinc-500 text-sm mt-1 font-medium">
              Manage your company profile, branding logos, and invoice styling.
            </p>
          </div>
        </div>

        {/* Message banners */}
        {successMsg && (
          <div className="bg-emerald-950/40 border border-emerald-900/50 rounded-xl p-4 flex items-center gap-3 text-emerald-400">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <p className="text-sm font-semibold">{successMsg}</p>
          </div>
        )}

        {errorMsg && (
          <div className="bg-red-950/40 border border-red-900/50 rounded-xl p-4 flex items-center gap-3 text-red-400">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-semibold">{errorMsg}</p>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-8">
          
          {/* Card: Logo Uploader */}
          <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Upload className="w-5 h-5 text-purple-400" />
              Company Logo
            </h3>
            
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Logo Preview Container */}
              <div className="w-32 h-32 bg-zinc-950 border-2 border-dashed border-zinc-850 rounded-2xl flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                {logoPreview ? (
                  <img src={logoPreview} alt="Company logo preview" className="w-full h-full object-contain" />
                ) : (
                  <Building2 className="w-12 h-12 text-zinc-700" />
                )}
              </div>

              {/* Upload Input Fields */}
              <div className="flex-1 space-y-3 text-center sm:text-left">
                <div>
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 rounded-xl text-zinc-300 hover:text-white text-sm font-semibold transition-all duration-200 cursor-pointer shadow-sm">
                    <Upload className="w-4 h-4" />
                    <span>Upload New Image</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                  </label>
                </div>
                <p className="text-xs text-zinc-500 font-medium leading-relaxed">
                  Supports JPEG, PNG, JPG, or WEBP. Recommended size: square (256x256px), maximum limit 2MB.
                </p>
              </div>
            </div>
          </div>

          {/* Card: Business Details */}
          <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-purple-400" />
              General Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-3 bg-zinc-950/60 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition-all"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Tax Number / VAT Registry
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3 bg-zinc-950/60 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition-all"
                  placeholder="e.g. VAT-889020"
                  value={taxNumber}
                  onChange={(e) => setTaxNumber(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Support Email
                </label>
                <input
                  type="email"
                  className="w-full px-4 py-3 bg-zinc-950/60 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition-all"
                  placeholder="contact@shop.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Phone Number
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3 bg-zinc-950/60 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition-all"
                  placeholder="+1 (234) 567-890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Website URL
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3 bg-zinc-950/60 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition-all"
                  placeholder="https://shop.com"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Currency Symbol
                </label>
                <select
                  className="w-full px-4 py-3 bg-zinc-950/60 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition-all"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="LKR">LKR (Rs.)</option>
                  <option value="JPY">JPY (¥)</option>
                </select>
              </div>

            </div>

            <div className="grid grid-cols-1 gap-6">
              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Company Address
                </label>
                <textarea
                  rows={3}
                  className="w-full px-4 py-3 bg-zinc-950/60 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition-all resize-none"
                  placeholder="123 Retail Lane, Corporate Blvd"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Bill Receipt Footer Disclaimer
                </label>
                <textarea
                  rows={2}
                  className="w-full px-4 py-3 bg-zinc-950/60 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition-all resize-none"
                  placeholder="e.g. Items returned within 7 days with billing slips are eligible for refunds."
                  value={receiptFooter}
                  onChange={(e) => setReceiptFooter(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Submit Actions */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-purple-500/15 flex items-center gap-2 transition-all duration-200 transform active:scale-98 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Saving Configuration...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>Save Configuration</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};

export default BusinessSettings;
