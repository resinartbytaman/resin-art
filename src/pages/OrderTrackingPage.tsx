import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ExternalLink, PackageSearch, Search, Truck } from 'lucide-react';
import { SeoHead } from '../components/common/SeoHead';
import { formatINR, ORDER_STATUS_STEPS } from '../config/brand';
import { subscribeRealtime } from '../lib/realtime';
import { api } from '../services/api';
import type { Order } from '../types';

export const OrderTrackingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [contact, setContact] = useState(searchParams.get('contact') || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const runLookup = async (num: string, c: string) => {
    if (!num.trim() || !c.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const found = await api.trackOrder(num, c);
      setOrder(found);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const o = searchParams.get('order');
    const c = searchParams.get('contact');
    if (o && c) runLookup(o, c);
  }, [searchParams]);

  useEffect(() => {
    if (!order) return;
    return subscribeRealtime(['orders'], () => {
      api.trackOrder(order.order_number, order.customer_email || order.customer_phone).then((fresh) => {
        if (fresh) setOrder(fresh);
      });
    });
  }, [order?.order_number, order?.customer_email, order?.customer_phone]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLookup(orderNumber, contact);
  };

  const currentStepIndex = order
    ? ORDER_STATUS_STEPS.findIndex((s) => s.key === order.order_status)
    : -1;

  return (
    <div className="pt-28 pb-24 bg-[#FAF7F2] min-h-screen">
      <SeoHead
        title="Track Your Order"
        description="Track your handcrafted Resin Art By TAMAN creation across every studio crafting and courier milestone."
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold mb-2">
            Studio Journey
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#30251F]">
            Track Your Creation
          </h1>
          <p className="text-sm text-[#887D73] mt-3">
            Enter your Order ID alongside the email address or phone number used at checkout.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D9C4A5]/55 shadow-sm mb-10 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
        >
          <div className="sm:col-span-5">
            <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
              Order ID
            </label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. TAM-..."
              className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
              Registered Email or Phone
            </label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="email@example.com or +91..."
              className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? '...' : 'Track'}</span>
            </button>
          </div>
        </form>

        {searched && !loading && !order && (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#D9C4A5]/50">
            <PackageSearch className="w-10 h-10 text-[#B89B72] mx-auto mb-3" />
            <h2 className="font-serif text-2xl text-[#30251F]">No Matching Order Found</h2>
            <p className="text-sm text-[#887D73] mt-2">
              Please double-check your Order ID and registered email/phone number.
            </p>
          </div>
        )}

        {order && (
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#D9C4A5]/55 shadow-sm space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#D9C4A5]/35">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#B89B72] font-semibold">
                  Order {order.order_number}
                </p>
                <h2 className="font-serif text-3xl text-[#30251F] mt-1">
                  For {order.customer_name}
                </h2>
                <p className="text-xs text-[#887D73] mt-1">
                  Placed on{' '}
                  {new Date(order.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="text-xs text-[#887D73]">Order Total</p>
                <p className="font-semibold text-lg text-[#30251F]">{formatINR(order.total_inr)}</p>
                {order.tracking_number && (
                  <p className="text-xs text-[#B89B72] mt-1 inline-flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5" />
                    {order.tracking_carrier || 'Courier'}: {order.tracking_number}
                    {order.tracking_url && (
                      <a href={order.tracking_url} target="_blank" rel="noreferrer" className="underline ml-1">
                        <ExternalLink className="w-3 h-3 inline" />
                      </a>
                    )}
                  </p>
                )}
              </div>
            </div>

            {order.order_status === 'cancelled' ? (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                This order has been cancelled. Payment status: {order.payment_status}.
              </div>
            ) : (
              <div className="space-y-4">
                {ORDER_STATUS_STEPS.map((step, idx) => {
                  const completed = idx <= currentStepIndex;
                  const active = idx === currentStepIndex;
                  return (
                    <div key={step.key} className="flex items-start gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                            completed
                              ? 'bg-[#30251F] border-[#30251F] text-[#FAF7F2]'
                              : 'bg-[#FAF7F2] border-[#D9C4A5] text-[#887D73]'
                          }`}
                        >
                          {completed ? <Check className="w-4 h-4" /> : <span className="text-xs">{idx + 1}</span>}
                        </div>
                        {idx < ORDER_STATUS_STEPS.length - 1 && (
                          <div
                            className={`w-0.5 h-7 mt-1 ${
                              idx < currentStepIndex ? 'bg-[#30251F]' : 'bg-[#D9C4A5]/45'
                            }`}
                          />
                        )}
                      </div>
                      <div className="pt-0.5">
                        <p
                          className={`font-serif text-xl leading-none ${
                            active
                              ? 'text-[#B89B72] font-semibold'
                              : completed
                                ? 'text-[#30251F] font-medium'
                                : 'text-[#887D73]'
                          }`}
                        >
                          {step.label}
                        </p>
                        <p className="text-xs text-[#887D73] mt-1">{step.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Items */}
            <div className="pt-6 border-t border-[#D9C4A5]/35">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#30251F] mb-3">
                Pieces in This Order
              </h3>
              <div className="space-y-3">
                {order.items.map((item, i) => (
                  <div key={i} className="flex items-center gap-4 bg-[#FAF7F2] p-3 rounded-2xl">
                    <img
                      src={item.product_image || '/images/cat-gifts.jpg'}
                      alt={item.product_name}
                      className="w-14 h-14 rounded-xl object-cover"
                    />
                    <div className="flex-1 text-xs">
                      <p className="font-serif text-base font-medium text-[#30251F]">{item.product_name}</p>
                      <p className="text-[#887D73]">
                        Qty {item.quantity} {item.selected_color ? `• ${item.selected_color}` : ''}
                      </p>
                      {item.personalization_text && (
                        <p className="text-[#30251F] mt-0.5">Custom: {item.personalization_text}</p>
                      )}
                    </div>
                    <span className="text-sm font-semibold">{formatINR(item.unit_price_inr * item.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
