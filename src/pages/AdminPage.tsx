import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Check,
  Edit3,
  ImagePlus,
  LayoutTemplate,
  Lock,
  MessageCircle,
  Package,
  Plus,
  Settings,
  ShieldAlert,
  Sparkles,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { SeoHead } from '../components/common/SeoHead';
import { formatINR, ORDER_STATUS_STEPS, type OrderStatusKey } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { DEFAULT_LANDING_CONFIG } from '../data/seedData';
import { subscribeRealtime } from '../lib/realtime';
import { isSupabaseConfigured } from '../lib/supabase';
import { api } from '../services/api';
import type {
  Category,
  ContactMessage,
  Coupon,
  CustomRequest,
  LandingPageConfig,
  Order,
  Product,
  Profile,
  StoreSettings,
} from '../types';

type AdminTab = 'overview' | 'orders' | 'products' | 'custom' | 'landing' | 'customers' | 'settings';

export const AdminPage: React.FC = () => {
  const { user, isAdmin, loading, signInAdminWithPassword, updateAdminPassword } = useAuth();
  const { refreshCatalog } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [landingDraft, setLandingDraft] = useState<LandingPageConfig>(DEFAULT_LANDING_CONFIG);
  const [landingSaved, setLandingSaved] = useState(false);
  const [busy, setBusy] = useState(true);

  // Direct Admin Password Gate state
  const [gateEmail, setGateEmail] = useState('resinartbytaman@gmail.com');
  const [gatePassword, setGatePassword] = useState('');
  const [gateErr, setGateErr] = useState('');
  const [gateBusy, setGateBusy] = useState(false);

  // Admin Password Change state
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  // Product Editor Modal
  const [editingProduct, setEditingProduct] = useState<Partial<Product> & { imageUrls: string[] } | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Category Quick Form
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Order Detail / Tracking Editor
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Custom Request Quote Editor
  const [selectedRequest, setSelectedRequest] = useState<CustomRequest | null>(null);
  const [quotePrice, setQuotePrice] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');

  // Coupon Form
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discount_type: 'percentage' as 'percentage' | 'flat',
    discount_value: '',
    min_order_inr: '',
  });

  const loadAll = async () => {
    setBusy(true);
    try {
      const [prods, cats, ords, reqs, msgs, custs, cpns, stg] = await Promise.all([
        api.getProducts(true),
        api.getCategories(true),
        api.getOrders(),
        api.getCustomRequests(),
        api.getContactMessages(),
        api.getCustomers(),
        api.getCoupons(),
        api.getStoreSettings(),
      ]);
      setProducts(prods);
      setCategories(cats);
      setOrders(ords);
      setCustomRequests(reqs);
      setContactMessages(msgs);
      setCustomers(custs);
      setCoupons(cpns);
      setSettings(stg);
      setLandingDraft({ ...DEFAULT_LANDING_CONFIG, ...(stg.landing_config || {}) });
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    loadAll();
    return subscribeRealtime(
      ['catalog', 'orders', 'custom_requests', 'customers', 'settings', 'coupons', 'contact_messages'],
      () => {
        loadAll();
      }
    );
  }, [isAdmin]);

  // Analytics calculations
  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.order_status !== 'cancelled');
    const totalSales = validOrders.reduce((s, o) => s + o.total_inr, 0);
    const pendingOrders = orders.filter(
      (o) => !['delivered', 'cancelled'].includes(o.order_status)
    ).length;
    const completedOrders = orders.filter((o) => o.order_status === 'delivered').length;
    const bestsellers = products.filter((p) => p.is_bestseller);

    // Weekly order breakdown (Mon–Sun)
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const weekly = days.map((d, idx) => ({
      label: d,
      count: orders.filter((o) => (new Date(o.created_at).getDay() + 6) % 7 === idx).length || 0,
    }));

    // Monthly revenue (dynamic last 6 calendar months)
    const now = new Date();
    const monthly = Array.from({ length: 6 }).map((_, offset) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - offset), 1);
      const rev = validOrders
        .filter((o) => {
          const od = new Date(o.created_at);
          return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear();
        })
        .reduce((s, o) => s + o.total_inr, 0);
      return {
        label: d.toLocaleDateString('en-IN', { month: 'short' }),
        revenue: rev,
      };
    });

    return { totalSales, pendingOrders, completedOrders, bestsellers, weekly, monthly };
  }, [orders, products]);

  if (loading) {
    return <div className="pt-36 text-center text-sm text-[#887D73]">Verifying studio credentials...</div>;
  }

  if (!user || !isAdmin) {
    return (
      <div className="pt-36 pb-24 bg-[#FAF7F2] min-h-screen px-4">
        <SeoHead title="Admin Studio — Password Required" />
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 border border-[#D9C4A5]/60 space-y-5 shadow-md">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-[#30251F] text-[#D9C4A5] flex items-center justify-center mx-auto">
              {user && !isAdmin ? <ShieldAlert className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
            </div>
            <h1 className="font-serif text-3xl text-[#30251F]">Admin Studio Access</h1>
            <p className="text-xs text-[#887D73]">
              Enter your administrator password to manage orders, products, custom enquiries, and landing page
              customisation.
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setGateErr('');
              setGateBusy(true);
              try {
                await signInAdminWithPassword(gatePassword, gateEmail);
                setGatePassword('');
              } catch (err) {
                setGateErr((err as Error).message);
              } finally {
                setGateBusy(false);
              }
            }}
            className="space-y-3"
          >
            {isSupabaseConfigured && (
              <input
                type="email"
                required
                value={gateEmail}
                onChange={(e) => setGateEmail(e.target.value)}
                placeholder="Admin Email"
                className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm"
              />
            )}
            <input
              type="password"
              required
              value={gatePassword}
              onChange={(e) => setGatePassword(e.target.value)}
              placeholder="Admin Password"
              className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm"
            />
            {gateErr && <p className="text-xs text-rose-700 font-medium">{gateErr}</p>}
            <button
              type="submit"
              disabled={gateBusy}
              className="w-full py-3.5 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold transition-colors"
            >
              {gateBusy ? 'Verifying...' : 'Unlock Studio Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const openNewProduct = () => {
    setEditingProduct({
      name: '',
      slug: '',
      category_id: categories[0]?.id ?? null,
      short_description: '',
      description: '',
      price_inr: 499,
      original_price_inr: 699,
      sku: `TAM-${Math.floor(100 + Math.random() * 900)}`,
      stock_quantity: 15,
      is_bestseller: false,
      is_featured: true,
      is_new_arrival: true,
      is_customizable: true,
      allow_reference_upload: false,
      available_colors: ['Ivory Pearl & Gold', 'Blush Rose'],
      available_sizes: ['Standard'],
      materials: 'UV-stabilised crystal clear epoxy resin, real dried botanicals, 24k imitation gold foil',
      care_instructions: 'Wipe gently with a soft dry or slightly damp microfibre cloth.',
      specifications: { Finish: 'High-gloss mirror polish' },
      delivery_days_min: 5,
      delivery_days_max: 8,
      is_active: true,
      imageUrls: ['/images/cat-gifts.jpg'],
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name) return;
    await api.saveProduct({
      id: editingProduct.id,
      category_id: editingProduct.category_id ?? null,
      name: editingProduct.name,
      slug: editingProduct.slug || '',
      short_description: editingProduct.short_description || '',
      description: editingProduct.description || '',
      price_inr: Number(editingProduct.price_inr) || 0,
      original_price_inr: editingProduct.original_price_inr ? Number(editingProduct.original_price_inr) : null,
      sku: editingProduct.sku,
      stock_quantity: Number(editingProduct.stock_quantity) || 0,
      is_bestseller: Boolean(editingProduct.is_bestseller),
      is_featured: Boolean(editingProduct.is_featured),
      is_new_arrival: Boolean(editingProduct.is_new_arrival),
      is_customizable: Boolean(editingProduct.is_customizable),
      allow_reference_upload: Boolean(editingProduct.allow_reference_upload),
      available_colors: editingProduct.available_colors || [],
      available_sizes: editingProduct.available_sizes || [],
      materials: editingProduct.materials || '',
      care_instructions: editingProduct.care_instructions || '',
      specifications: editingProduct.specifications || {},
      delivery_days_min: Number(editingProduct.delivery_days_min) || 5,
      delivery_days_max: Number(editingProduct.delivery_days_max) || 8,
      is_active: editingProduct.is_active ?? true,
      imageUrls: editingProduct.imageUrls,
    });
    setEditingProduct(null);
    await loadAll();
    await refreshCatalog();
  };

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length || !editingProduct) return;
    setUploadingImg(true);
    try {
      const urls = await Promise.all(files.map((f) => api.uploadImage(f, 'product-images', 'products')));
      setEditingProduct({
        ...editingProduct,
        imageUrls: [...editingProduct.imageUrls, ...urls],
      });
    } finally {
      setUploadingImg(false);
    }
  };

  const maxWeekly = Math.max(1, ...stats.weekly.map((w) => w.count));
  const maxMonthlyRev = Math.max(1, ...stats.monthly.map((m) => m.revenue));

  return (
    <div className="pt-28 pb-24 bg-[#FAF7F2] min-h-screen">
      <SeoHead title="Admin Studio Dashboard" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-xs uppercase tracking-[0.2em] text-[#B89B72] font-semibold">
                Protected Studio Control
              </p>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700 uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {isSupabaseConfigured ? 'Supabase Realtime Live' : 'Realtime Studio Sync'}
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#30251F] mt-1">
              Resin Art By TAMAN — Admin Dashboard
            </h1>
          </div>
          <button
            type="button"
            onClick={openNewProduct}
            className="px-6 py-3 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Creation
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 border-b border-[#D9C4A5]/45 pb-4">
          {(
            [
              ['overview', 'Overview & Analytics', BarChart3],
              ['orders', `Orders (${orders.length})`, Package],
              ['products', `Products (${products.length})`, Sparkles],
              ['custom', `Custom & Inbox (${customRequests.length + contactMessages.length})`, MessageCircle],
              ['landing', 'Custom Landing Page', LayoutTemplate],
              ['customers', `Customers (${customers.length})`, Users],
              ['settings', 'Settings & Coupons', Settings],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2.5 rounded-full text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 transition-colors ${
                tab === key
                  ? 'bg-[#30251F] text-[#FAF7F2]'
                  : 'bg-white border border-[#D9C4A5]/60 text-[#30251F] hover:border-[#B89B72]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {busy ? (
          <div className="py-16 text-center text-sm text-[#887D73]">Loading studio data...</div>
        ) : (
          <>
            {/* OVERVIEW & ANALYTICS */}
            {tab === 'overview' && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  {[
                    { label: 'Total Sales', value: formatINR(stats.totalSales) },
                    { label: 'Total Orders', value: orders.length },
                    { label: 'Pending Orders', value: stats.pendingOrders },
                    { label: 'Completed Orders', value: stats.completedOrders },
                    { label: 'Registered Customers', value: customers.length },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="bg-white rounded-2xl p-5 border border-[#D9C4A5]/45 shadow-sm"
                    >
                      <p className="text-[11px] uppercase tracking-wider text-[#887D73]">{kpi.label}</p>
                      <p className="font-serif text-3xl text-[#30251F] font-semibold mt-1">{kpi.value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Monthly Revenue Chart */}
                  <div className="bg-white rounded-3xl p-6 border border-[#D9C4A5]/45">
                    <h2 className="font-serif text-2xl text-[#30251F] mb-6">Monthly Revenue (INR)</h2>
                    <div className="flex items-end gap-4 h-48 pt-4">
                      {stats.monthly.map((m) => (
                        <div key={m.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                          <span className="text-[10px] text-[#887D73]">
                            {m.revenue > 0 ? formatINR(m.revenue) : '₹0'}
                          </span>
                          <div
                            className="w-full max-w-[44px] rounded-t-xl bg-[#B89B72] transition-all"
                            style={{ height: `${Math.max(8, (m.revenue / maxMonthlyRev) * 120)}px` }}
                          />
                          <span className="text-xs font-medium text-[#30251F]">{m.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Weekly Orders Chart */}
                  <div className="bg-white rounded-3xl p-6 border border-[#D9C4A5]/45">
                    <h2 className="font-serif text-2xl text-[#30251F] mb-6">Weekly Orders Activity</h2>
                    <div className="flex items-end gap-3 h-48 pt-4">
                      {stats.weekly.map((w) => (
                        <div key={w.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                          <span className="text-[11px] font-semibold text-[#30251F]">{w.count}</span>
                          <div
                            className="w-full max-w-[38px] rounded-t-xl bg-[#30251F] transition-all"
                            style={{ height: `${Math.max(8, (w.count / maxWeekly) * 120)}px` }}
                          />
                          <span className="text-xs text-[#887D73]">{w.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bestselling Products Performance */}
                <div className="bg-white rounded-3xl p-6 border border-[#D9C4A5]/45">
                  <h2 className="font-serif text-2xl text-[#30251F] mb-4">Bestselling Products</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {stats.bestsellers.map((p) => (
                      <div key={p.id} className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF7F2]">
                        <img
                          src={p.images[0]?.image_url || '/images/cat-gifts.jpg'}
                          alt={p.name}
                          className="w-12 h-12 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-serif text-lg text-[#30251F] truncate">{p.name}</p>
                          <p className="text-xs text-[#887D73]">
                            {formatINR(p.price_inr)} • Stock: {p.stock_quantity}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PRODUCTS & CATEGORIES */}
            {tab === 'products' && (
              <div className="space-y-8">
                <div className="bg-white rounded-3xl border border-[#D9C4A5]/50 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#F3EDE2] text-xs uppercase tracking-wider text-[#30251F]">
                        <tr>
                          <th className="py-3.5 px-5">Creation</th>
                          <th className="py-3.5 px-4">Category</th>
                          <th className="py-3.5 px-4">Price</th>
                          <th className="py-3.5 px-4">Inventory</th>
                          <th className="py-3.5 px-4">Flags</th>
                          <th className="py-3.5 px-5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D9C4A5]/30">
                        {products.map((p) => (
                          <tr key={p.id} className="hover:bg-[#FAF7F2]/60">
                            <td className="py-3.5 px-5">
                              <div className="flex items-center gap-3">
                                <img
                                  src={p.images[0]?.image_url || '/images/cat-gifts.jpg'}
                                  alt={p.name}
                                  className="w-11 h-11 rounded-lg object-cover"
                                />
                                <div>
                                  <p className="font-medium text-[#30251F]">{p.name}</p>
                                  <p className="text-xs text-[#887D73]">{p.sku}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#887D73]">{p.category_name}</td>
                            <td className="py-3.5 px-4 font-semibold">{formatINR(p.price_inr)}</td>
                            <td className="py-3.5 px-4 text-xs">{p.stock_quantity} units</td>
                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap gap-1">
                                {p.is_bestseller && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#30251F] text-[#FAF7F2] text-[10px]">
                                    Bestseller
                                  </span>
                                )}
                                {p.is_featured && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#B89B72]/25 text-[#30251F] text-[10px]">
                                    Featured
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <div className="inline-flex gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingProduct({
                                      ...p,
                                      imageUrls: p.images.map((i) => i.image_url),
                                    })
                                  }
                                  className="p-2 rounded-lg border border-[#D9C4A5] hover:bg-[#FAF7F2]"
                                  aria-label={`Edit ${p.name}`}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await api.deleteProduct(p.id);
                                    await loadAll();
                                    await refreshCatalog();
                                  }}
                                  className="p-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50"
                                  aria-label={`Delete ${p.name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Category Management */}
                <div className="bg-white rounded-3xl p-6 border border-[#D9C4A5]/50 space-y-4">
                  <h2 className="font-serif text-2xl text-[#30251F]">Manage Categories</h2>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((c) => (
                      <span
                        key={c.id}
                        className="px-4 py-1.5 rounded-full bg-[#FAF7F2] border border-[#D9C4A5] text-xs font-medium"
                      >
                        {c.name}
                      </span>
                    ))}
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newCatName.trim()) return;
                      await api.saveCategory({ name: newCatName.trim(), description: newCatDesc.trim() });
                      setNewCatName('');
                      setNewCatDesc('');
                      await loadAll();
                      await refreshCatalog();
                    }}
                    className="flex flex-wrap gap-3 pt-2"
                  >
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="New category name"
                      className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={newCatDesc}
                      onChange={(e) => setNewCatDesc(e.target.value)}
                      placeholder="Short editorial description"
                      className="flex-1 min-w-[220px] bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold"
                    >
                      Add Category
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* ORDERS */}
            {tab === 'orders' && (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="bg-white rounded-3xl p-10 text-center border border-[#D9C4A5]/50">
                    <Package className="w-8 h-8 text-[#B89B72] mx-auto mb-2" />
                    <p className="font-serif text-2xl text-[#30251F]">No Orders Yet</p>
                    <p className="text-xs text-[#887D73] mt-1">
                      Live customer orders will appear here automatically in real time as soon as checkout completes.
                    </p>
                  </div>
                ) : (
                  orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-white rounded-2xl p-5 border border-[#D9C4A5]/50 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-sm text-[#30251F]">{ord.order_number}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE2] text-[11px] capitalize font-medium">
                          {ord.order_status.replace(/_/g, ' ')}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] capitalize font-medium ${
                            ord.payment_status === 'paid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : ord.payment_status === 'refunded'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          {ord.upi_app ? `${ord.upi_app} (UPI)` : ord.payment_method.toUpperCase()} • {ord.payment_status}
                        </span>
                        {ord.upi_utr_number && (
                          <span className="text-[11px] text-[#B89B72] font-medium">
                            UTR: {ord.upi_utr_number}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#887D73]">
                        {ord.customer_name} ({ord.customer_email}, {ord.customer_phone}) —{' '}
                        {ord.shipping_address.city}, {ord.shipping_address.pin_code}
                      </p>
                      <p className="text-xs text-[#30251F]">
                        {ord.items.map((i) => `${i.product_name} ×${i.quantity}`).join(', ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-base text-[#30251F]">
                        {formatINR(ord.total_inr)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        className="px-4 py-2 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold"
                      >
                        Manage Order
                      </button>
                    </div>
                  </div>
                  ))
                )}
              </div>
            )}

            {/* CUSTOM ENQUIRIES & CONTACT INBOX */}
            {tab === 'custom' && (
              <div className="space-y-8">
                <div className="space-y-4">
                  {customRequests.length === 0 ? (
                    <div className="bg-white rounded-3xl p-10 text-center border border-[#D9C4A5]/50">
                      <MessageCircle className="w-8 h-8 text-[#B89B72] mx-auto mb-2" />
                      <p className="font-serif text-2xl text-[#30251F]">No Custom Enquiries Yet</p>
                      <p className="text-xs text-[#887D73] mt-1">
                        Enquiries submitted in the Custom Order Studio will appear here live in real time.
                      </p>
                    </div>
                  ) : (
                    customRequests.map((req) => (
                    <div
                      key={req.id}
                      className="bg-white rounded-2xl p-6 border border-[#D9C4A5]/50 flex flex-col lg:flex-row justify-between gap-6"
                    >
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#B89B72] uppercase tracking-wider">
                            {req.request_code}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F3EDE2] text-xs capitalize font-medium">
                            {req.status.replace(/_/g, ' ')}
                          </span>
                          <span className="text-xs text-[#887D73]">• {req.category_name}</span>
                        </div>
                        <p className="font-serif text-xl text-[#30251F]">
                          {req.customer_name} — {req.whatsapp_number} ({req.email})
                        </p>
                        <p className="text-sm text-[#30251F]">{req.personalization_details}</p>
                        <p className="text-xs text-[#887D73]">
                          Dimensions: {req.desired_dimensions || 'TBD'} • Colour: {req.preferred_color || 'TBD'} •
                          Budget: {req.budget_range || 'Open'}
                        </p>
                        {req.reference_images?.length > 0 && (
                          <div className="flex gap-2 pt-2">
                            {req.reference_images.map((url, idx) => (
                              <img
                                key={idx}
                                src={url}
                                alt="Customer reference"
                                className="w-16 h-16 rounded-xl object-cover border border-[#D9C4A5]"
                              />
                            ))}
                          </div>
                        )}
                        {req.quoted_price_inr && (
                          <p className="text-xs font-semibold text-emerald-700 pt-1">
                            Quoted: {formatINR(req.quoted_price_inr)} {req.admin_notes ? `(${req.admin_notes})` : ''}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap lg:flex-col gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRequest(req);
                            setQuotePrice(req.quoted_price_inr ? String(req.quoted_price_inr) : '');
                            setQuoteNotes(req.admin_notes || '');
                          }}
                          className="px-5 py-2.5 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold"
                        >
                          Quote & Status
                        </button>
                        <a
                          href={`https://wa.me/${req.whatsapp_number.replace(/\D/g, '')}?text=${encodeURIComponent(
                            `Hello ${req.customer_name}! Regarding your custom resin art request ${req.request_code} at Resin Art By TAMAN...`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-5 py-2.5 rounded-full border border-[#D9C4A5] text-xs uppercase tracking-wider font-semibold text-center hover:bg-[#FAF7F2]"
                        >
                          WhatsApp Customer
                        </a>
                      </div>
                    </div>
                    ))
                  )}
                </div>

                {/* Contact Messages Inbox */}
                <div className="bg-white rounded-3xl p-6 border border-[#D9C4A5]/50 space-y-4">
                  <h2 className="font-serif text-2xl text-[#30251F]">Contact Form Messages</h2>
                  {contactMessages.length === 0 ? (
                    <p className="text-xs text-[#887D73]">No contact form enquiries received yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {contactMessages.map((msg) => (
                        <div key={msg.id} className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#D9C4A5]/45 flex flex-wrap justify-between gap-4 text-xs">
                          <div className="space-y-1">
                            <p className="font-semibold text-[#30251F]">
                              {msg.subject} — {msg.name} ({msg.email})
                            </p>
                            <p className="text-[#887D73]">{msg.message}</p>
                          </div>
                          <select
                            value={msg.status}
                            onChange={async (e) => {
                              await api.updateContactMessageStatus(msg.id, e.target.value as ContactMessage['status']);
                              await loadAll();
                            }}
                            className="bg-white border border-[#D9C4A5] rounded-lg px-2.5 py-1 text-xs self-start"
                          >
                            <option value="unread">Unread</option>
                            <option value="replied">Replied</option>
                            <option value="archived">Archived</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* CUSTOM LANDING PAGE EDITOR */}
            {tab === 'landing' && settings && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const updated = await api.updateStoreSettings({
                    ...settings,
                    landing_config: landingDraft,
                  });
                  setSettings(updated);
                  await refreshCatalog();
                  setLandingSaved(true);
                  setTimeout(() => setLandingSaved(false), 3000);
                }}
                className="space-y-8"
              >
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D9C4A5]/50 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D9C4A5]/35 pb-4">
                    <div>
                      <h2 className="font-serif text-2xl text-[#30251F]">Custom Landing Page Studio</h2>
                      <p className="text-xs text-[#887D73]">
                        Customise your homepage hero copy, imagery, announcement banner, and visible sections live.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setLandingDraft(DEFAULT_LANDING_CONFIG)}
                        className="px-4 py-2 rounded-full border border-[#D9C4A5] text-xs uppercase tracking-wider font-medium"
                      >
                        Reset Defaults
                      </button>
                      <Link
                        to="/"
                        className="px-4 py-2 rounded-full border border-[#30251F] text-xs uppercase tracking-wider font-semibold"
                      >
                        Preview Home ↗
                      </Link>
                    </div>
                  </div>

                  {/* Announcement Bar */}
                  <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#D9C4A5]/45 space-y-3">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-sm font-semibold text-[#30251F]">Top Studio Announcement Banner</span>
                      <input
                        type="checkbox"
                        checked={landingDraft.announcement_enabled}
                        onChange={(e) =>
                          setLandingDraft({ ...landingDraft, announcement_enabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#30251F]"
                      />
                    </label>
                    <input
                      type="text"
                      value={landingDraft.announcement_text}
                      onChange={(e) => setLandingDraft({ ...landingDraft, announcement_text: e.target.value })}
                      placeholder="Banner message (e.g. Festive Custom Orders Now Open!)"
                      className="w-full bg-white border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>

                  {/* Hero Section Controls */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-1">
                        Hero Heading Line 1
                      </label>
                      <input
                        type="text"
                        value={landingDraft.hero_title_line1}
                        onChange={(e) => setLandingDraft({ ...landingDraft, hero_title_line1: e.target.value })}
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-1">
                        Hero Heading Line 2 (Italic Champagne)
                      </label>
                      <input
                        type="text"
                        value={landingDraft.hero_title_line2}
                        onChange={(e) => setLandingDraft({ ...landingDraft, hero_title_line2: e.target.value })}
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-1">
                        Hero Supporting Text
                      </label>
                      <textarea
                        rows={2}
                        value={landingDraft.hero_subtext}
                        onChange={(e) => setLandingDraft({ ...landingDraft, hero_subtext: e.target.value })}
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-1">
                        Primary CTA Label
                      </label>
                      <input
                        type="text"
                        value={landingDraft.hero_primary_cta}
                        onChange={(e) => setLandingDraft({ ...landingDraft, hero_primary_cta: e.target.value })}
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-1">
                        Secondary CTA Label
                      </label>
                      <input
                        type="text"
                        value={landingDraft.hero_secondary_cta}
                        onChange={(e) => setLandingDraft({ ...landingDraft, hero_secondary_cta: e.target.value })}
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-1">
                        Hero Background Image (URL or Upload)
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          type="text"
                          value={landingDraft.hero_image_url}
                          onChange={(e) => setLandingDraft({ ...landingDraft, hero_image_url: e.target.value })}
                          className="flex-1 min-w-[220px] bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                        />
                        <label className="cursor-pointer px-4 py-2.5 rounded-xl border border-dashed border-[#B89B72] bg-[#FAF7F2] text-xs font-medium inline-flex items-center gap-1.5">
                          <ImagePlus className="w-4 h-4 text-[#B89B72]" />
                          <span>Upload New Hero Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await api.uploadImage(f, 'product-images', 'landing');
                              setLandingDraft({ ...landingDraft, hero_image_url: url });
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Story & Custom Studio Headings */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#D9C4A5]/35">
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-1">
                        Brand Story Quote
                      </label>
                      <input
                        type="text"
                        value={landingDraft.story_quote}
                        onChange={(e) => setLandingDraft({ ...landingDraft, story_quote: e.target.value })}
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-1">
                        Custom Studio Heading
                      </label>
                      <input
                        type="text"
                        value={landingDraft.custom_studio_heading_line1}
                        onChange={(e) =>
                          setLandingDraft({ ...landingDraft, custom_studio_heading_line1: e.target.value })
                        }
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  {/* Section Visibility Toggles */}
                  <div className="pt-3 border-t border-[#D9C4A5]/35">
                    <p className="text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-3">
                      Homepage Sections Visibility
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      {(
                        [
                          ['show_categories', 'Shop by Category'],
                          ['show_bestsellers', 'Bestsellers'],
                          ['show_story', 'Brand Story'],
                          ['show_process', '4-Step Process'],
                          ['show_custom_studio', 'Custom Order Studio'],
                          ['show_reviews', 'Customer Reviews'],
                          ['show_instagram', 'Instagram Gallery'],
                        ] as const
                      ).map(([field, label]) => (
                        <label
                          key={field}
                          className="flex items-center gap-2 p-3 rounded-xl bg-[#FAF7F2] border border-[#D9C4A5]/45 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={landingDraft[field]}
                            onChange={(e) =>
                              setLandingDraft({ ...landingDraft, [field]: e.target.checked })
                            }
                            className="accent-[#30251F]"
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 pt-2">
                    <button
                      type="submit"
                      className="px-7 py-3 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-[0.16em] font-semibold transition-colors"
                    >
                      Save Landing Page Changes
                    </button>
                    {landingSaved && (
                      <span className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1">
                        <Check className="w-4 h-4" /> Landing page updated live!
                      </span>
                    )}
                  </div>
                </div>
              </form>
            )}

            {/* CUSTOMERS */}
            {tab === 'customers' && (
              <div className="bg-white rounded-3xl border border-[#D9C4A5]/50 overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F3EDE2] text-xs uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-5">Customer</th>
                      <th className="py-3.5 px-4">Email</th>
                      <th className="py-3.5 px-4">Phone</th>
                      <th className="py-3.5 px-4">Orders</th>
                      <th className="py-3.5 px-5">Total Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9C4A5]/30">
                    {customers.map((c) => {
                      const cOrders = orders.filter(
                        (o) => o.user_id === c.id || o.customer_email.toLowerCase() === c.email.toLowerCase()
                      );
                      const spend = cOrders.reduce((s, o) => s + o.total_inr, 0);
                      return (
                        <tr key={c.id}>
                          <td className="py-3.5 px-5 font-medium text-[#30251F]">
                            {c.full_name} {c.role === 'admin' && <span className="text-[10px] text-[#B89B72]">(Admin)</span>}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#887D73]">{c.email}</td>
                          <td className="py-3.5 px-4 text-xs text-[#887D73]">{c.phone || '—'}</td>
                          <td className="py-3.5 px-4 text-xs">{cOrders.length}</td>
                          <td className="py-3.5 px-5 font-semibold">{formatINR(spend)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* SETTINGS & COUPONS */}
            {tab === 'settings' && settings && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await api.updateStoreSettings(settings);
                    await refreshCatalog();
                    alert('Store settings saved!');
                  }}
                  className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D9C4A5]/50 space-y-4"
                >
                  <h2 className="font-serif text-2xl text-[#30251F]">Delivery & Store Settings</h2>
                  <label className="flex items-center justify-between p-4 rounded-2xl bg-[#FAF7F2] border border-[#D9C4A5]/45 cursor-pointer">
                    <div>
                      <p className="text-sm font-semibold text-[#30251F]">Enable Cash on Delivery (COD)</p>
                      <p className="text-xs text-[#887D73]">Allow customers to select COD at checkout</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.cod_enabled}
                      onChange={(e) => setSettings({ ...settings, cod_enabled: e.target.checked })}
                      className="w-5 h-5 accent-[#30251F]"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-[#887D73] mb-1">Shipping Fee (INR)</label>
                      <input
                        type="number"
                        value={settings.shipping_charge_inr}
                        onChange={(e) =>
                          setSettings({ ...settings, shipping_charge_inr: Number(e.target.value) })
                        }
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#887D73] mb-1">Free Shipping Above (INR)</label>
                      <input
                        type="number"
                        value={settings.free_shipping_threshold_inr}
                        onChange={(e) =>
                          setSettings({ ...settings, free_shipping_threshold_inr: Number(e.target.value) })
                        }
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#887D73] mb-1">Studio Address</label>
                    <input
                      type="text"
                      value={settings.studio_address}
                      onChange={(e) => setSettings({ ...settings, studio_address: e.target.value })}
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-[#887D73] mb-1">Support Email</label>
                      <input
                        type="email"
                        value={settings.support_email}
                        onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#887D73] mb-1">WhatsApp Contact</label>
                      <input
                        type="text"
                        value={settings.whatsapp_number}
                        onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#887D73] mb-1">Instagram Profile URL</label>
                    <input
                      type="url"
                      value={settings.instagram_url}
                      onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="pt-4 border-t border-[#D9C4A5]/40 space-y-3">
                    <p className="text-xs uppercase tracking-wider font-semibold text-[#30251F]">
                      PhonePe / UPI Payment Configuration
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#887D73] mb-1">UPI Payee Name</label>
                        <input
                          type="text"
                          value={settings.upi_payee_name || ''}
                          onChange={(e) => setSettings({ ...settings, upi_payee_name: e.target.value })}
                          placeholder="e.g. SHILA DEVI"
                          className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#887D73] mb-1">UPI ID (Optional for 1-Tap App Links)</label>
                        <input
                          type="text"
                          value={settings.upi_id || ''}
                          onChange={(e) => setSettings({ ...settings, upi_id: e.target.value })}
                          placeholder="e.g. yournumber@ybl"
                          className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <img
                        src={settings.upi_qr_url || '/images/phonepe-qr.png'}
                        alt="UPI QR"
                        className="w-14 h-14 rounded-xl object-cover border border-[#D9C4A5]"
                      />
                      <label className="cursor-pointer px-4 py-2 rounded-xl border border-dashed border-[#B89B72] bg-[#FAF7F2] text-xs font-medium inline-flex items-center gap-1.5">
                        <ImagePlus className="w-4 h-4 text-[#B89B72]" />
                        <span>Replace QR Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await api.uploadImage(f, 'product-images', 'upi-qr');
                            setSettings({ ...settings, upi_qr_url: url });
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold"
                  >
                    Save Settings
                  </button>

                  <div className="pt-5 border-t border-[#D9C4A5]/40 space-y-3">
                    <p className="text-xs uppercase tracking-wider font-semibold text-[#30251F]">
                      Update Admin Password
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        value={newAdminPassword}
                        onChange={(e) => setNewAdminPassword(e.target.value)}
                        placeholder="New admin password (min 6 chars)"
                        className="flex-1 bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateAdminPassword(newAdminPassword);
                            setNewAdminPassword('');
                            setPwMsg('Admin password updated!');
                            setTimeout(() => setPwMsg(''), 3000);
                          } catch (err) {
                            setPwMsg((err as Error).message);
                          }
                        }}
                        className="px-4 py-2 rounded-xl border border-[#30251F] text-xs font-semibold hover:bg-[#30251F] hover:text-[#FAF7F2]"
                      >
                        Update
                      </button>
                    </div>
                    {pwMsg && <p className="text-xs text-[#B89B72] font-medium">{pwMsg}</p>}
                  </div>
                </form>

                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D9C4A5]/50 space-y-5">
                  <h2 className="font-serif text-2xl text-[#30251F]">Discount Coupons</h2>
                  <div className="space-y-2.5">
                    {coupons.length === 0 ? (
                      <p className="text-xs text-[#887D73]">No discount coupons created yet.</p>
                    ) : (
                      coupons.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#D9C4A5]/45 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#30251F] inline-flex items-center gap-1.5">
                              <Tag className="w-3.5 h-3.5 text-[#B89B72]" />
                              {c.code}
                            </p>
                            <p className="text-[#887D73] mt-0.5">{c.description}</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.saveCoupon({ ...c, is_active: !c.is_active });
                              await loadAll();
                            }}
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                              c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'
                            }`}
                          >
                            {c.is_active ? 'Active' : 'Paused'}
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const val = Number(newCoupon.discount_value);
                      if (!newCoupon.code.trim() || !val || val <= 0) return;
                      await api.saveCoupon({
                        code: newCoupon.code.trim().toUpperCase(),
                        description: newCoupon.description.trim(),
                        discount_type: newCoupon.discount_type,
                        discount_value: val,
                        min_order_inr: Number(newCoupon.min_order_inr) || 0,
                        is_active: true,
                      });
                      setNewCoupon({
                        code: '',
                        description: '',
                        discount_type: 'percentage',
                        discount_value: '',
                        min_order_inr: '',
                      });
                      await loadAll();
                    }}
                    className="space-y-3.5 pt-3 border-t border-[#D9C4A5]/40"
                  >
                    <p className="text-xs uppercase tracking-wider font-semibold text-[#30251F]">
                      Create New Coupon
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#887D73] mb-1">Coupon Code *</label>
                        <input
                          type="text"
                          required
                          value={newCoupon.code}
                          onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                          placeholder="e.g. FESTIVE15"
                          className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#B89B72]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#887D73] mb-1">Discount Type</label>
                        <select
                          value={newCoupon.discount_type}
                          onChange={(e) =>
                            setNewCoupon({
                              ...newCoupon,
                              discount_type: e.target.value as 'percentage' | 'flat',
                            })
                          }
                          className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#B89B72]"
                        >
                          <option value="percentage">Percentage (%)</option>
                          <option value="flat">Flat Amount (₹)</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#887D73] mb-1">
                          {newCoupon.discount_type === 'percentage' ? 'Discount (%)' : 'Discount Amount (INR)'} *
                        </label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={newCoupon.discount_value}
                          onChange={(e) => setNewCoupon({ ...newCoupon, discount_value: e.target.value })}
                          placeholder={newCoupon.discount_type === 'percentage' ? 'e.g. 15 (%)' : 'e.g. 200 (₹)'}
                          className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#B89B72]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#887D73] mb-1">Min Order Amount (INR)</label>
                        <input
                          type="number"
                          min={0}
                          value={newCoupon.min_order_inr}
                          onChange={(e) => setNewCoupon({ ...newCoupon, min_order_inr: e.target.value })}
                          placeholder="e.g. 500 (₹)"
                          className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#B89B72]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#887D73] mb-1">Short Description</label>
                      <input
                        type="text"
                        value={newCoupon.description}
                        onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                        placeholder="e.g. 15% off on orders above ₹500"
                        className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#B89B72]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold transition-colors"
                    >
                      Save Coupon
                    </button>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Product Add/Edit Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-[#30251F]/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-[#D9C4A5] space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-[#D9C4A5]/40 pb-3">
              <h2 className="font-serif text-2xl text-[#30251F]">
                {editingProduct.id ? 'Edit Creation' : 'Add New Creation'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 rounded-full hover:bg-[#FAF7F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={editingProduct.name || ''}
                onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                placeholder="Product Name *"
                className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2.5 text-sm"
              />
              <select
                value={editingProduct.category_id || ''}
                onChange={(e) => setEditingProduct({ ...editingProduct, category_id: e.target.value })}
                className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-[#887D73]">Price (INR)</label>
                <input
                  type="number"
                  required
                  value={editingProduct.price_inr ?? 0}
                  onChange={(e) => setEditingProduct({ ...editingProduct, price_inr: Number(e.target.value) })}
                  className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#887D73]">Original Price (INR)</label>
                <input
                  type="number"
                  value={editingProduct.original_price_inr ?? ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      original_price_inr: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#887D73]">Stock Qty</label>
                <input
                  type="number"
                  value={editingProduct.stock_quantity ?? 0}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, stock_quantity: Number(e.target.value) })
                  }
                  className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            <input
              type="text"
              value={editingProduct.short_description || ''}
              onChange={(e) => setEditingProduct({ ...editingProduct, short_description: e.target.value })}
              placeholder="Short 1-line description"
              className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2.5 text-sm"
            />

            <textarea
              rows={3}
              value={editingProduct.description || ''}
              onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
              placeholder="Full craftsmanship story & product description"
              className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2.5 text-sm"
            />

            {/* Images */}
            <div>
              <p className="text-xs font-semibold text-[#30251F] mb-2">Product Images</p>
              <div className="flex flex-wrap items-center gap-2.5">
                {editingProduct.imageUrls.map((url, idx) => (
                  <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#D9C4A5]">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          imageUrls: editingProduct.imageUrls.filter((_, i) => i !== idx),
                        })
                      }
                      className="absolute top-0.5 right-0.5 bg-[#30251F] text-white rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                <label className="cursor-pointer px-4 py-2.5 rounded-xl border border-dashed border-[#B89B72] text-xs inline-flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-[#B89B72]" />
                  <span>{uploadingImg ? 'Uploading...' : 'Upload Image'}</span>
                  <input type="file" accept="image/*" multiple onChange={handleProductImageUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.is_bestseller)}
                  onChange={(e) => setEditingProduct({ ...editingProduct, is_bestseller: e.target.checked })}
                />
                Bestseller
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.is_featured)}
                  onChange={(e) => setEditingProduct({ ...editingProduct, is_featured: e.target.checked })}
                />
                Featured
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.is_new_arrival)}
                  onChange={(e) => setEditingProduct({ ...editingProduct, is_new_arrival: e.target.checked })}
                />
                New Arrival
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.allow_reference_upload)}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, allow_reference_upload: e.target.checked })
                  }
                />
                Allow Reference Photo Upload
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-5 py-2.5 rounded-full border border-[#D9C4A5] text-xs uppercase tracking-wider"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold"
              >
                Save Creation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Order Management Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-[#30251F]/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-[#D9C4A5] space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-[#D9C4A5]/40 pb-3">
              <div>
                <p className="text-xs text-[#B89B72] font-semibold">{selectedOrder.order_number}</p>
                <h2 className="font-serif text-2xl text-[#30251F]">{selectedOrder.customer_name}</h2>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#FAF7F2] rounded-2xl p-4 text-xs space-y-1">
              <p>
                <strong>Address:</strong> {selectedOrder.shipping_address.address_line1},{' '}
                {selectedOrder.shipping_address.city}, {selectedOrder.shipping_address.state} —{' '}
                {selectedOrder.shipping_address.pin_code}
              </p>
              <p>
                <strong>Contact:</strong> {selectedOrder.customer_email} • {selectedOrder.customer_phone}
              </p>
              {selectedOrder.payment_method === 'upi' && (
                <div className="pt-1.5 mt-1.5 border-t border-[#D9C4A5]/40 space-y-1">
                  <p>
                    <strong>UPI App:</strong> {selectedOrder.upi_app || 'UPI'} •{' '}
                    <strong>UTR / Ref:</strong> {selectedOrder.upi_utr_number || 'Not provided'}
                  </p>
                  {selectedOrder.payment_screenshot_url && (
                    <a
                      href={selectedOrder.payment_screenshot_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-[#B89B72] underline font-medium"
                    >
                      View Uploaded Payment Screenshot ↗
                    </a>
                  )}
                </div>
              )}
              {selectedOrder.items.map((item, idx) => (
                <p key={idx} className="pt-1 text-[#30251F]">
                  • {item.product_name} ×{item.quantity}{' '}
                  {item.personalization_text ? `— "${item.personalization_text}"` : ''}
                  {item.custom_instructions ? ` (${item.custom_instructions})` : ''}
                </p>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Order Status</label>
                <select
                  value={selectedOrder.order_status}
                  onChange={(e) =>
                    setSelectedOrder({ ...selectedOrder, order_status: e.target.value as OrderStatusKey })
                  }
                  className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs"
                >
                  {ORDER_STATUS_STEPS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Payment / Refund Status</label>
                <select
                  value={selectedOrder.payment_status}
                  onChange={(e) =>
                    setSelectedOrder({
                      ...selectedOrder,
                      payment_status: e.target.value as Order['payment_status'],
                    })
                  }
                  className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={selectedOrder.tracking_carrier || ''}
                onChange={(e) => setSelectedOrder({ ...selectedOrder, tracking_carrier: e.target.value })}
                placeholder="Courier Carrier (e.g. Delhivery)"
                className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={selectedOrder.tracking_number || ''}
                onChange={(e) => setSelectedOrder({ ...selectedOrder, tracking_number: e.target.value })}
                placeholder="Tracking AWB Number"
                className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <input
              type="url"
              value={selectedOrder.tracking_url || ''}
              onChange={(e) => setSelectedOrder({ ...selectedOrder, tracking_url: e.target.value })}
              placeholder="Tracking URL (optional)"
              className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-xs"
            />

            <button
              type="button"
              onClick={async () => {
                await api.updateOrder(selectedOrder.id, {
                  order_status: selectedOrder.order_status,
                  payment_status: selectedOrder.payment_status,
                  tracking_carrier: selectedOrder.tracking_carrier,
                  tracking_number: selectedOrder.tracking_number,
                  tracking_url: selectedOrder.tracking_url,
                });
                setSelectedOrder(null);
                await loadAll();
              }}
              className="w-full py-3 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Save Order Update
            </button>
          </div>
        </div>
      )}

      {/* Custom Enquiry Quote Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-[#30251F]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-[#D9C4A5] space-y-4">
            <div className="flex items-center justify-between border-b border-[#D9C4A5]/40 pb-3">
              <h2 className="font-serif text-2xl text-[#30251F]">Quote {selectedRequest.request_code}</h2>
              <button type="button" onClick={() => setSelectedRequest(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Enquiry Status</label>
              <select
                value={selectedRequest.status}
                onChange={(e) =>
                  setSelectedRequest({
                    ...selectedRequest,
                    status: e.target.value as CustomRequest['status'],
                  })
                }
                className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
              >
                {(['new', 'reviewing', 'quoted', 'accepted', 'in_crafting', 'completed', 'declined'] as const).map(
                  (s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Quotation Amount (INR)</label>
              <input
                type="number"
                value={quotePrice}
                onChange={(e) => setQuotePrice(e.target.value)}
                placeholder="e.g. 3499"
                className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Studio Notes / Timeline</label>
              <textarea
                rows={3}
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
                placeholder="Breakdown & expected crafting timeline..."
                className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                await api.updateCustomRequest(selectedRequest.id, {
                  status: selectedRequest.status,
                  quoted_price_inr: quotePrice ? Number(quotePrice) : null,
                  admin_notes: quoteNotes.trim() || null,
                });
                setSelectedRequest(null);
                await loadAll();
              }}
              className="w-full py-3 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold"
            >
              Update Custom Enquiry
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
