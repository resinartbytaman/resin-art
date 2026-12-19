import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { formatINR } from '../../config/brand';
import { useStore } from '../../context/StoreContext';

export const CartDrawer: React.FC = () => {
  const navigate = useNavigate();
  const {
    cart,
    isCartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
    subtotalInr,
    shippingInr,
    discountInr,
    totalInr,
    settings,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState('');

  const remainingForFreeShipping = Math.max(0, settings.free_shipping_threshold_inr - subtotalInr);
  const freeShippingProgress = Math.min(100, (subtotalInr / settings.free_shipping_threshold_inr) * 100);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyCoupon(couponInput);
    setCouponMsg(res.message);
    if (res.valid) setCouponInput('');
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-50 bg-[#30251F]/45 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            aria-label="Shopping Bag"
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-[#FAF7F2] text-[#30251F] shadow-2xl flex flex-col border-l border-[#D9C4A5]/50"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#D9C4A5]/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#B89B72]" />
                <h2 className="font-serif text-2xl font-medium">Your Bag</h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close bag"
                className="p-2 rounded-full hover:bg-[#D9C4A5]/30 text-[#887D73]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free shipping progress */}
            {cart.length > 0 && (
              <div className="px-6 py-3 bg-[#F3EDE2] border-b border-[#D9C4A5]/40">
                <p className="text-xs text-[#30251F] mb-1.5">
                  {remainingForFreeShipping === 0
                    ? 'Complimentary insured studio shipping unlocked!'
                    : `Add ${formatINR(remainingForFreeShipping)} more for complimentary shipping.`}
                </p>
                <div className="h-1.5 bg-[#D9C4A5]/40 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#B89B72] transition-all duration-500 rounded-full"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-[#F3EDE2] flex items-center justify-center mb-4">
                    <ShoppingBag className="w-7 h-7 text-[#B89B72]" />
                  </div>
                  <p className="font-serif text-2xl text-[#30251F] mb-2">Your bag is serene & empty</p>
                  <p className="text-sm text-[#887D73] max-w-xs mb-6">
                    Explore our handcrafted resin pieces or commission something made exclusively for your memories.
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setCartOpen(false)}
                    className="px-6 py-3 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B89B72] transition-colors"
                  >
                    Explore Collection
                  </Link>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 pb-5 border-b border-[#D9C4A5]/35 last:border-b-0"
                  >
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="shrink-0"
                    >
                      <img
                        src={item.product.images[0]?.image_url || '/images/cat-gifts.jpg'}
                        alt={item.product.name}
                        className="w-20 h-24 object-cover rounded-xl border border-[#D9C4A5]/40"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.product.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="font-serif text-lg font-medium text-[#30251F] leading-snug hover:text-[#B89B72]"
                        >
                          {item.product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.product.name}`}
                          className="text-[#887D73] hover:text-rose-700 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-1 space-y-0.5 text-xs text-[#887D73]">
                        {item.selected_color && <p>Palette: {item.selected_color}</p>}
                        {item.selected_size && <p>Size: {item.selected_size}</p>}
                        {item.personalization_text && (
                          <p className="text-[#30251F] bg-[#F3EDE2] px-2 py-0.5 rounded inline-block mt-1">
                            Custom: "{item.personalization_text}"
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#D9C4A5] rounded-full bg-white">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-1.5 hover:text-[#B89B72]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-xs font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="p-1.5 hover:text-[#B89B72]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[#30251F]">
                          {formatINR(item.product.price_inr * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {cart.length > 0 && (
              <div className="border-t border-[#D9C4A5]/50 bg-white px-6 py-5 space-y-4">
                {/* Coupon */}
                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-[#F3EDE2] px-3 py-2 rounded-lg text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#30251F]">
                      <Tag className="w-3.5 h-3.5 text-[#B89B72]" />
                      {appliedCoupon.code} (-{formatINR(discountInr)})
                    </span>
                    <button type="button" onClick={removeCoupon} className="text-[#887D73] hover:text-rose-700">
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Enter coupon code"
                      className="flex-1 bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#B89B72]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg border border-[#30251F] text-xs font-medium uppercase tracking-wider hover:bg-[#30251F] hover:text-[#FAF7F2] transition-colors"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {couponMsg && <p className="text-xs text-[#887D73]">{couponMsg}</p>}

                {/* Breakdown */}
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#887D73]">
                    <span>Subtotal</span>
                    <span>{formatINR(subtotalInr)}</span>
                  </div>
                  <div className="flex justify-between text-[#887D73]">
                    <span>Insured Shipping</span>
                    <span>{shippingInr === 0 ? 'Complimentary' : formatINR(shippingInr)}</span>
                  </div>
                  {discountInr > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span>-{formatINR(discountInr)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-semibold text-[#30251F] pt-2 border-t border-[#D9C4A5]/40">
                    <span>Total Payable</span>
                    <span>{formatINR(totalInr)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    navigate('/checkout');
                  }}
                  className="w-full py-3.5 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-[0.18em] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
