import React, { useState, useEffect } from 'react';
import { 
  getProducts, getCategories, getBrands, createProduct, 
  adjustStock, importProductsCsv, createCategory, createBrand 
} from '../../services/productService';
import { useBusiness } from '../../context/BusinessContext';
import { 
  Plus, Search, Package, Tag, Layers, 
  AlertTriangle, Upload, Loader2, ArrowLeft, Check, AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ProductData {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  cost_price: string;
  selling_price: string;
  alert_quantity: number;
  track_stock: boolean;
  has_variants: boolean;
  stock_quantity: number;
  category?: { name: string } | null;
  brand?: { name: string } | null;
  variants: Array<{ id: string; name: string; sku: string; stock_quantity: number }>;
}

const ProductsCatalog: React.FC = () => {
  const navigate = useNavigate();
  const { business } = useBusiness();

  // Catalog states
  const [products, setProducts] = useState<ProductData[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Active item for adjustment
  const [selectedProduct, setSelectedProduct] = useState<ProductData | null>(null);

  // Loading & Notification states
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Product creation form fields
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [alertQuantity, setAlertQuantity] = useState('10');
  const [trackStock, setTrackStock] = useState(true);

  // Stock adjustment fields
  const [adjQuantity, setAdjQuantity] = useState('10');
  const [adjType, setAdjType] = useState<'in' | 'out' | 'adjustment' | 'damaged'>('adjustment');
  const [adjRemarks, setAdjRemarks] = useState('');

  // CSV file import state
  const [csvFile, setCsvFile] = useState<File | null>(null);

  // Quick Category/Brand creation
  const [newCatName, setNewCatName] = useState('');
  const [isCatLoading, setIsCatLoading] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [isBrandLoading, setIsBrandLoading] = useState(false);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 4000);
    return () => clearTimeout(handler);
  }, [search]);

  // Load items on dependencies change
  useEffect(() => {
    fetchProducts();
  }, [currentPage, selectedCategory, selectedBrand, debouncedSearch]);

  // Initial lookup data
  useEffect(() => {
    fetchFilters();
  }, []);

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const response = await getProducts({
        category_id: selectedCategory || undefined,
        brand_id: selectedBrand || undefined,
        search: debouncedSearch || undefined,
        page: currentPage
      });
      setProducts(response.data);
      setTotalCount(response.total);
      setTotalPages(response.last_page);
    } catch (e) {
      console.error(e);
      showNotification('error', 'Failed to retrieve products list.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFilters = async () => {
    try {
      const catData = await getCategories();
      const brandData = await getBrands();
      setCategories(catData.categories);
      setBrands(brandData.brands);
    } catch (e) {
      console.error(e);
    }
  };

  const showNotification = (type: 'success' | 'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => {
      setStatusMsg(null);
    }, 4000);
  };

  // Add category quickly from modal
  const handleQuickCategory = async () => {
    if (!newCatName.trim()) return;
    setIsCatLoading(true);
    try {
      const result = await createCategory({ name: newCatName });
      setCategories([...categories, result.category]);
      setCategoryId(result.category.id);
      setNewCatName('');
      showNotification('success', 'Category created successfully');
    } catch (e: any) {
      showNotification('error', e.response?.data?.message || 'Failed to create category.');
    } finally {
      setIsCatLoading(false);
    }
  };

  // Add brand quickly from modal
  const handleQuickBrand = async () => {
    if (!newBrandName.trim()) return;
    setIsBrandLoading(true);
    try {
      const result = await createBrand({ name: newBrandName });
      setBrands([...brands, result.brand]);
      setBrandId(result.brand.id);
      setNewBrandName('');
      showNotification('success', 'Brand created successfully');
    } catch (e: any) {
      showNotification('error', e.response?.data?.message || 'Failed to create brand.');
    } finally {
      setIsBrandLoading(false);
    }
  };

  // Create Product handler
  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await createProduct({
        name,
        sku: sku || undefined,
        barcode: barcode || undefined,
        category_id: categoryId || undefined,
        brand_id: brandId || undefined,
        cost_price: parseFloat(costPrice),
        selling_price: parseFloat(sellingPrice),
        alert_quantity: parseInt(alertQuantity),
        track_stock: trackStock,
        has_variants: false
      });

      setIsCreateModalOpen(false);
      fetchProducts();
      showNotification('success', 'Product created successfully.');
      
      // Clear fields
      setName(''); setSku(''); setBarcode(''); setCostPrice('');
      setSellingPrice(''); setCategoryId(''); setBrandId(''); setAlertQuantity('10');
    } catch (err: any) {
      showNotification('error', err.response?.data?.message || 'Failed to save product.');
    } finally {
      setIsLoading(false);
    }
  };

  // Adjust stock handler
  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setIsLoading(true);

    try {
      await adjustStock({
        product_id: selectedProduct.id,
        quantity: parseInt(adjQuantity),
        type: adjType,
        remarks: adjRemarks || undefined
      });

      setIsAdjustModalOpen(false);
      fetchProducts();
      showNotification('success', 'Stock count adjusted successfully.');
      
      setAdjRemarks('');
      setAdjQuantity('10');
      setSelectedProduct(null);
    } catch (err: any) {
      showNotification('error', err.response?.data?.message || 'Failed to adjust stock.');
    } finally {
      setIsLoading(false);
    }
  };

  // Import CSV handler
  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) return;
    setIsLoading(true);

    try {
      const response = await importProductsCsv(csvFile);
      setIsImportModalOpen(false);
      fetchProducts();
      fetchFilters();
      showNotification('success', response.message || 'CSV imported successfully.');
      setCsvFile(null);
    } catch (err: any) {
      showNotification('error', err.response?.data?.message || 'Failed to import CSV.');
    } finally {
      setIsLoading(false);
    }
  };

  const getCurrencySymbol = () => {
    return business?.currency === 'EUR' ? '€' : business?.currency === 'GBP' ? '£' : '$';
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-8 antialiased">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Breadcrumb Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="w-10 h-10 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800/80 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white transition-all cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white bg-clip-text bg-gradient-to-r from-zinc-50 to-zinc-400">
                Products & Inventory
              </h1>
              <p className="text-zinc-500 text-sm mt-1 font-medium">
                Add products, monitor inventory stock levels, and audit stock adjustments.
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="px-4 py-2.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-300 hover:text-white text-sm font-semibold rounded-xl flex items-center gap-2 transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Import CSV</span>
            </button>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-purple-500/10 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>
        </div>

        {/* Notifications Alert */}
        {statusMsg && (
          <div className={`p-4 border rounded-xl flex items-center gap-3 animate-pulse ${
            statusMsg.type === 'success' 
              ? 'bg-emerald-950/40 border-emerald-900/50 text-emerald-400' 
              : 'bg-red-950/40 border-red-900/50 text-red-400'
          }`}>
            {statusMsg.type === 'success' ? <Check className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span className="text-sm font-semibold">{statusMsg.text}</span>
          </div>
        )}

        {/* Filter bar */}
        <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4">
          <div className="relative w-full md:flex-1">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search by name, SKU or barcode (400ms debounce)..."
              className="w-full pl-9 pr-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-purple-500 transition-colors placeholder-zinc-600"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap w-full md:w-auto items-center gap-3">
            <div className="relative flex-1 sm:flex-initial">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Layers className="w-4 h-4" />
              </span>
              <select
                className="w-full pl-9 pr-8 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-purple-500 text-zinc-300 transition-colors"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="relative flex-1 sm:flex-initial">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Tag className="w-4 h-4" />
              </span>
              <select
                className="w-full pl-9 pr-8 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-purple-500 text-zinc-300 transition-colors"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
              >
                <option value="">All Brands</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Catalog List */}
        <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl overflow-hidden">
          {isLoading ? (
            <div className="p-12 flex flex-col items-center justify-center text-zinc-500">
              <Loader2 className="w-8 h-8 animate-spin text-purple-500 mb-2" />
              <p className="text-sm font-semibold">Loading product records...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 flex flex-col items-center justify-center">
              <Package className="w-12 h-12 text-zinc-700 mb-4" />
              <h3 className="text-lg font-bold text-white mb-1">No products found</h3>
              <p className="text-sm text-zinc-650 max-w-xs leading-relaxed">
                Try modifying your search or upload a CSV file to import products in bulk.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm text-zinc-300">
                <thead className="bg-zinc-950 border-b border-zinc-850 text-xs font-bold uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="px-6 py-4">Item Details</th>
                    <th className="px-6 py-4">Catalog Code</th>
                    <th className="px-6 py-4">Financials</th>
                    <th className="px-6 py-4">Current Stock</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850/50">
                  {products.map((product) => {
                    const isLowStock = product.track_stock && product.stock_quantity <= product.alert_quantity;

                    return (
                      <tr key={product.id} className="hover:bg-zinc-900/10 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-white text-base">{product.name}</p>
                          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 mt-1 font-semibold">
                            {product.category?.name || 'Uncategorized'} • {product.brand?.name || 'No Brand'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-zinc-400 text-xs tracking-wider">SKU: {product.sku}</p>
                          {product.barcode && (
                            <p className="text-zinc-600 text-xs font-semibold mt-0.5">BC: {product.barcode}</p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-zinc-400 text-xs">Cost: {getCurrencySymbol()}{product.cost_price}</p>
                          <p className="font-semibold text-white text-sm mt-0.5">Price: {getCurrencySymbol()}{product.selling_price}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <span className={`text-base font-extrabold px-3 py-1 rounded-xl shadow-inner border ${
                              isLowStock 
                                ? 'bg-red-950/30 border-red-900/40 text-red-400' 
                                : 'bg-zinc-950 border-zinc-850 text-zinc-200'
                            }`}>
                              {product.stock_quantity}
                            </span>
                            {isLowStock && (
                              <div className="flex items-center gap-1 text-red-500" title="Low stock level warning">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span className="text-[10px] font-extrabold uppercase tracking-wider">Low</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => {
                                setSelectedProduct(product);
                                setIsAdjustModalOpen(true);
                              }}
                              className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 rounded-lg text-xs font-semibold text-purple-400 hover:text-purple-300 transition-all cursor-pointer"
                            >
                              Adjust Stock
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="bg-zinc-950 border-t border-zinc-850 px-6 py-4 flex items-center justify-between">
              <span className="text-xs text-zinc-500 font-semibold">
                Page {currentPage} of {totalPages} ({totalCount} items cataloged)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                  className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 disabled:opacity-40 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                >
                  Prev
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                  className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 disabled:opacity-40 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Modal: Create Product */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-scale">
            <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-purple-400" />
                Add Catalog Product
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleCreateProduct} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Product Name</label>
                  <input
                    type="text" required
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm transition-colors text-white"
                    placeholder="Enter product title"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Category</label>
                  <div className="flex gap-2">
                    <select
                      className="flex-1 px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-zinc-300"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                    >
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Brand</label>
                  <select
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-zinc-300"
                    value={brandId}
                    onChange={(e) => setBrandId(e.target.value)}
                  >
                    <option value="">Select Brand</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">SKU Code (Auto if empty)</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white"
                    placeholder="e.g. BAR-CODE-00"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Barcode (Auto if empty)</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white"
                    placeholder="EAN-13, UPC code"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Cost Price ({getCurrencySymbol()})</label>
                  <input
                    type="number" step="0.01" required
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white font-mono"
                    placeholder="0.00"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Selling Price ({getCurrencySymbol()})</label>
                  <input
                    type="number" step="0.01" required
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white font-mono"
                    placeholder="0.00"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Alert Quantity Warning</label>
                  <input
                    type="number" required
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white"
                    value={alertQuantity}
                    onChange={(e) => setAlertQuantity(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-3 mt-8">
                  <input
                    type="checkbox"
                    id="track_stock"
                    className="w-4 h-4 accent-purple-600 rounded"
                    checked={trackStock}
                    onChange={(e) => setTrackStock(e.target.checked)}
                  />
                  <label htmlFor="track_stock" className="text-zinc-300 text-sm font-semibold cursor-pointer">Track inventory count</label>
                </div>
              </div>

              {/* Sub-form: Quick category addition */}
              <div className="bg-zinc-950/40 p-4 border border-zinc-850 rounded-xl space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Quickly add categories & brands</h4>
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 flex gap-2">
                    <input
                      type="text"
                      placeholder="Category name"
                      className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-850 rounded-lg text-xs focus:outline-none focus:border-purple-500 text-white"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                    />
                    <button
                      type="button"
                      disabled={isCatLoading}
                      onClick={handleQuickCategory}
                      className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-lg text-xs font-semibold border border-zinc-800 transition-colors cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                  <div className="flex-1 flex gap-2">
                    <input
                      type="text"
                      placeholder="Brand name"
                      className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-850 rounded-lg text-xs focus:outline-none focus:border-purple-500 text-white"
                      value={newBrandName}
                      onChange={(e) => setNewBrandName(e.target.value)}
                    />
                    <button
                      type="button"
                      disabled={isBrandLoading}
                      onClick={handleQuickBrand}
                      className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-lg text-xs font-semibold border border-zinc-800 transition-colors cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-5 mt-5">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-400 hover:text-white text-sm font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-2"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Save Product</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Adjust Stock */}
      {isAdjustModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scale">
            <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-purple-400" />
                Adjust Stock Quantity
              </h3>
              <button
                onClick={() => setIsAdjustModalOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleAdjustStock} className="p-6 space-y-6">
              <div>
                <p className="text-zinc-500 text-xs font-semibold uppercase tracking-wider">Target Catalog Item</p>
                <p className="text-white text-lg font-bold mt-1">{selectedProduct.name}</p>
                <p className="text-zinc-400 text-xs mt-0.5 font-semibold font-mono">SKU: {selectedProduct.sku}</p>
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Adjustment Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjType('in')}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                      adjType === 'in'
                        ? 'bg-emerald-950/30 border-emerald-500/50 text-emerald-400'
                        : 'bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-white'
                    }`}
                  >
                    Receive Stock (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjType('damaged')}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                      adjType === 'damaged'
                        ? 'bg-red-950/30 border-red-500/50 text-red-400'
                        : 'bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-white'
                    }`}
                  >
                    Mark Damaged (-)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5">
                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Quantity count</label>
                  <input
                    type="number" required
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white"
                    value={adjQuantity}
                    onChange={(e) => setAdjQuantity(e.target.value)}
                  />
                  <p className="text-[10px] text-zinc-500 font-semibold mt-1.5 leading-relaxed">
                    Note: For 'Mark Damaged', input a positive value; the API automatically subtracts this count.
                  </p>
                </div>

                <div>
                  <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Adjustment remarks</label>
                  <textarea
                    rows={2} required
                    className="w-full px-4 py-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl focus:outline-none focus:border-purple-500 text-sm text-white resize-none"
                    placeholder="e.g. Received shipment, Stock correction..."
                    value={adjRemarks}
                    onChange={(e) => setAdjRemarks(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-5 mt-5">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-4 py-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-400 hover:text-white text-sm font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-2"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Apply stock changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Import CSV */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scale">
            <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-purple-400" />
                Bulk Import Products Catalog
              </h3>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleImportCsv} className="p-6 space-y-6">
              
              <div className="bg-zinc-950/40 p-4 border border-zinc-850 rounded-xl text-xs space-y-2 text-zinc-400 leading-relaxed font-medium">
                <p className="font-bold text-zinc-200">CSV Requirements:</p>
                <p>1. Must contain column headers in the first row.</p>
                <p>2. Required columns: <code className="text-purple-400 bg-purple-950/20 px-1 py-0.5 rounded">name</code>, <code className="text-purple-400 bg-purple-950/20 px-1 py-0.5 rounded">cost_price</code>, <code className="text-purple-400 bg-purple-950/20 px-1 py-0.5 rounded">selling_price</code>.</p>
                <p>3. Optional columns: <code className="text-zinc-300">sku</code>, <code className="text-zinc-300">barcode</code>, <code className="text-zinc-300">category</code>, <code className="text-zinc-300">brand</code>, <code className="text-zinc-300">alert_quantity</code>.</p>
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-2">Upload CSV File</label>
                <div className="w-full bg-zinc-950/50 border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer relative hover:border-zinc-700/50 transition-colors">
                  <input
                    type="file"
                    accept=".csv"
                    required
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setCsvFile(file);
                    }}
                  />
                  <Package className="w-10 h-10 text-zinc-700 mb-2" />
                  <p className="text-sm font-semibold text-zinc-300">
                    {csvFile ? csvFile.name : 'Select file or drag it here'}
                  </p>
                  <p className="text-[10px] text-zinc-500 font-semibold mt-1">CSV file up to 4MB</p>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-5 mt-5">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-400 hover:text-white text-sm font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !csvFile}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-2"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Execute Import</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductsCatalog;
