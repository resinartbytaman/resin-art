import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Heart,
  ImagePlus,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { SeoHead } from '../components/common/SeoHead';
import { ProductCard } from '../components/product/ProductCard';
import { formatINR } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';
import type { Product, Review } from '../types';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { products, addToCart, wishlistIds, toggleWishlist } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [personalizationName, setPersonalizationName] = useState('');
  const [preferredShade, setPreferredShade] = useState('');
  const [personalizationMsg, setPersonalizationMsg] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [referenceImageUrl, setReferenceImageUrl] = useState('');
  const [uploadingRef, setUploadingRef] = useState(false);

  const [activeTab, setActiveTab] = useState<'specs' | 'materials' | 'care'>('specs');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    const load = async () => {
      const found = products.find((p) => p.slug === slug) ?? (slug ? await api.getProductBySlug(slug) : null);
      if (mounted) {
        setProduct(found);
        setActiveImgIdx(0);
        if (found) {
          setSelectedColor(found.available_colors[0] ?? '');
          setSelectedSize(found.available_sizes[0] ?? '');
          const revs = await api.getReviews(found.id);
          if (mounted) setReviews(revs);
        }
        setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [slug, products]);

  const deliveryWindow = useMemo(() => {
    if (!product) return '';
    const min = new Date();
    min.setDate(min.getDate() + product.delivery_days_min);
    const max = new Date();
    max.setDate(max.getDate() + product.delivery_days_max);
    const fmt = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    return `${fmt(min)} – ${fmt(max)}`;
  }, [product]);

  if (loading) {
    return (
      <div className="pt-32 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="aspect-square rounded-3xl bg-white/70 animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 w-1/2 bg-white/70 rounded animate-pulse" />
            <div className="h-12 w-3/4 bg-white/70 rounded animate-pulse" />
            <div className="h-32 w-full bg-white/70 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pt-36 pb-24 text-center px-4">
        <h1 className="font-serif text-4xl text-[#30251F]">Piece Not Found</h1>
        <p className="text-sm text-[#887D73] mt-3 mb-6">
          This resin creation may have been archived or moved.
        </p>
        <Link
          to="/shop"
          className="px-6 py-3 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-widest"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const isWishlisted = wishlistIds.includes(product.id);
  const currentImg = product.images[activeImgIdx]?.image_url || '/images/cat-gifts.jpg';
  const discountPct =
    product.original_price_inr && product.original_price_inr > product.price_inr
      ? Math.round(((product.original_price_inr - product.price_inr) / product.original_price_inr) * 100)
      : 0;

  const relatedProducts = products
    .filter((p) => p.id !== product.id && (p.category_id === product.category_id || p.is_bestseller))
    .slice(0, 3);

  const buildPersonalizationSummary = () => {
    const parts: string[] = [];
    if (personalizationName.trim()) parts.push(`Name/Initials: ${personalizationName.trim()}`);
    if (preferredShade.trim()) parts.push(`Shade: ${preferredShade.trim()}`);
    if (personalizationMsg.trim()) parts.push(`Message: ${personalizationMsg.trim()}`);
    return parts.join(' | ') || undefined;
  };

  const handleAdd = (buyNow = false) => {
    addToCart({
      product,
      quantity,
      selected_color: selectedColor,
      selected_size: selectedSize,
      personalization_text: buildPersonalizationSummary(),
      custom_instructions: specialInstructions.trim() || undefined,
      reference_image_url: referenceImageUrl || undefined,
    });
    if (buyNow) navigate('/checkout');
  };

  const handleReferenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingRef(true);
    try {
      const url = await api.uploadImage(file, 'custom-references', user?.id || 'guest');
      setReferenceImageUrl(url);
    } finally {
      setUploadingRef(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reviewText.trim()) return;
    setReviewSubmitting(true);
    try {
      const created = await api.submitReview({
        product_id: product.id,
        product_name: product.name,
        user_id: user.id,
        customer_name: user.full_name,
        rating: reviewRating,
        review_text: reviewText.trim(),
      });
      setReviews((prev) => [created, ...prev]);
      setReviewText('');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#FAF7F2]">
      <SeoHead
        title={product.name}
        description={product.short_description}
        image={currentImg}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.description,
          image: product.images.map((i) => i.image_url),
          sku: product.sku,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: product.price_inr,
            availability: product.stock_quantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          },
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="text-xs text-[#887D73] mb-8 flex items-center gap-2">
          <Link to="/" className="hover:text-[#30251F]">Home</Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-[#30251F]">Shop</Link>
          {product.category_name && (
            <>
              <span>/</span>
              <Link to={`/shop?category=${product.category_slug}`} className="hover:text-[#30251F]">
                {product.category_name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-[#30251F] font-medium truncate">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left: Gallery + Interactive Image Zoom */}
          <div className="lg:col-span-6 space-y-4">
            <div
              onMouseEnter={() => setZoomActive(true)}
              onMouseLeave={() => setZoomActive(false)}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setZoomPos({
                  x: ((e.clientX - rect.left) / rect.width) * 100,
                  y: ((e.clientY - rect.top) / rect.height) * 100,
                });
              }}
              className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-white border border-[#D9C4A5]/50 shadow-sm cursor-zoom-in"
            >
              <img
                src={currentImg}
                alt={product.name}
                style={
                  zoomActive
                    ? { transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`, transform: 'scale(1.65)' }
                    : undefined
                }
                className="w-full h-full object-cover transition-transform duration-200 ease-out"
              />
              <span className="absolute bottom-4 right-4 px-3 py-1.5 rounded-full bg-[#30251F]/75 backdrop-blur-sm text-[#FAF7F2] text-[11px] inline-flex items-center gap-1.5 pointer-events-none">
                <ZoomIn className="w-3.5 h-3.5" />
                Hover to Zoom
              </span>
            </div>

            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`w-20 h-24 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      activeImgIdx === idx ? 'border-[#B89B72] scale-[1.02]' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img.image_url} alt={img.alt_text} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Details & Personalisation */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs uppercase tracking-[0.2em] text-[#B89B72] font-semibold">
                  {product.category_name}
                </span>
                {reviews.length > 0 && (
                  <a href="#product-reviews" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#30251F]">
                    <Star className="w-4 h-4 fill-[#B89B72] text-[#B89B72]" />
                    <span>
                      {(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)} ({reviews.length}{' '}
                      {reviews.length === 1 ? 'review' : 'reviews'})
                    </span>
                  </a>
                )}
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#30251F] mt-2 leading-tight">
                {product.name}
              </h1>

              <div className="flex items-center gap-3 mt-4">
                <span className="text-2xl sm:text-3xl font-semibold text-[#30251F]">
                  {formatINR(product.price_inr)}
                </span>
                {product.original_price_inr && product.original_price_inr > product.price_inr && (
                  <>
                    <span className="text-lg text-[#887D73] line-through">
                      {formatINR(product.original_price_inr)}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#EBDAD3] text-[#30251F] text-xs font-semibold">
                      Save {discountPct}%
                    </span>
                  </>
                )}
              </div>

              <p className="text-sm sm:text-base text-[#887D73] mt-4 leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Colour Selection */}
            {product.available_colors.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#30251F] font-semibold mb-2.5">
                  Available Colour Palette: <span className="text-[#B89B72]">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.available_colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
                        selectedColor === color
                          ? 'bg-[#30251F] text-[#FAF7F2] border-[#30251F]'
                          : 'bg-white text-[#30251F] border-[#D9C4A5]/70 hover:border-[#B89B72]'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selection */}
            {product.available_sizes.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#30251F] font-semibold mb-2.5">
                  Size / Variant
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.available_sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
                        selectedSize === size
                          ? 'bg-[#30251F] text-[#FAF7F2] border-[#30251F]'
                          : 'bg-white text-[#30251F] border-[#D9C4A5]/70 hover:border-[#B89B72]'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Customisation Panel */}
            {product.is_customizable && (
              <div className="bg-white rounded-2xl p-5 border border-[#D9C4A5]/55 space-y-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#B89B72] font-semibold">
                  <Sparkles className="w-4 h-4" />
                  <span>Personalise Your Piece</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#30251F] font-medium mb-1">
                      Name or Initials
                    </label>
                    <input
                      type="text"
                      value={personalizationName}
                      onChange={(e) => setPersonalizationName(e.target.value)}
                      placeholder="e.g. T & A, Meera"
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#30251F] font-medium mb-1">
                      Preferred Shade Accent
                    </label>
                    <input
                      type="text"
                      value={preferredShade}
                      onChange={(e) => setPreferredShade(e.target.value)}
                      placeholder="e.g. Extra gold leaf, soft blush"
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#30251F] font-medium mb-1">
                    Personalised Message / Date
                  </label>
                  <input
                    type="text"
                    value={personalizationMsg}
                    onChange={(e) => setPersonalizationMsg(e.target.value)}
                    placeholder="e.g. Forever Begins • 14.02.2026"
                    className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#B89B72]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#30251F] font-medium mb-1">
                    Special Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Any placement notes or gift message..."
                    className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#B89B72]"
                  />
                </div>

                {product.allow_reference_upload && (
                  <div>
                    <label className="block text-xs text-[#30251F] font-medium mb-1.5">
                      Upload Reference Photo / Bouquet Image
                    </label>
                    <div className="flex items-center gap-3">
                      <label className="cursor-pointer px-4 py-2 rounded-xl border border-dashed border-[#B89B72] bg-[#FAF7F2] text-xs font-medium inline-flex items-center gap-2 hover:bg-[#F3EDE2]">
                        <ImagePlus className="w-4 h-4 text-[#B89B72]" />
                        <span>{uploadingRef ? 'Uploading...' : 'Attach Image'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingRef}
                          onChange={handleReferenceUpload}
                          className="hidden"
                        />
                      </label>
                      {referenceImageUrl && (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium">
                          <Check className="w-3.5 h-3.5" /> Reference attached
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quantity & Action Buttons */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center border border-[#D9C4A5] rounded-full bg-white px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-2 hover:text-[#B89B72]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-semibold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock_quantity, q + 1))}
                    aria-label="Increase quantity"
                    className="p-2 hover:text-[#B89B72]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock_quantity === 0}
                  onClick={() => handleAdd(false)}
                  className="flex-1 min-w-[180px] py-3.5 px-6 rounded-full bg-[#30251F] hover:bg-[#B89B72] disabled:opacity-50 text-[#FAF7F2] text-xs uppercase tracking-[0.18em] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className="w-12 h-12 rounded-full border border-[#D9C4A5] bg-white flex items-center justify-center hover:border-[#B89B72] transition-colors"
                >
                  <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-[#B89B72] text-[#B89B72]' : 'text-[#30251F]'}`} />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock_quantity === 0}
                onClick={() => handleAdd(true)}
                className="w-full py-3.5 rounded-full bg-[#B89B72] hover:bg-[#D9C4A5] disabled:opacity-50 text-[#30251F] text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
              >
                Buy Now — Express Checkout
              </button>
            </div>

            {/* Delivery Estimate & Handmade Note */}
            <div className="bg-[#F3EDE2] rounded-2xl p-4 space-y-2.5 text-xs text-[#30251F]">
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-[#B89B72] shrink-0" />
                <span>
                  Estimated Delivery: <strong>{deliveryWindow}</strong> ({product.delivery_days_min}–
                  {product.delivery_days_max} studio crafting & dispatch days)
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-[#887D73]">
                <ShieldCheck className="w-4 h-4 text-[#B89B72] shrink-0 mt-0.5" />
                <span>
                  <strong>Handmade Craft Note:</strong> Because every piece is individually hand-poured with real
                  botanicals and organic resin swirls, subtle natural variations make your piece one of a kind.
                </span>
              </div>
            </div>

            {/* Tabs: Specifications / Materials / Care */}
            <div className="border-t border-[#D9C4A5]/50 pt-5">
              <div className="flex gap-6 border-b border-[#D9C4A5]/35 mb-4">
                {(
                  [
                    ['specs', 'Specifications'],
                    ['materials', 'Materials'],
                    ['care', 'Care Instructions'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`pb-2.5 text-xs uppercase tracking-[0.14em] font-semibold border-b-2 transition-colors ${
                      activeTab === key
                        ? 'border-[#30251F] text-[#30251F]'
                        : 'border-transparent text-[#887D73] hover:text-[#30251F]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {activeTab === 'specs' && (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {Object.entries(product.specifications).map(([k, v]) => (
                    <div key={k} className="bg-white rounded-xl p-3 border border-[#D9C4A5]/35">
                      <dt className="text-[#887D73] uppercase tracking-wider text-[10px]">{k}</dt>
                      <dd className="text-[#30251F] font-medium mt-0.5">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {activeTab === 'materials' && (
                <p className="text-sm text-[#887D73] leading-relaxed">{product.materials}</p>
              )}
              {activeTab === 'care' && (
                <p className="text-sm text-[#887D73] leading-relaxed">{product.care_instructions}</p>
              )}
            </div>
          </div>
        </div>

        {/* Customer Reviews */}
        <section id="product-reviews" className="mt-20 pt-14 border-t border-[#D9C4A5]/45">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-4">
              <h2 className="font-serif text-3xl text-[#30251F]">Customer Reviews</h2>
              <p className="text-sm text-[#887D73]">
                {reviews.length > 0
                  ? `${reviews.length} shared studio ${reviews.length === 1 ? 'experience' : 'experiences'} for this piece.`
                  : 'No reviews yet for this piece. Share your thoughts after receiving your creation!'}
              </p>

              {user ? (
                <form onSubmit={handleReviewSubmit} className="bg-white p-5 rounded-2xl border border-[#D9C4A5]/45 space-y-3">
                  <p className="text-xs uppercase tracking-wider font-semibold text-[#30251F]">
                    Write a Review
                  </p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setReviewRating(n)}
                        aria-label={`Rate ${n} stars`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            n <= reviewRating ? 'fill-[#B89B72] text-[#B89B72]' : 'text-[#D9C4A5]/50'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share how your piece looks & feels..."
                    className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/60 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#B89B72]"
                  />
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="px-5 py-2.5 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold"
                  >
                    {reviewSubmitting ? 'Posting...' : 'Post Review'}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-[#887D73]">
                  <Link to="/account" className="text-[#B89B72] underline font-medium">
                    Sign in to your account
                  </Link>{' '}
                  to leave a verified review.
                </p>
              )}
            </div>

            <div className="lg:col-span-8 space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white rounded-2xl p-6 border border-[#D9C4A5]/40">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < rev.rating ? 'fill-[#B89B72] text-[#B89B72]' : 'text-[#D9C4A5]/40'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#F3EDE2] text-[#887D73]">
                      {rev.is_sample ? 'Sample Review' : 'Verified Buyer'}
                    </span>
                  </div>
                  <p className="text-sm text-[#30251F] leading-relaxed">{rev.review_text}</p>
                  <p className="text-xs text-[#887D73] mt-3 font-medium">
                    — {rev.customer_name} •{' '}
                    {new Date(rev.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#D9C4A5]/45">
            <h2 className="font-serif text-3xl text-[#30251F] mb-8">You May Also Cherish</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
