import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Heart, LogOut, MapPin, Package, Plus, ShieldCheck, Sparkles, Trash2, User } from 'lucide-react';
import { SeoHead } from '../components/common/SeoHead';
import { ProductCard } from '../components/product/ProductCard';
import { formatINR } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { subscribeRealtime } from '../lib/realtime';
import { api } from '../services/api';
import type { Address, CustomRequest, Order } from '../types';

export const AccountPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user, signIn, signUp, signOut, sendPasswordReset, updateProfile, isAdmin } = useAuth();
  const { products, wishlistIds } = useStore();

  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [authForm, setAuthForm] = useState({ fullName: '', email: '', password: '', phone: '' });
  const [authMsg, setAuthMsg] = useState('');
  const [authErr, setAuthErr] = useState('');
  const [busy, setBusy] = useState(false);

  const initialTab = (searchParams.get('tab') as 'profile' | 'orders' | 'wishlist' | 'custom') || 'profile';
  const [tab, setTab] = useState<'profile' | 'orders' | 'wishlist' | 'custom'>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);

  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '' });
  const [profileSaved, setProfileSaved] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    full_name: '',
    phone: '',
    address_line1: '',
    city: '',
    state: '',
    pin_code: '',
  });
  const [showAddrForm, setShowAddrForm] = useState(false);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'wishlist' || t === 'orders' || t === 'custom' || t === 'profile') setTab(t);
  }, [searchParams]);

  useEffect(() => {
    if (!user) return;
    setProfileForm({ full_name: user.full_name, phone: user.phone || '' });
    setNewAddr((p) => ({ ...p, full_name: user.full_name, phone: user.phone || '' }));
    const loadAccountData = () => {
      api.getOrders(user.id).then(setOrders);
      api.getCustomRequests(user.id).then(setCustomRequests);
      api.getAddresses(user.id).then(setAddresses);
    };
    loadAccountData();
    return subscribeRealtime(['orders', 'custom_requests'], loadAccountData);
  }, [user]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    setAuthMsg('');
    setBusy(true);
    try {
      if (authMode === 'login') {
        await signIn(authForm.email, authForm.password);
      } else if (authMode === 'signup') {
        await signUp(authForm.fullName, authForm.email, authForm.password, authForm.phone);
        setAuthMsg('Account created! Welcome to Resin Art By TAMAN.');
      } else {
        await sendPasswordReset(authForm.email);
        setAuthMsg('Password reset instructions sent to your email.');
      }
    } catch (err) {
      setAuthErr((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile(profileForm);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const saved = await api.saveAddress({ ...newAddr, user_id: user.id, is_default: addresses.length === 0 });
    setAddresses((prev) => [...prev, saved]);
    setShowAddrForm(false);
    setNewAddr({
      label: 'Home',
      full_name: user.full_name,
      phone: user.phone || '',
      address_line1: '',
      city: '',
      state: '',
      pin_code: '',
    });
  };

  const wishlistedProducts = products.filter((p) => wishlistIds.includes(p.id));

  if (!user) {
    return (
      <div className="pt-32 pb-24 bg-[#FAF7F2] min-h-screen px-4">
        <SeoHead title="Sign In or Create Account" />
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 sm:p-10 border border-[#D9C4A5]/55 shadow-lg">
          <div className="text-center mb-6">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B89B72] font-semibold">
              Collector Account
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#30251F] mt-1">
              {authMode === 'login' ? 'Welcome Back' : authMode === 'signup' ? 'Join the Studio' : 'Reset Password'}
            </h1>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'signup' && (
              <>
                <input
                  type="text"
                  required
                  value={authForm.fullName}
                  onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })}
                  placeholder="Full Name"
                  className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm"
                />
                <input
                  type="tel"
                  value={authForm.phone}
                  onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                  placeholder="Phone / WhatsApp (Optional)"
                  className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm"
                />
              </>
            )}

            <input
              type="email"
              required
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              placeholder="Email Address"
              className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm"
            />

            {authMode !== 'forgot' && (
              <input
                type="password"
                required
                minLength={6}
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                placeholder="Password"
                className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm"
              />
            )}

            {authErr && <p className="text-xs text-rose-700 font-medium">{authErr}</p>}
            {authMsg && <p className="text-xs text-emerald-700 font-medium">{authMsg}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
            >
              {busy
                ? 'Please wait...'
                : authMode === 'login'
                  ? 'Sign In'
                  : authMode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
            </button>
          </form>

          <div className="mt-5 flex justify-between text-xs text-[#887D73]">
            {authMode === 'login' ? (
              <>
                <button type="button" onClick={() => setAuthMode('signup')} className="hover:text-[#30251F] underline">
                  New here? Sign up
                </button>
                <button type="button" onClick={() => setAuthMode('forgot')} className="hover:text-[#30251F] underline">
                  Forgot password?
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setAuthMode('login')} className="hover:text-[#30251F] underline mx-auto">
                Back to Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-24 bg-[#FAF7F2] min-h-screen">
      <SeoHead title="My Account" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-[#D9C4A5]/45 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#B89B72] font-semibold">
              {isAdmin ? 'Studio Administrator' : 'Collector Account'}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#30251F] mt-1">
              Hello, {user.full_name}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="px-5 py-2.5 rounded-full bg-[#B89B72] text-[#30251F] text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                Open Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={signOut}
              className="px-5 py-2.5 rounded-full border border-[#D9C4A5] text-xs uppercase tracking-wider font-medium text-[#30251F] hover:bg-white inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2.5 mb-8">
          {(
            [
              ['profile', 'Profile & Addresses', User],
              ['orders', `Orders (${orders.length})`, Package],
              ['wishlist', `Wishlist (${wishlistedProducts.length})`, Heart],
              ['custom', `Custom Requests (${customRequests.length})`, Sparkles],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-5 py-2.5 rounded-full text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 transition-colors ${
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

        {/* Tab: Profile & Addresses */}
        {tab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-[#D9C4A5]/50 space-y-4 self-start"
            >
              <h2 className="font-serif text-2xl text-[#30251F]">Profile Details</h2>
              <div>
                <label className="block text-xs text-[#887D73] mb-1">Full Name</label>
                <input
                  type="text"
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                  className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#887D73] mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full bg-[#F3EDE2] border border-[#D9C4A5]/40 rounded-xl px-4 py-2.5 text-sm text-[#887D73]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#887D73] mb-1">Phone / WhatsApp</label>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold"
              >
                {profileSaved ? 'Saved!' : 'Save Changes'}
              </button>
            </form>

            <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-[#D9C4A5]/50 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-[#30251F]">Saved Delivery Addresses</h2>
                <button
                  type="button"
                  onClick={() => setShowAddrForm((v) => !v)}
                  className="px-4 py-2 rounded-full border border-[#D9C4A5] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Address
                </button>
              </div>

              {showAddrForm && (
                <form onSubmit={handleAddAddress} className="bg-[#FAF7F2] p-5 rounded-2xl space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={newAddr.label}
                      onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                      placeholder="Label (Home, Office)"
                      className="bg-white border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={newAddr.pin_code}
                      onChange={(e) => setNewAddr({ ...newAddr, pin_code: e.target.value })}
                      placeholder="6-Digit PIN Code"
                      className="bg-white border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={newAddr.address_line1}
                    onChange={(e) => setNewAddr({ ...newAddr, address_line1: e.target.value })}
                    placeholder="Street Address"
                    className="w-full bg-white border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={newAddr.city}
                      onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                      placeholder="City"
                      className="bg-white border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={newAddr.state}
                      onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                      placeholder="State"
                      className="bg-white border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold"
                  >
                    Save Address
                  </button>
                </form>
              )}

              {addresses.length === 0 ? (
                <p className="text-sm text-[#887D73]">No saved addresses yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#D9C4A5]/45 text-xs space-y-1 relative">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteAddress(addr.id);
                          setAddresses((prev) => prev.filter((a) => a.id !== addr.id));
                        }}
                        aria-label="Delete address"
                        className="absolute top-3 right-3 text-[#887D73] hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <p className="font-semibold text-[#30251F] inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#B89B72]" />
                        {addr.label}
                      </p>
                      <p>{addr.address_line1}</p>
                      <p>
                        {addr.city}, {addr.state} — {addr.pin_code}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab: Orders */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-[#D9C4A5]/45">
                <p className="font-serif text-2xl text-[#30251F]">No orders yet</p>
                <Link to="/shop" className="text-xs uppercase tracking-wider text-[#B89B72] underline mt-2 inline-block">
                  Explore Bestsellers
                </Link>
              </div>
            ) : (
              orders.map((ord) => (
                <div key={ord.id} className="bg-white rounded-2xl p-6 border border-[#D9C4A5]/45 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#B89B72] font-semibold uppercase tracking-wider">
                      {ord.order_number}
                    </p>
                    <p className="font-serif text-xl text-[#30251F] mt-0.5">
                      {ord.items.map((i) => `${i.product_name} (x${i.quantity})`).join(', ')}
                    </p>
                    <p className="text-xs text-[#887D73] mt-1">
                      Status: <strong className="capitalize text-[#30251F]">{ord.order_status.replace(/_/g, ' ')}</strong> •{' '}
                      {formatINR(ord.total_inr)}
                    </p>
                  </div>
                  <Link
                    to={`/track-order?order=${encodeURIComponent(ord.order_number)}&contact=${encodeURIComponent(ord.customer_email)}`}
                    className="px-5 py-2.5 rounded-full bg-[#FAF7F2] border border-[#D9C4A5] text-xs uppercase tracking-wider font-semibold hover:bg-[#30251F] hover:text-[#FAF7F2] transition-colors"
                  >
                    Track Order
                  </Link>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab: Wishlist */}
        {tab === 'wishlist' && (
          <div>
            {wishlistedProducts.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-[#D9C4A5]/45">
                <p className="font-serif text-2xl text-[#30251F]">Your wishlist is empty</p>
                <Link to="/shop" className="text-xs uppercase tracking-wider text-[#B89B72] underline mt-2 inline-block">
                  Discover Handcrafted Pieces
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {wishlistedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: Custom Requests */}
        {tab === 'custom' && (
          <div className="space-y-4">
            {customRequests.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-[#D9C4A5]/45">
                <p className="font-serif text-2xl text-[#30251F]">No custom requests submitted yet</p>
                <Link to="/custom-orders" className="text-xs uppercase tracking-wider text-[#B89B72] underline mt-2 inline-block">
                  Open Custom Order Studio
                </Link>
              </div>
            ) : (
              customRequests.map((req) => (
                <div key={req.id} className="bg-white rounded-2xl p-6 border border-[#D9C4A5]/45 space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-xs font-semibold text-[#B89B72] uppercase tracking-wider">
                      {req.request_code} • {req.category_name}
                    </span>
                    <span className="px-3 py-0.5 rounded-full bg-[#F3EDE2] text-xs capitalize font-medium">
                      {req.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-[#30251F]">{req.personalization_details}</p>
                  {req.quoted_price_inr && (
                    <p className="text-xs font-semibold text-emerald-700">
                      Studio Quote: {formatINR(req.quoted_price_inr)} {req.admin_notes ? `— ${req.admin_notes}` : ''}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
