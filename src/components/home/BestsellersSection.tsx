import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../product/ProductCard';

export const BestsellersSection: React.FC = () => {
  const { products, loadingCatalog } = useStore();
  const bestsellers = products.filter((p) => p.is_bestseller).slice(0, 6);

  return (
    <section className="py-20 sm:py-24 bg-[#F3EDE2]/65 border-y border-[#D9C4A5]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold mb-2">
              Studio Favourites
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#30251F]">
              Cherished Bestsellers
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#30251F] text-xs uppercase tracking-[0.16em] font-semibold text-[#30251F] hover:bg-[#30251F] hover:text-[#FAF7F2] transition-colors self-start md:self-auto"
          >
            <span>View All Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingCatalog ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-[460px] rounded-2xl bg-white/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {bestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
