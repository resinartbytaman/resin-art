import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { formatINR } from '../../config/brand';
import { useStore } from '../../context/StoreContext';
import type { Product } from '../../types';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { wishlistIds, toggleWishlist, addToCart, setQuickViewProduct } = useStore();
  const isWishlisted = wishlistIds.includes(product.id);
  const primaryImage = product.images[0]?.image_url || '/images/cat-gifts.jpg';
  const discountPct =
    product.original_price_inr && product.original_price_inr > product.price_inr
      ? Math.round(((product.original_price_inr - product.price_inr) / product.original_price_inr) * 100)
      : 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45 }}
      className="group bg-white rounded-2xl overflow-hidden border border-[#D9C4A5]/35 shadow-[0_8px_30px_-18px_rgba(48,37,31,0.18)] hover:shadow-[0_20px_44px_-20px_rgba(48,37,31,0.28)] transition-all duration-300 flex flex-col"
    >
      {/* Image Container */}
      <div className="relative aspect-[4/5] overflow-hidden bg-[#F3EDE2]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.is_bestseller && (
            <span className="px-2.5 py-1 rounded-full bg-[#30251F]/90 text-[#FAF7F2] text-[10px] uppercase tracking-[0.14em] font-medium">
              Bestseller
            </span>
          )}
          {product.is_new_arrival && !product.is_bestseller && (
            <span className="px-2.5 py-1 rounded-full bg-[#B89B72] text-white text-[10px] uppercase tracking-[0.14em] font-medium">
              New Arrival
            </span>
          )}
          {discountPct > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#FAF7F2]/95 text-[#30251F] text-[10px] font-semibold tracking-wider">
              {discountPct}% OFF
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#FAF7F2]/90 backdrop-blur-sm flex items-center justify-center text-[#30251F] hover:scale-105 transition-transform shadow-sm"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#B89B72] text-[#B89B72]' : ''}`} />
        </button>

        {/* Hover Quick Actions */}
        <div className="absolute inset-x-3 bottom-3 flex gap-2 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="flex-1 py-2.5 rounded-full bg-[#FAF7F2]/95 hover:bg-white text-[#30251F] text-[11px] uppercase tracking-[0.12em] font-semibold inline-flex items-center justify-center gap-1.5 shadow-md"
          >
            <Eye className="w-3.5 h-3.5" />
            Quick View
          </button>
          <button
            type="button"
            disabled={product.stock_quantity === 0}
            onClick={() => addToCart({ product })}
            className="flex-1 py-2.5 rounded-full bg-[#30251F]/95 hover:bg-[#B89B72] disabled:opacity-50 text-[#FAF7F2] text-[11px] uppercase tracking-[0.12em] font-semibold inline-flex items-center justify-center gap-1.5 shadow-md transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.stock_quantity === 0 ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#887D73]">
              {product.category_name || 'Handcrafted Art'}
            </span>
            {product.review_count && product.review_count > 0 && product.rating_avg ? (
              <span className="inline-flex items-center gap-1 text-xs text-[#30251F] font-medium">
                <Star className="w-3.5 h-3.5 fill-[#B89B72] text-[#B89B72]" />
                {product.rating_avg}
                <span className="text-[#887D73]">({product.review_count})</span>
              </span>
            ) : null}
          </div>

          <Link to={`/product/${product.slug}`}>
            <h3 className="font-serif text-xl font-medium text-[#30251F] group-hover:text-[#B89B72] transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-[#887D73] mt-1 line-clamp-2 leading-relaxed">
            {product.short_description}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-[#D9C4A5]/25 flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-[#30251F]">{formatINR(product.price_inr)}</span>
            {product.original_price_inr && product.original_price_inr > product.price_inr && (
              <span className="text-xs text-[#887D73] line-through">
                {formatINR(product.original_price_inr)}
              </span>
            )}
          </div>
          <Link
            to={`/product/${product.slug}`}
            className="text-xs uppercase tracking-[0.14em] text-[#B89B72] font-semibold hover:text-[#30251F] transition-colors"
          >
            Personalise →
          </Link>
        </div>
      </div>
    </motion.article>
  );
};
