import React, { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { SeoHead } from '../components/common/SeoHead';
import { ProductCard } from '../components/product/ProductCard';
import { useStore } from '../context/StoreContext';

export const ShopPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, products, loadingCatalog } = useStore();

  const activeCategory = searchParams.get('category') || 'all';
  const initialQuery = searchParams.get('q') || '';
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'newest'>('featured');
  const [filterTag, setFilterTag] = useState<'all' | 'bestseller' | 'new'>('all');

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (activeCategory !== 'all') {
      list = list.filter((p) => p.category_slug === activeCategory);
    }
    if (filterTag === 'bestseller') list = list.filter((p) => p.is_bestseller);
    if (filterTag === 'new') list = list.filter((p) => p.is_new_arrival);
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.short_description.toLowerCase().includes(q) ||
          (p.category_name ?? '').toLowerCase().includes(q)
      );
    }
    if (sortBy === 'price-asc') list.sort((a, b) => a.price_inr - b.price_inr);
    if (sortBy === 'price-desc') list.sort((a, b) => b.price_inr - a.price_inr);
    if (sortBy === 'newest') list.sort((a, b) => Number(b.is_new_arrival) - Number(a.is_new_arrival));
    return list;
  }, [products, activeCategory, filterTag, searchTerm, sortBy]);

  const setCategory = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  };

  return (
    <div className="pt-28 pb-24 bg-[#FAF7F2] min-h-screen">
      <SeoHead
        title="Shop Handcrafted Resin Creations"
        description="Browse personalised resin keychains, pressed-flower bookmarks, ocean wave coasters, trays, wall clocks, and custom photo frames."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold mb-2">
            Artisan Catalogue
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#30251F]">
            Explore Our Creations
          </h1>
          <p className="text-sm text-[#887D73] mt-3">
            Thoughtfully hand-poured pieces crafted to hold your most treasured memories.
          </p>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-8">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`px-4 py-2 rounded-full text-xs uppercase tracking-wider font-medium transition-colors ${
              activeCategory === 'all'
                ? 'bg-[#30251F] text-[#FAF7F2]'
                : 'bg-white border border-[#D9C4A5]/60 text-[#30251F] hover:border-[#B89B72]'
            }`}
          >
            All Creations
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={`px-4 py-2 rounded-full text-xs uppercase tracking-wider font-medium transition-colors ${
                activeCategory === cat.slug
                  ? 'bg-[#30251F] text-[#FAF7F2]'
                  : 'bg-white border border-[#D9C4A5]/60 text-[#30251F] hover:border-[#B89B72]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Filter / Search Toolbar */}
        <div className="bg-white rounded-2xl p-4 border border-[#D9C4A5]/45 shadow-sm mb-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#887D73] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products, florals, ocean art..."
              className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/60 rounded-full pl-10 pr-9 py-2 text-sm focus:outline-none focus:border-[#B89B72]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#887D73]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 bg-[#FAF7F2] p-1 rounded-full border border-[#D9C4A5]/50">
              {(['all', 'bestseller', 'new'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterTag(t)}
                  className={`px-3 py-1 rounded-full text-xs capitalize transition-colors ${
                    filterTag === t ? 'bg-[#30251F] text-[#FAF7F2]' : 'text-[#887D73] hover:text-[#30251F]'
                  }`}
                >
                  {t === 'all' ? 'All' : t === 'bestseller' ? 'Bestsellers' : 'New Arrivals'}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-2 text-xs text-[#887D73]">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-[#FAF7F2] border border-[#D9C4A5]/60 rounded-full px-3.5 py-2 text-xs text-[#30251F] focus:outline-none"
              >
                <option value="featured">Curated Order</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">Newest Releases</option>
              </select>
            </div>
          </div>
        </div>

        {/* Grid */}
        {loadingCatalog ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-[460px] rounded-2xl bg-white/70 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#D9C4A5]/45 max-w-xl mx-auto">
            <Sparkles className="w-8 h-8 text-[#B89B72] mx-auto mb-3" />
            <h2 className="font-serif text-2xl text-[#30251F]">No matching pieces found</h2>
            <p className="text-sm text-[#887D73] mt-2 mb-6">
              Try clearing your filters or tell us what you envision in our Custom Order Studio.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setFilterTag('all');
                  setSearchTerm('');
                }}
                className="px-6 py-2.5 rounded-full border border-[#30251F] text-xs uppercase tracking-wider font-semibold"
              >
                Reset Filters
              </button>
              <Link
                to="/custom-orders"
                className="px-6 py-2.5 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-wider font-semibold"
              >
                Custom Order Studio
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
