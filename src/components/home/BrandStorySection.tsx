import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { DEFAULT_LANDING_CONFIG } from '../../data/seedData';
import { useStore } from '../../context/StoreContext';

const PILLARS = [
  {
    icon: Sparkles,
    title: 'Museum-Grade Resin',
    text: 'UV-stabilised, non-yellowing epoxy formulas paired with genuine preserved botanicals and 24k imitation gold foil.',
  },
  {
    icon: HeartHandshake,
    title: 'Thoughtful Personalisation',
    text: 'Every name, date, shade, and floral arrangement is sketched and confirmed with care before pouring.',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Layer Curing',
    text: 'Each creation cures across 5–10 days in dust-free chambers for glass-like depth without bubbles.',
  },
  {
    icon: Award,
    title: 'Heirloom Packaging',
    text: 'Delivered in cushioned keepsake boxes with care cards, ready to gift straight from the studio.',
  },
];

export const BrandStorySection: React.FC = () => {
  const { settings } = useStore();
  const lc = settings.landing_config ?? DEFAULT_LANDING_CONFIG;

  return (
    <section className="py-20 sm:py-28 bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Photography Collage */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 relative"
          >
            <div className="rounded-2xl overflow-hidden shadow-xl border border-[#D9C4A5]/50 aspect-[4/3]">
              <img
                src="/images/studio-craft.jpg"
                alt="Artisan pouring clear epoxy resin over dried roses in our studio"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="hidden sm:block absolute -bottom-8 -right-6 w-52 rounded-2xl overflow-hidden shadow-2xl border-4 border-[#FAF7F2] aspect-square">
              <img
                src="/images/process-pour.jpg"
                alt="Champagne gold and ivory resin swirl craftsmanship"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>

          {/* Editorial Narrative */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold">
              Our Story & Craftsmanship
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#30251F] leading-tight">
              {lc.story_heading_line1}
              <br />
              <span className="italic text-[#B89B72] font-normal">{lc.story_heading_line2}</span>
            </h2>

            <div className="space-y-4 text-[#887D73] text-sm sm:text-base leading-relaxed">
              <p className="text-[#30251F] font-medium">Every memory deserves to be preserved beautifully.</p>
              <p>
                At <strong className="text-[#30251F] font-semibold">{settings.brand_name || BRAND.name}</strong>, we believe that
                handmade art carries emotions, stories and memories. Through carefully crafted resin creations, we
                transform simple moments into meaningful keepsakes.
              </p>
              <p>
                From personalised gifts to elegant home décor, every creation is designed with patience,
                creativity and attention to detail.
              </p>
              <p className="font-serif italic text-xl text-[#30251F]">{lc.story_quote}</p>
            </div>

            <div className="pt-2">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-[0.16em] font-semibold transition-colors"
              >
                Read Our Studio Story
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Why Choose Us Pillars */}
        <div className="mt-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-2xl p-6 border border-[#D9C4A5]/40 shadow-[0_6px_24px_-16px_rgba(48,37,31,0.16)]"
              >
                <div className="w-11 h-11 rounded-full bg-[#F3EDE2] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-[#B89B72]" />
                </div>
                <h3 className="font-serif text-xl font-medium text-[#30251F]">{item.title}</h3>
                <p className="text-xs text-[#887D73] mt-2 leading-relaxed">{item.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
