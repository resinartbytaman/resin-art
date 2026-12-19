import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  QrCode,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import { SeoHead } from '../components/common/SeoHead';
import { BRAND, formatINR } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';
import type { Address, Order } from '../types';

const UPI_APPS = [
  {
    id: 'PhonePe',
    label: 'PhonePe',
    accent: 'bg-[#5F259F] text-white',
    scheme: 'phonepe://pay',
  },
  {
    id: 'Google Pay',
    label: 'Google Pay',
    accent: 'bg-[#1A73E8] text-white',
    scheme: 'tez://upi/pay',
  },
  {
    id: 'Paytm',
    label: 'Paytm',
    accent: 'bg-[#00BAF2] text-[#002970]',
    scheme: 'paytmmp://pay',
  },
  {
    id: 'BHIM UPI',
    label: 'BHIM UPI',
    accent: 'bg-[#E86C1A] text-white',
    scheme: 'upi://pay',
  },
  {
    id: 'Other UPI App',
    label: 'Any UPI App',
    accent: 'bg-[#30251F] text-[#FAF7F2]',
    scheme: 'upi://pay',
  },
] as const;

export const CheckoutPage: React.FC = () => {
  const { user } = useAuth();
  const {
    cart,
    subtotalInr,
    shippingInr,
    discountInr,
    totalInr,
    appliedCoupon,
    settings,
    clearCart,
  } = useStore();

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'cod'>('upi');
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>('PhonePe');

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pin_code: '',
    notes: '',
  });
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // UPI QR Payment Modal state
  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [uploadingShot, setUploadingShot] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        full_name: prev.full_name || user.full_name,
        email: prev.email || user.email,
        phone: prev.phone || user.phone || '',
      }));
      api.getAddresses(user.id).then((addrs) => {
        setSavedAddresses(addrs);
        const def = addrs.find((a) => a.is_default) ?? addrs[0];
        if (def) {
          setForm((prev) => ({
            ...prev,
            full_name: def.full_name,
            phone: def.phone,
            address_line1: def.address_line1,
            address_line2: def.address_line2 || '',
            city: def.city,
            state: def.state,
            pin_code: def.pin_code,
          }));
        }
      });
    }
  }, [user]);

  const validateForm = () => {
    if (!form.full_name.trim() || !form.email.trim() || !form.phone.trim()) {
      return 'Please complete your name, email address, and phone number.';
    }
    if (
      !form.address_line1.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !/^\d{6}$/.test(form.pin_code.trim())
    ) {
      return 'Please provide a complete delivery address with a valid 6-digit Indian PIN code.';
    }
    return '';
  };

  const buildItemsPayload = () =>
    cart.map((c) => ({
      product_id: c.product_id,
      quantity: c.quantity,
      selected_color: c.selected_color,
      selected_size: c.selected_size,
      personalization_text: c.personalization_text,
      custom_instructions: c.custom_instructions,
      reference_image_url: c.reference_image_url,
    }));

  const buildShippingAddress = () => ({
    address_line1: form.address_line1.trim(),
    address_line2: form.address_line2.trim() || undefined,
    city: form.city.trim(),
    state: form.state.trim(),
    pin_code: form.pin_code.trim(),
  });

  const handleProceedPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const validationErr = validateForm();
    if (validationErr) {
      setError(validationErr);
      return;
    }

    if (paymentMethod === 'cod') {
      setProcessing(true);
      try {
        const order = await api.createCodOrder({
          items: buildItemsPayload(),
          customer_name: form.full_name.trim(),
          customer_email: form.email.trim(),
          customer_phone: form.phone.trim(),
          shipping_address: buildShippingAddress(),
          coupon_code: appliedCoupon?.code,
          notes: form.notes.trim() || undefined,
          userId: user?.id ?? null,
        });
        clearCart();
        setConfirmedOrder(order);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setProcessing(false);
      }
      return;
    }

    setUpiModalOpen(true);
  };

  const handleConfirmUpiOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (utrNumber.trim().length < 6) {
      setError('Please enter your UPI Transaction ID / UTR Reference Number after paying.');
      return;
    }

    setProcessing(true);
    try {
      const order = await api.createUpiOrder({
        items: buildItemsPayload(),
        customer_name: form.full_name.trim(),
        customer_email: form.email.trim(),
        customer_phone: form.phone.trim(),
        shipping_address: buildShippingAddress(),
        coupon_code: appliedCoupon?.code,
        notes: form.notes.trim() || undefined,
        upi_app: selectedUpiApp,
        upi_utr_number: utrNumber.trim(),
        payment_screenshot_url: screenshotUrl || undefined,
        userId: user?.id ?? null,
      });
      setUpiModalOpen(false);
      clearCart();
      setConfirmedOrder(order);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const handleUploadScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingShot(true);
    try {
      const url = await api.uploadImage(file, 'custom-references', user?.id || 'payments');
      setScreenshotUrl(url);
    } finally {
      setUploadingShot(false);
    }
  };

  const qrImageUrl = settings.upi_qr_url || '/images/phonepe-qr.png';
  const payeeName = settings.upi_payee_name || 'SHILA DEVI';
  const configuredUpiId = settings.upi_id?.trim() || '';

  const buildUpiDeepLink = (scheme: string) => {
    if (!configuredUpiId) return '';
    const params = new URLSearchParams({
      pa: configuredUpiId,
      pn: payeeName,
      am: String(totalInr),
      cu: 'INR',
      tn: `${BRAND.name} Order`,
    });
    return `${scheme}?${params.toString()}`;
  };

  if (confirmedOrder) {
    return (
      <div className="pt-32 pb-24 bg-[#FAF7F2] min-h-screen px-4">
        <SeoHead title="Order Confirmed" />
        <div className="max-w-2xl mx-auto bg-white rounded-3xl p-8 sm:p-12 border border-[#D9C4A5]/60 shadow-lg text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#B89B72] font-semibold">
              {confirmedOrder.payment_method === 'upi'
                ? `UPI Payment Submitted (${confirmedOrder.upi_app || 'UPI'})`
                : 'Order Placed (Cash on Delivery)'}
            </p>
            <h1 className="font-serif text-4xl text-[#30251F] mt-2">
              Thank You, {confirmedOrder.customer_name}
            </h1>
            <p className="text-sm text-[#887D73] mt-2">
              {confirmedOrder.payment_method === 'upi'
                ? 'We have received your UPI transaction reference. Our studio will verify and begin crafting your piece shortly.'
                : 'Your handcrafted creations are now scheduled in our artisan studio.'}
            </p>
          </div>

          <div className="bg-[#FAF7F2] rounded-2xl p-5 border border-[#D9C4A5]/50 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left text-xs">
            <div>
              <p className="text-[#887D73] uppercase tracking-wider">Order ID</p>
              <p className="font-serif text-lg font-semibold text-[#30251F] mt-0.5">
                {confirmedOrder.order_number}
              </p>
            </div>
            <div>
              <p className="text-[#887D73] uppercase tracking-wider">Order Amount</p>
              <p className="font-serif text-lg font-semibold text-[#30251F] mt-0.5">
                {formatINR(confirmedOrder.total_inr)}
              </p>
            </div>
            <div>
              <p className="text-[#887D73] uppercase tracking-wider">
                {confirmedOrder.upi_utr_number ? 'UTR Reference' : 'Estimated Delivery'}
              </p>
              <p className="font-serif text-lg font-semibold text-[#30251F] mt-0.5 truncate">
                {confirmedOrder.upi_utr_number ||
                  (confirmedOrder.estimated_delivery_date
                    ? new Date(confirmedOrder.estimated_delivery_date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })
                    : '5–8 Working Days')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to={`/track-order?order=${encodeURIComponent(confirmedOrder.order_number)}&contact=${encodeURIComponent(confirmedOrder.customer_email)}`}
              className="px-7 py-3.5 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-[0.16em] font-semibold transition-colors"
            >
              Track Live Order Progress
            </Link>
            <Link
              to="/shop"
              className="px-7 py-3.5 rounded-full border border-[#D9C4A5] text-xs uppercase tracking-[0.16em] font-semibold text-[#30251F]"
            >
              Continue Exploring
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="pt-36 pb-24 text-center px-4 min-h-screen bg-[#FAF7F2]">
        <SeoHead title="Checkout" />
        <h1 className="font-serif text-4xl text-[#30251F]">Your Bag is Empty</h1>
        <p className="text-sm text-[#887D73] mt-3 mb-6">Add a handcrafted creation to proceed to checkout.</p>
        <Link
          to="/shop"
          className="px-7 py-3 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-widest"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-24 bg-[#FAF7F2] min-h-screen">
      <SeoHead title="UPI Checkout" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B89B72] font-semibold">
            Direct PhonePe & UPI Checkout
          </p>
          <h1 className="font-serif text-4xl font-medium text-[#30251F] mt-1">
            Delivery & Payment Details
          </h1>
        </div>

        <form onSubmit={handleProceedPayment} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Form */}
          <div className="lg:col-span-7 space-y-6">
            {savedAddresses.length > 0 && (
              <div className="bg-white rounded-2xl p-5 border border-[#D9C4A5]/50">
                <p className="text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-3">
                  Saved Addresses
                </p>
                <div className="flex flex-wrap gap-3">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          full_name: addr.full_name,
                          phone: addr.phone,
                          address_line1: addr.address_line1,
                          address_line2: addr.address_line2 || '',
                          city: addr.city,
                          state: addr.state,
                          pin_code: addr.pin_code,
                        }))
                      }
                      className="text-left px-4 py-2.5 rounded-xl border border-[#D9C4A5] bg-[#FAF7F2] hover:border-[#B89B72] text-xs"
                    >
                      <p className="font-semibold text-[#30251F]">{addr.label}</p>
                      <p className="text-[#887D73]">
                        {addr.city}, {addr.pin_code}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D9C4A5]/50 space-y-4">
              <h2 className="font-serif text-2xl text-[#30251F]">1. Contact & Shipping Address</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Full Name *"
                  className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email Address *"
                  className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                />
              </div>

              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Mobile / WhatsApp Number *"
                className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
              />

              <input
                type="text"
                required
                value={form.address_line1}
                onChange={(e) => setForm({ ...form, address_line1: e.target.value })}
                placeholder="Flat / House No., Building, Street *"
                className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
              />

              <input
                type="text"
                value={form.address_line2}
                onChange={(e) => setForm({ ...form, address_line2: e.target.value })}
                placeholder="Landmark / Area (Optional)"
                className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="City *"
                  className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                />
                <input
                  type="text"
                  required
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  placeholder="State *"
                  className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={form.pin_code}
                  onChange={(e) => setForm({ ...form, pin_code: e.target.value })}
                  placeholder="6-Digit PIN Code *"
                  className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                />
              </div>

              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Gift enclosure note or delivery instructions (Optional)"
                className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
              />
            </div>

            {/* Payment Method Selection */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D9C4A5]/50 space-y-5">
              <h2 className="font-serif text-2xl text-[#30251F]">2. Choose Payment Method</h2>

              <div
                className={`p-5 rounded-2xl border transition-colors space-y-4 ${
                  paymentMethod === 'upi'
                    ? 'border-[#30251F] bg-[#FAF7F2]'
                    : 'border-[#D9C4A5]/60 hover:border-[#B89B72]'
                }`}
              >
                <label className="flex items-start gap-3.5 cursor-pointer">
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === 'upi'}
                    onChange={() => setPaymentMethod('upi')}
                    className="mt-1 accent-[#30251F]"
                  />
                  <div className="flex-1">
                    <p className="font-semibold text-sm text-[#30251F]">
                      Pay via PhonePe QR / UPI Apps
                    </p>
                    <p className="text-xs text-[#887D73] mt-0.5">
                      Scan our PhonePe QR code or choose your preferred UPI app (PhonePe, Google Pay, Paytm, BHIM).
                    </p>
                  </div>
                  <QrCode className="w-5 h-5 text-[#B89B72] shrink-0" />
                </label>

                {paymentMethod === 'upi' && (
                  <div className="pt-2 border-t border-[#D9C4A5]/45 space-y-2.5">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-[#30251F]">
                      Select Your Preferred UPI App
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {UPI_APPS.map((app) => (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => setSelectedUpiApp(app.id)}
                          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border flex items-center justify-between gap-2 transition-all ${
                            selectedUpiApp === app.id
                              ? 'border-[#30251F] bg-white shadow-sm ring-1 ring-[#30251F]'
                              : 'border-[#D9C4A5]/60 bg-white/60 text-[#887D73] hover:border-[#B89B72]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 text-[#30251F]">
                            <Smartphone className="w-3.5 h-3.5 text-[#B89B72]" />
                            {app.label}
                          </span>
                          {selectedUpiApp === app.id && <Check className="w-3.5 h-3.5 text-[#B89B72]" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {settings.cod_enabled && (
                <label
                  className={`flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[#30251F] bg-[#FAF7F2]'
                      : 'border-[#D9C4A5]/60 hover:border-[#B89B72]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-[#30251F]"
                  />
                  <div className="flex-1">
                    <p className="font-semibold text-sm text-[#30251F]">Cash on Delivery</p>
                    <p className="text-xs text-[#887D73] mt-1">
                      Pay in cash or UPI upon doorstep arrival.
                    </p>
                  </div>
                  <Truck className="w-4 h-4 text-[#B89B72] shrink-0 mt-1" />
                </label>
              )}
            </div>
          </div>

          {/* Right Order Summary */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-[#D9C4A5]/50 shadow-sm space-y-5 sticky top-28">
            <h2 className="font-serif text-2xl text-[#30251F]">Order Summary</h2>
            <div className="divide-y divide-[#D9C4A5]/35 max-h-80 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.id} className="py-3 flex gap-3">
                  <img
                    src={item.product.images[0]?.image_url || '/images/cat-gifts.jpg'}
                    alt={item.product.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0 text-xs">
                    <p className="font-serif text-base font-medium text-[#30251F] truncate">
                      {item.product.name}
                    </p>
                    <p className="text-[#887D73]">
                      Qty {item.quantity} {item.selected_color ? `• ${item.selected_color}` : ''}
                    </p>
                    {item.personalization_text && (
                      <p className="text-[#30251F] mt-0.5 truncate">Custom: {item.personalization_text}</p>
                    )}
                  </div>
                  <span className="text-sm font-semibold text-[#30251F]">
                    {formatINR(item.product.price_inr * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm border-t border-[#D9C4A5]/45 pt-4">
              <div className="flex justify-between text-[#887D73]">
                <span>Subtotal</span>
                <span>{formatINR(subtotalInr)}</span>
              </div>
              <div className="flex justify-between text-[#887D73]">
                <span>Insured Studio Shipping</span>
                <span>{shippingInr === 0 ? 'Complimentary' : formatINR(shippingInr)}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-{formatINR(discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-semibold text-[#30251F] pt-2 border-t border-[#D9C4A5]/45">
                <span>Total Payable</span>
                <span>{formatINR(totalInr)}</span>
              </div>
            </div>

            {error && !upiModalOpen && <p className="text-xs text-rose-700 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={processing}
              className="w-full py-4 rounded-full bg-[#30251F] hover:bg-[#B89B72] disabled:opacity-60 text-[#FAF7F2] text-xs uppercase tracking-[0.18em] font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-md"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {processing
                  ? 'Processing...'
                  : paymentMethod === 'cod'
                    ? `Place COD Order (${formatINR(totalInr)})`
                    : `Proceed for Payment (${formatINR(totalInr)})`}
              </span>
            </button>

            <p className="text-[11px] text-[#887D73] text-center">
              Zero gateway convenience fees • Direct UPI payment to {payeeName}
            </p>
          </div>
        </form>
      </div>

      {/* PhonePe QR & Multi-UPI Payment Modal */}
      {upiModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#30251F]/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FAF7F2] rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#D9C4A5] space-y-5 my-8 relative">
            <button
              type="button"
              onClick={() => setUpiModalOpen(false)}
              aria-label="Close payment window"
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-[#D9C4A5]/30 text-[#887D73]"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#B89B72] font-semibold">
                Pay via {selectedUpiApp} or Any UPI App
              </p>
              <h3 className="font-serif text-3xl text-[#30251F]">
                Pay {formatINR(totalInr)}
              </h3>
              <p className="text-xs text-[#887D73]">
                Payee Name: <strong className="text-[#30251F]">{payeeName}</strong>
              </p>
            </div>

            {/* PhonePe QR Card */}
            <div className="bg-[#0B0A09] rounded-2xl p-5 flex flex-col items-center text-center border border-[#B89B72]/50">
              <img
                src={qrImageUrl}
                alt={`PhonePe UPI QR Code for ${payeeName}`}
                className="w-56 sm:w-64 h-auto rounded-xl object-contain"
              />
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <a
                  href={qrImageUrl}
                  download="ResinArtByTAMAN-PhonePe-QR.png"
                  className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF7F2] text-xs inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download QR
                </a>
                {configuredUpiId && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(configuredUpiId);
                      setCopiedUpi(true);
                      setTimeout(() => setCopiedUpi(false), 2000);
                    }}
                    className="px-4 py-1.5 rounded-full bg-[#B89B72] text-[#30251F] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedUpi ? 'Copied!' : configuredUpiId}
                  </button>
                )}
              </div>
            </div>

            {/* Switch / Launch UPI App Buttons */}
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-[#30251F] text-center">
                {configuredUpiId ? 'Tap to Open Your UPI App' : 'Supported UPI Apps (Scan QR Above)'}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {UPI_APPS.map((app) => {
                  const deepLink = buildUpiDeepLink(app.scheme);
                  return deepLink ? (
                    <a
                      key={app.id}
                      href={deepLink}
                      onClick={() => setSelectedUpiApp(app.id)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-transform hover:scale-105 ${app.accent}`}
                    >
                      <span>{app.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => setSelectedUpiApp(app.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                        selectedUpiApp === app.id
                          ? `${app.accent} border-transparent`
                          : 'bg-white text-[#30251F] border-[#D9C4A5]'
                      }`}
                    >
                      {app.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* UTR & Screenshot Form */}
            <form onSubmit={handleConfirmUpiOrder} className="space-y-3 pt-3 border-t border-[#D9C4A5]/50">
              <div>
                <label className="block text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-1">
                  UPI Transaction ID / 12-Digit UTR Number *
                </label>
                <input
                  type="text"
                  required
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  placeholder="Enter Transaction ID / UTR after paying"
                  className="w-full bg-white border border-[#D9C4A5]/80 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="cursor-pointer px-4 py-2 rounded-xl border border-dashed border-[#B89B72] bg-white text-xs font-medium text-[#30251F] inline-flex items-center gap-2 hover:bg-[#F3EDE2]">
                  <ImagePlus className="w-4 h-4 text-[#B89B72]" />
                  <span>
                    {uploadingShot
                      ? 'Uploading...'
                      : screenshotUrl
                        ? 'Payment Screenshot Attached ✓'
                        : 'Upload Payment Screenshot (Optional)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingShot}
                    onChange={handleUploadScreenshot}
                    className="hidden"
                  />
                </label>
              </div>

              {error && <p className="text-xs text-rose-700 font-medium">{error}</p>}

              <button
                type="submit"
                disabled={processing || uploadingShot}
                className="w-full py-3.5 rounded-full bg-[#30251F] hover:bg-[#B89B72] disabled:opacity-60 text-[#FAF7F2] text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
              >
                {processing ? 'Confirming Order...' : 'I Have Paid — Confirm & Place Order'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
