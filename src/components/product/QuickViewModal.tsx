import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ShoppingBag, Sparkles, X } from 'lucide-react';
import { formatINR } from '../../config/brand';
import { useStore } from '../../context/StoreContext';

export const QuickViewModal: React.FC = () => {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore();
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [personalization, setPersonalization] = useState('');

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedColor(quickViewProduct.available_colors[0] ?? '');
      setSelectedSize(quickViewProduct.available_sizes[0] ?? '');
      setPersonalization('');
    }
  }, [quickViewProduct]);

  return (
    <AnimatePresence>
      {quickViewProduct && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setQuickViewProduct(null)}
          className="fixed inset-0 z-50 bg-[#30251F]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF7F2] rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-[#D9C4A5]/60 grid grid-cols-1 md:grid-cols-2"
          >
            <div className="aspect-square md:aspect-auto bg-[#F3EDE2] relative">
              <img
                src={quickViewProduct.images[0]?.image_url || '/images/cat-gifts.jpg'}
                alt={quickViewProduct.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between relative">
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                aria-label="Close quick view"
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-[#D9C4A5]/30 text-[#887D73]"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#B89B72] font-semibold">
                  {quickViewProduct.category_name}
                </p>
                <h3 className="font-serif text-3xl font-medium text-[#30251F] mt-1">
                  {quickViewProduct.name}
                </h3>
                <div className="flex items-baseline gap-2.5 mt-2">
                  <span className="text-xl font-semibold text-[#30251F]">
                    {formatINR(quickViewProduct.price_inr)}
                  </span>
                  {quickViewProduct.original_price_inr && (
                    <span className="text-sm text-[#887D73] line-through">
                      {formatINR(quickViewProduct.original_price_inr)}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#887D73] mt-3 leading-relaxed">
                  {quickViewProduct.short_description}
                </p>

                {quickViewProduct.available_colors.length > 0 && (
                  <div className="mt-5">
                    <p className="text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-2">
                      Palette
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickViewProduct.available_colors.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSelectedColor(c)}
                          className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                            selectedColor === c
                              ? 'bg-[#30251F] text-[#FAF7F2] border-[#30251F]'
                              : 'bg-white text-[#30251F] border-[#D9C4A5]/70 hover:border-[#B89B72]'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {quickViewProduct.available_sizes.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-2">
                      Size
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickViewProduct.available_sizes.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSelectedSize(s)}
                          className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                            selectedSize === s
                              ? 'bg-[#30251F] text-[#FAF7F2] border-[#30251F]'
                              : 'bg-white text-[#30251F] border-[#D9C4A5]/70 hover:border-[#B89B72]'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {quickViewProduct.is_customizable && (
                  <div className="mt-4">
                    <label className="text-xs uppercase tracking-wider text-[#30251F] font-semibold flex items-center gap-1.5 mb-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#B89B72]" />
                      Personalisation (Optional)
                    </label>
                    <input
                      type="text"
                      value={personalization}
                      onChange={(e) => setPersonalization(e.target.value)}
                      placeholder="Name, initials, or colour note..."
                      className="w-full bg-white border border-[#D9C4A5]/80 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#B89B72]"
                    />
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    addToCart({
                      product: quickViewProduct,
                      selected_color: selectedColor,
                      selected_size: selectedSize,
                      personalization_text: personalization.trim() || undefined,
                    });
                    setQuickViewProduct(null);
                  }}
                  className="w-full py-3 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Bag
                </button>
                <Link
                  to={`/product/${quickViewProduct.slug}`}
                  onClick={() => setQuickViewProduct(null)}
                  className="w-full py-2.5 rounded-full border border-[#D9C4A5] text-xs uppercase tracking-[0.16em] font-medium text-[#30251F] hover:bg-white inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Full Details & Reference Upload</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
