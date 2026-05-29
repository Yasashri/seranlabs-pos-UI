import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  ArrowLeft, Search, Package, ShoppingCart, User, Plus, 
  Trash2, DollarSign, CreditCard, Layers, Clipboard, Printer, Check, RefreshCw, AlertCircle
} from 'lucide-react';
import type { RootState } from '../../store/store';
import { useBusiness } from '../../context/BusinessContext';
import { getProducts, getCategories } from '../../services/productService';
import { getCustomers, createCustomer } from '../../services/customerService';
import { createSale, getSales, voidSale } from '../../services/saleService';
import { useBarcode } from '../../hooks/useBarcode';

interface ProductItem {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  cost_price: string;
  selling_price: string;
  track_stock: boolean;
  stock_quantity: number;
  category?: { name: string } | null;
  tax_id: string | null;
  tax?: { name: string; rate: string } | null;
}

interface CartItem {
  product: ProductItem;
  quantity: number;
}

interface CustomerData {
  id: string;
  name: string;
  phone: string | null;
}

const POSRegister: React.FC = () => {
  const navigate = useNavigate();
  const { business } = useBusiness();
  const { user } = useSelector((state: RootState) => state.auth);

  // States
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [notes, setNotes] = useState('');

  // Customer State
  const [customers, setCustomers] = useState<CustomerData[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerData | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [isAddCustOpen, setIsAddCustOpen] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');

  // Drafts (Hold / Resume) State
  const [draftSales, setDraftSales] = useState<any[]>([]);
  const [isDraftsOpen, setIsDraftsOpen] = useState(false);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);

  // Checkout Modal State
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<string>('cash');
  const [paidAmount, setPaidAmount] = useState<string>('');
  const [splitPayments, setSplitPayments] = useState<Array<{ payment_method: string; amount: number }>>([
    { payment_method: 'cash', amount: 0 },
    { payment_method: 'card', amount: 0 },
  ]);

  // Invoice Print Preview Modal State
  const [completedSale, setCompletedSale] = useState<any | null>(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  // Notifications
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Mount listeners
  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchCustomers();
    fetchDrafts();
  }, [activeCategory]);

  // Trigger search after query update
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchProducts();
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // Barcode scan hook trigger
  useBarcode((scannedBarcode) => {
    handleBarcodeScan(scannedBarcode);
  });

  const triggerNotification = (type: 'success' | 'error', text: string) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const response = await getProducts({
        category_id: activeCategory || undefined,
        search: searchQuery || undefined
      });
      setProducts(response.data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await getCategories();
      setCategories(response.categories);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchCustomers = async (search?: string) => {
    try {
      const response = await getCustomers(search);
      setCustomers(response.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDrafts = async () => {
    try {
      const response = await getSales({ status: 'draft' });
      setDraftSales(response.data);
    } catch (e) {
      console.error(e);
    }
  };

  // Barcode lookup logic
  const handleBarcodeScan = (barcode: string) => {
    const matched = products.find(p => p.barcode === barcode || p.sku === barcode);
    if (matched) {
      addToCart(matched);
      triggerNotification('success', `Scanned product: ${matched.name}`);
    } else {
      triggerNotification('error', `No product found for barcode: ${barcode}`);
    }
  };

  // Add Item to Cart
  const addToCart = (product: ProductItem) => {
    const existing = cart.find(item => item.product.id === product.id);
    if (existing) {
      if (product.track_stock && existing.quantity >= product.stock_quantity) {
        triggerNotification('error', `Insufficient stock count for ${product.name}`);
        return;
      }
      setCart(cart.map(item => 
        item.product.id === product.id 
          ? { ...item, quantity: item.quantity + 1 } 
          : item
      ));
    } else {
      if (product.track_stock && product.stock_quantity < 1) {
        triggerNotification('error', `Product ${product.name} is out of stock`);
        return;
      }
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  // Update Cart Quantity
  const updateQuantity = (productId: string, amount: number) => {
    const item = cart.find(i => i.product.id === productId);
    if (!item) return;

    const newQty = item.quantity + amount;
    if (newQty <= 0) {
      setCart(cart.filter(i => i.product.id !== productId));
      return;
    }

    if (amount > 0 && item.product.track_stock && newQty > item.product.stock_quantity) {
      triggerNotification('error', `Maximum stock limit reached.`);
      return;
    }

    setCart(cart.map(i => i.product.id === productId ? { ...i, quantity: newQty } : i));
  };

  // Cart Calculations
  const subTotal = cart.reduce((acc, item) => acc + (parseFloat(item.product.selling_price) * item.quantity), 0);
  
  // Tax aggregation
  const taxTotal = cart.reduce((acc, item) => {
    if (item.product.tax) {
      const rate = parseFloat(item.product.tax.rate);
      const itemSub = parseFloat(item.product.selling_price) * item.quantity;
      return acc + (itemSub * (rate / 100));
    }
    return acc;
  }, 0);

  const discountAmount = discountType === 'percentage' 
    ? subTotal * (discountValue / 100) 
    : discountValue;

  const grandTotal = Math.max(0, (subTotal - discountAmount) + taxTotal);

  // Quick select customer search
  const handleCustomerSearch = (val: string) => {
    setCustomerSearch(val);
    fetchCustomers(val);
  };

  // Add loyalty customer quick form
  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await createCustomer({ name: custName, phone: custPhone || undefined });
      setSelectedCustomer(response.customer);
      setIsAddCustOpen(false);
      setCustName('');
      setCustPhone('');
      fetchCustomers();
      triggerNotification('success', 'Customer registered.');
    } catch (e: any) {
      triggerNotification('error', e.response?.data?.message || 'Loyalty registration failed.');
    }
  };

  // Put Sale on Hold (Save Draft)
  const handleHoldSale = async () => {
    if (cart.length === 0) return;
    try {
      const payload = {
        customer_id: selectedCustomer?.id || null,
        discount_type: discountType,
        discount_value: discountValue,
        payment_method: 'cash',
        status: 'draft' as const,
        notes,
        items: cart.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity
        }))
      };

      await createSale(payload);
      triggerNotification('success', 'Sale placed on hold (Draft).');
      
      // Clear POS state
      setCart([]);
      setSelectedCustomer(null);
      setDiscountValue(0);
      setNotes('');
      setActiveDraftId(null);
      fetchDrafts();
    } catch (e: any) {
      triggerNotification('error', e.response?.data?.message || 'Failed to hold order.');
    }
  };

  // Recall draft sale
  const handleResumeDraft = (draft: any) => {
    // Populate cart
    const restoredCart: CartItem[] = draft.items.map((item: any) => ({
      product: {
        id: item.product_id,
        name: item.product?.name || 'Unknown',
        sku: item.product?.sku || 'SKU',
        barcode: item.product?.barcode,
        selling_price: item.unit_price,
        cost_price: item.product?.cost_price || '0.00',
        track_stock: item.product?.track_stock ?? true,
        stock_quantity: 999, // default faked for resumed checkout
        tax_id: item.product?.tax_id || null,
        tax: item.product?.tax
      },
      quantity: item.quantity
    }));

    setCart(restoredCart);
    setDiscountType(draft.discount_type);
    setDiscountValue(parseFloat(draft.discount_value));
    setNotes(draft.notes || '');
    if (draft.customer) {
      setSelectedCustomer({
        id: draft.customer_id,
        name: draft.customer.name,
        phone: draft.customer.phone
      });
    } else {
      setSelectedCustomer(null);
    }
    setActiveDraftId(draft.id);
    setIsDraftsOpen(false);
    triggerNotification('success', `Resumed draft invoice: ${draft.invoice_number}`);
  };

  // Final Checkout submission
  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    try {
      const activePaid = paymentMethod === 'split' 
        ? splitPayments.reduce((acc, p) => acc + p.amount, 0)
        : parseFloat(paidAmount || grandTotal.toString());

      const payload = {
        customer_id: selectedCustomer?.id || null,
        discount_type: discountType,
        discount_value: discountValue,
        payment_method: paymentMethod,
        status: 'completed' as const,
        notes,
        paid_amount: activePaid,
        items: cart.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity
        })),
        payments: paymentMethod === 'split' ? splitPayments : undefined
      };

      // 1. Submit completed checkout
      const response = await createSale(payload);
      
      // 2. If it was a resumed draft, void/discard the draft from system
      if (activeDraftId) {
        try {
          await voidSale(activeDraftId);
        } catch (err) {
          console.error("Failed to void draft: ", err);
        }
      }

      setCompletedSale(response.sale);
      setIsCheckoutOpen(false);
      setIsReceiptOpen(true);
      
      // Reset State
      setCart([]);
      setSelectedCustomer(null);
      setDiscountValue(0);
      setNotes('');
      setPaidAmount('');
      setActiveDraftId(null);
      fetchDrafts();
      triggerNotification('success', 'Checkout completed successfully!');
    } catch (e: any) {
      triggerNotification('error', e.response?.data?.message || 'Checkout failed.');
    }
  };

  const getCurrencySymbol = () => {
    return business?.currency === 'EUR' ? '€' : business?.currency === 'GBP' ? '£' : '$';
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans antialiased h-screen overflow-hidden">
      
      {/* 1. Header Navbar */}
      <header className="bg-zinc-900/60 border-b border-zinc-850 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-9 h-9 bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-bold text-white leading-tight">POS Register</h1>
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
              {business?.name || 'Store'} • {user?.branch?.name || 'Main Registry'}
            </p>
          </div>
        </div>

        {/* Barcode scanner label */}
        <div className="hidden md:flex items-center gap-2 bg-purple-950/20 border border-purple-900/40 px-3 py-1.5 rounded-xl text-purple-400">
          <Layers className="w-4 h-4 animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Barcode Scanner Active</span>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setIsDraftsOpen(true)}
            className="px-3.5 py-1.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 rounded-lg text-xs font-semibold text-zinc-300 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Clipboard className="w-4 h-4" />
            <span>Held Bills ({draftSales.length})</span>
          </button>
        </div>
      </header>

      {/* 2. Workspace Body */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Side: Product Grid */}
        <div className="flex-1 flex flex-col bg-zinc-950 p-6 overflow-hidden">
          
          {/* Notifications Alert */}
          {notification && (
            <div className={`p-3 border rounded-xl flex items-center gap-3 mb-4 shrink-0 transition-all ${
              notification.type === 'success' 
                ? 'bg-emerald-950/40 border-emerald-900/50 text-emerald-400' 
                : 'bg-red-950/40 border-red-900/50 text-red-400'
            }`}>
              {notification.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <span className="text-xs font-bold uppercase tracking-wider">{notification.text}</span>
            </div>
          )}

          {/* Filters/Search bar */}
          <div className="flex gap-3 mb-6 shrink-0">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Search products by SKU, name, or barcode..."
                className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Categories Horizontal Scroll */}
          <div className="flex gap-2 mb-6 overflow-x-auto pb-2 scrollbar-thin shrink-0">
            <button
              onClick={() => setActiveCategory('')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border shrink-0 transition-all cursor-pointer ${
                activeCategory === '' 
                  ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-500/10' 
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border shrink-0 transition-all cursor-pointer ${
                  activeCategory === cat.id 
                    ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-500/10' 
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Product Cards Container */}
          <div className="flex-1 overflow-y-auto pr-1">
            {isLoading ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-500">
                <RefreshCw className="w-8 h-8 animate-spin text-purple-500 mb-2" />
                <p className="text-xs font-bold uppercase tracking-wider">Loading items catalog...</p>
              </div>
            ) : products.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-500">
                <Package className="w-12 h-12 text-zinc-800 mb-2" />
                <p className="text-sm font-bold">No catalog matches found.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {products.map((prod) => {
                  const outOfStock = prod.track_stock && prod.stock_quantity < 1;
                  return (
                    <button
                      key={prod.id}
                      disabled={outOfStock}
                      onClick={() => addToCart(prod)}
                      className={`text-left bg-zinc-900/40 border rounded-2xl p-4 flex flex-col justify-between h-[140px] transition-all hover:bg-zinc-900 active:scale-[0.98] ${
                        outOfStock 
                          ? 'border-zinc-900/50 opacity-40 cursor-not-allowed' 
                          : 'border-zinc-850 hover:border-zinc-750 cursor-pointer'
                      }`}
                    >
                      <div>
                        <h4 className="font-bold text-white text-sm line-clamp-2 leading-snug">{prod.name}</h4>
                        <span className="text-[10px] text-zinc-500 font-semibold block mt-1 tracking-wider">SKU: {prod.sku}</span>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-purple-400 font-extrabold text-base">{getCurrencySymbol()}{prod.selling_price}</span>
                        {prod.track_stock && (
                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                            prod.stock_quantity <= 10 
                              ? 'bg-red-950/20 text-red-400' 
                              : 'bg-zinc-950 text-zinc-400'
                          }`}>
                            Qty: {prod.stock_quantity}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Checkout Sidebar */}
        <div className="w-[380px] bg-zinc-900 border-l border-zinc-850 flex flex-col justify-between overflow-hidden shrink-0">
          
          {/* Top: Customer Selection */}
          <div className="p-4 border-b border-zinc-850 bg-zinc-950/30">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                Customer (Loyalty Program)
              </label>
              {!selectedCustomer ? (
                <button
                  onClick={() => setIsAddCustOpen(true)}
                  className="text-xs text-purple-400 hover:text-purple-300 font-bold flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add New
                </button>
              ) : (
                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="text-xs text-red-400 hover:text-red-300 font-bold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            
            {!selectedCustomer ? (
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search customer by name/phone..."
                  className="w-full pl-3 pr-8 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs focus:outline-none focus:border-purple-500 text-white"
                  value={customerSearch}
                  onChange={(e) => handleCustomerSearch(e.target.value)}
                />
                {customerSearch && customers.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-zinc-900 border border-zinc-800 rounded-lg shadow-xl max-h-40 overflow-y-auto z-10">
                    {customers.map(c => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setSelectedCustomer(c);
                          setCustomerSearch('');
                        }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-zinc-800 text-zinc-200 border-b border-zinc-850 last:border-b-0 cursor-pointer"
                      >
                        <p className="font-semibold text-white">{c.name}</p>
                        {c.phone && <p className="text-[10px] text-zinc-500">{c.phone}</p>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-2.5 bg-purple-950/20 border border-purple-900/30 rounded-xl flex items-center justify-between">
                <div>
                  <h5 className="text-xs font-bold text-white">{selectedCustomer.name}</h5>
                  {selectedCustomer.phone && <p className="text-[10px] text-purple-400 font-semibold">{selectedCustomer.phone}</p>}
                </div>
                <Check className="w-4 h-4 text-purple-400" />
              </div>
            )}
          </div>

          {/* Middle: Cart Items */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-650 text-center">
                <ShoppingCart className="w-10 h-10 mb-2" />
                <p className="text-xs font-bold uppercase tracking-wider">Shopping Basket Empty</p>
                <p className="text-[10px] text-zinc-500 mt-1 max-w-[200px]">Scan a barcode or select cards to checkout.</p>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.product.id} className="bg-zinc-950/20 border border-zinc-850 rounded-xl p-3 flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h5 className="text-xs font-bold text-white truncate leading-snug">{item.product.name}</h5>
                    <p className="text-[10px] text-purple-400 font-extrabold mt-0.5">
                      {getCurrencySymbol()}{item.product.selling_price}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQuantity(item.product.id, -1)}
                      className="w-6 h-6 bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 rounded flex items-center justify-center text-zinc-400 hover:text-white font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="text-xs font-extrabold w-4 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product.id, 1)}
                      className="w-6 h-6 bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 rounded flex items-center justify-center text-zinc-400 hover:text-white font-bold cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      onClick={() => updateQuantity(item.product.id, -item.quantity)}
                      className="text-zinc-600 hover:text-red-400 ml-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Bottom: Cart Summary & Checkout triggers */}
          <div className="p-4 border-t border-zinc-850 bg-zinc-950/50 space-y-4">
            
            {/* Discounts form */}
            {cart.length > 0 && (
              <div className="flex gap-2 items-center">
                <div className="flex bg-zinc-900 border border-zinc-800 rounded-lg p-0.5 shrink-0">
                  <button
                    onClick={() => { setDiscountType('fixed'); setDiscountValue(0); }}
                    className={`px-2 py-1 text-[10px] font-bold uppercase rounded ${
                      discountType === 'fixed' ? 'bg-zinc-950 text-white' : 'text-zinc-500'
                    }`}
                  >
                    Val
                  </button>
                  <button
                    onClick={() => { setDiscountType('percentage'); setDiscountValue(0); }}
                    className={`px-2 py-1 text-[10px] font-bold uppercase rounded ${
                      discountType === 'percentage' ? 'bg-zinc-950 text-white' : 'text-zinc-500'
                    }`}
                  >
                    %
                  </button>
                </div>
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none text-[10px] text-zinc-500 font-bold uppercase">
                    Discount
                  </span>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    className="w-full pl-16 pr-2 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-bold text-white text-right focus:outline-none"
                    value={discountValue || ''}
                    onChange={(e) => setDiscountValue(Math.max(0, parseFloat(e.target.value) || 0))}
                  />
                </div>
              </div>
            )}

            {/* Calculations summaries */}
            <div className="space-y-1.5 text-xs text-zinc-400 font-semibold border-b border-zinc-850 pb-3">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-zinc-200">{getCurrencySymbol()}{subTotal.toFixed(2)}</span>
              </div>
              {taxTotal > 0 && (
                <div className="flex justify-between">
                  <span>VAT / Tax</span>
                  <span className="text-zinc-200">{getCurrencySymbol()}{taxTotal.toFixed(2)}</span>
                </div>
              )}
              {discountAmount > 0 && (
                <div className="flex justify-between text-red-400">
                  <span>Deduction</span>
                  <span>-{getCurrencySymbol()}{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-white pt-1.5">
                <span>Grand Total</span>
                <span className="text-purple-400">{getCurrencySymbol()}{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Action drawers */}
            <div className="flex gap-2">
              <button
                disabled={cart.length === 0}
                onClick={handleHoldSale}
                className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 disabled:opacity-40 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
              >
                Hold Order
              </button>
              <button
                disabled={cart.length === 0}
                onClick={() => {
                  setPaidAmount(grandTotal.toFixed(2));
                  setIsCheckoutOpen(true);
                }}
                className="flex-2 py-3 bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-40 text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-purple-500/10 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Pay Checkout</span>
              </button>
            </div>

          </div>

        </div>

      </div>

      {/* Modal: Held Drafts Drawer */}
      {isDraftsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scale">
            <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Recall Suspended Bills</h3>
              <button
                onClick={() => setIsDraftsOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 max-h-96 overflow-y-auto space-y-3">
              {draftSales.length === 0 ? (
                <p className="text-center text-zinc-500 text-xs py-8 font-semibold uppercase tracking-wider">No suspended drafts cataloged.</p>
              ) : (
                draftSales.map((draft) => (
                  <div key={draft.id} className="p-4 bg-zinc-950 border border-zinc-850 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="font-extrabold text-white text-xs">{draft.invoice_number}</p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{new Date(draft.created_at).toLocaleString()}</p>
                      <p className="text-xs text-purple-400 font-extrabold mt-1">
                        Total: {getCurrencySymbol()}{parseFloat(draft.grand_total).toFixed(2)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleResumeDraft(draft)}
                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-lg text-xs cursor-pointer"
                    >
                      Resume
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Customer Registration Quick form */}
      {isAddCustOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-scale">
            <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Register Loyalty Customer</h3>
              <button
                onClick={() => setIsAddCustOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAddCustomer} className="p-6 space-y-4">
              <div>
                <label className="block text-zinc-400 text-[10px] font-bold uppercase tracking-wider mb-2">Customer Name</label>
                <input
                  type="text" required
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-purple-500"
                  placeholder="Enter full name"
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-zinc-400 text-[10px] font-bold uppercase tracking-wider mb-2">Phone Identifier</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g. +1 555-0000"
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-lg text-xs cursor-pointer uppercase tracking-wider"
              >
                Save & Select Customer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Checkout Payment Options */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scale">
            <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-purple-400" />
                Checkout Checkout Payment
              </h3>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleCheckoutSubmit} className="p-6 space-y-6">
              
              {/* Grand total callout */}
              <div className="p-4 bg-zinc-950/80 border border-zinc-850 rounded-xl text-center">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Checkout Total Due</p>
                <h4 className="text-3xl font-extrabold text-purple-400 mt-1">{getCurrencySymbol()}{grandTotal.toFixed(2)}</h4>
              </div>

              {/* Payment selection modes */}
              <div>
                <label className="block text-zinc-400 text-[10px] font-bold uppercase tracking-wider mb-2.5">Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => { setPaymentMethod('cash'); }}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border text-center flex flex-col items-center gap-1 cursor-pointer ${
                      paymentMethod === 'cash' 
                        ? 'bg-purple-950/30 border-purple-500/50 text-purple-400' 
                        : 'bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <DollarSign className="w-4 h-4" />
                    <span>Cash</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPaymentMethod('card'); }}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border text-center flex flex-col items-center gap-1 cursor-pointer ${
                      paymentMethod === 'card' 
                        ? 'bg-purple-950/30 border-purple-500/50 text-purple-400' 
                        : 'bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('split');
                      // set split balances
                      setSplitPayments([
                        { payment_method: 'cash', amount: Math.round(grandTotal / 2 * 100) / 100 },
                        { payment_method: 'card', amount: Math.round((grandTotal - (grandTotal / 2)) * 100) / 100 },
                      ]);
                    }}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border text-center flex flex-col items-center gap-1 cursor-pointer ${
                      paymentMethod === 'split' 
                        ? 'bg-purple-950/30 border-purple-500/50 text-purple-400' 
                        : 'bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                    <span>Split Pay</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Payment field renders */}
              {paymentMethod !== 'split' ? (
                <div>
                  <label className="block text-zinc-400 text-[10px] font-bold uppercase tracking-wider mb-2">Amount Tendered</label>
                  <input
                    type="number"
                    step="0.01"
                    min={grandTotal}
                    required
                    className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-lg font-bold text-white text-right focus:outline-none focus:border-purple-500"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                  />
                  <div className="flex justify-between items-center mt-3 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                    <span>Change Due</span>
                    <span className="text-emerald-400 text-sm">
                      {getCurrencySymbol()}{Math.max(0, parseFloat(paidAmount || '0') - grandTotal).toFixed(2)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Split configuration</p>
                  {splitPayments.map((p, idx) => (
                    <div key={idx} className="flex gap-3 items-center">
                      <span className="text-xs font-bold text-zinc-400 w-16 capitalize">{p.payment_method}</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-bold text-white text-right focus:outline-none focus:border-purple-500"
                        value={p.amount}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setSplitPayments(splitPayments.map((itm, i) => i === idx ? { ...itm, amount: val } : itm));
                        }}
                      />
                    </div>
                  ))}
                  <div className="flex justify-between items-center text-xs font-bold text-zinc-500 uppercase tracking-wider">
                    <span>Split Sum / Total</span>
                    <span className={splitPayments.reduce((acc, p) => acc + p.amount, 0) >= grandTotal ? 'text-emerald-400' : 'text-red-400'}>
                      {getCurrencySymbol()}{splitPayments.reduce((acc, p) => acc + p.amount, 0).toFixed(2)} / {getCurrencySymbol()}{grandTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(false)}
                  className="px-4 py-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-400 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg"
                >
                  Submit Payment
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 3. Modal: Invoice Printable Receipt Preview */}
      {isReceiptOpen && completedSale && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-scale flex flex-col justify-between max-h-[85vh]">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between shrink-0">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Checkout Success</h3>
              <button
                onClick={() => setIsReceiptOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            {/* Scrollable Receipt Body */}
            <div className="p-6 overflow-y-auto bg-zinc-950 flex-1">
              
              {/* Thermal 80mm printable layout container */}
              <div id="thermal-receipt" className="text-zinc-900 bg-white p-4 font-mono text-[11px] rounded-lg border border-zinc-300 mx-auto w-[270px]">
                <div className="text-center pb-3 border-b border-dashed border-zinc-300">
                  <h3 className="text-sm font-extrabold uppercase text-black">{business?.name || 'MEGA POS'}</h3>
                  <p className="text-[10px] text-zinc-600 mt-1 leading-tight">{business?.address || 'Retail Outlets Street'}</p>
                  <p className="text-[10px] text-zinc-500 font-semibold">{business?.phone}</p>
                </div>

                <div className="py-2.5 space-y-1 text-zinc-600 border-b border-dashed border-zinc-300">
                  <div className="flex justify-between">
                    <span>Invoice:</span>
                    <span className="font-bold text-black">{completedSale.invoice_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Date:</span>
                    <span>{new Date(completedSale.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cashier:</span>
                    <span>{completedSale.cashier?.name}</span>
                  </div>
                  {completedSale.customer && (
                    <div className="flex justify-between">
                      <span>Customer:</span>
                      <span>{completedSale.customer.name}</span>
                    </div>
                  )}
                </div>

                {/* Items grid */}
                <div className="py-2.5 border-b border-dashed border-zinc-300 space-y-2">
                  <div className="flex justify-between font-bold text-black border-b border-dashed border-zinc-200 pb-1">
                    <span className="w-12 text-left">Qty</span>
                    <span className="flex-1 text-left">Item</span>
                    <span className="w-16 text-right">Price</span>
                  </div>
                  {completedSale.items?.map((item: any) => (
                    <div key={item.id} className="flex justify-between">
                      <span className="w-12 text-left">{item.quantity} x</span>
                      <span className="flex-1 text-left truncate pr-1">{item.product?.name}</span>
                      <span className="w-16 text-right">{getCurrencySymbol()}{parseFloat(item.sub_total).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                {/* Calculations summary */}
                <div className="py-2.5 border-b border-dashed border-zinc-300 space-y-1 text-zinc-700">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{getCurrencySymbol()}{parseFloat(completedSale.sub_total).toFixed(2)}</span>
                  </div>
                  {parseFloat(completedSale.tax_amount) > 0 && (
                    <div className="flex justify-between">
                      <span>Tax / VAT:</span>
                      <span>{getCurrencySymbol()}{parseFloat(completedSale.tax_amount).toFixed(2)}</span>
                    </div>
                  )}
                  {parseFloat(completedSale.discount_amount) > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Discount:</span>
                      <span>-{getCurrencySymbol()}{parseFloat(completedSale.discount_amount).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-extrabold text-black text-xs pt-1 border-t border-dashed border-zinc-200">
                    <span>Grand Total:</span>
                    <span>{getCurrencySymbol()}{parseFloat(completedSale.grand_total).toFixed(2)}</span>
                  </div>
                </div>

                {/* Payments */}
                <div className="py-2.5 text-center text-zinc-500">
                  <p className="text-[10px] font-bold uppercase text-zinc-650">Payment method: {completedSale.payment_method}</p>
                  <p className="text-[10px] mt-0.5">Tendered: {getCurrencySymbol()}{parseFloat(completedSale.paid_amount).toFixed(2)}</p>
                  <p className="text-[10px] mt-0.5">Change: {getCurrencySymbol()}{parseFloat(completedSale.change_amount).toFixed(2)}</p>
                </div>

                {/* Receipt footer disclaimer */}
                <div className="text-center pt-3 border-t border-dashed border-zinc-300 text-zinc-500 leading-normal">
                  <p className="font-semibold text-black uppercase">Thank you for your visit!</p>
                  <p className="text-[9px] mt-1">{business?.receipt_footer_text || 'Please come again.'}</p>
                </div>
              </div>

            </div>

            {/* Bottom buttons */}
            <div className="p-4 border-t border-zinc-800 flex gap-2 shrink-0">
              <button
                onClick={() => setIsReceiptOpen(false)}
                className="flex-1 py-2.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 text-xs font-bold uppercase rounded-xl cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const printContent = document.getElementById('thermal-receipt')?.innerHTML;
                  const printWindow = window.open('', '_blank');
                  if (printWindow) {
                    printWindow.document.write(`
                      <html>
                        <head>
                          <title>Invoice - ${completedSale.invoice_number}</title>
                          <style>
                            @media print {
                              body { margin: 0; padding: 0; width: 80mm; }
                              #receipt { font-family: monospace; font-size: 11px; padding: 10px; width: 75mm; }
                            }
                            #receipt { font-family: monospace; font-size: 12px; padding: 10px; width: 75mm; }
                          </style>
                        </head>
                        <body>
                          <div id="receipt">${printContent}</div>
                          <script>
                            window.onload = function() {
                              window.print();
                              setTimeout(() => window.close(), 500);
                            }
                          </script>
                        </body>
                      </html>
                    `);
                    printWindow.document.close();
                  }
                }}
                className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold uppercase rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Printer className="w-4 h-4" />
                <span>Print Receipt</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default POSRegister;
