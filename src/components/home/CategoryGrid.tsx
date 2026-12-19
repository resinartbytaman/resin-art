import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const CategoryGrid: React.FC = () => {
  const { categories } = useStore();

  return (
    <section className="py-20 sm:py-24 bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold mb-2">
              Curated Categories
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#30251F]">
              Shop by Category
            </h2>
          </div>
          <p className="text-sm text-[#887D73] max-w-md leading-relaxed">
            From pocket-sized botanical keepsakes to sculptural home accents, each piece is cast in
            crystal-clear resin and finished by hand.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.45, delay: idx * 0.04 }}
            >
              <Link
                to={`/shop?category=${cat.slug}`}
                className="group block relative rounded-2xl overflow-hidden bg-white border border-[#D9C4A5]/35 shadow-[0_8px_28px_-18px_rgba(48,37,31,0.22)] hover:-translate-y-1 transition-all duration-300"
              >
                <div className="aspect-[4/5] overflow-hidden bg-[#F3EDE2] relative">
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#30251F]/80 via-[#30251F]/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-[#FAF7F2]">
                    <h3 className="font-serif text-2xl font-medium leading-tight">{cat.name}</h3>
                    <p className="text-xs text-[#FAF7F2]/80 mt-1.5 line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#D9C4A5] font-semibold group-hover:gap-2.5 transition-all">
                      Explore
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
