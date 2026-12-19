import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { DEFAULT_LANDING_CONFIG } from '../../data/seedData';
import { useStore } from '../../context/StoreContext';

export const HeroSection: React.FC = () => {
  const { settings } = useStore();
  const lc = settings.landing_config ?? DEFAULT_LANDING_CONFIG;

  return (
    <section className="relative min-h-screen min-h-[100dvh] w-full flex flex-col justify-between overflow-hidden bg-[#30251F]">
      {/* Optional Announcement Ribbon */}
      {lc.announcement_enabled && lc.announcement_text ? (
        <div className="relative z-20 mt-16 sm:mt-20 bg-[#B89B72] text-[#30251F] text-center py-2 px-4 text-[11px] sm:text-xs uppercase tracking-[0.16em] font-semibold">
          {lc.announcement_text}
        </div>
      ) : (
        <div aria-hidden="true" className="h-16 sm:h-20 shrink-0" />
      )}

      {/* Full-Bleed Background Editorial Photograph */}
      <div className="absolute inset-0">
        <img
          src={lc.hero_image_url || '/images/hero-editorial.jpg'}
          alt="Handcrafted epoxy resin serving tray, pressed-flower bookmarks, and coasters by Resin Art By TAMAN"
          className="w-full h-full object-cover object-center scale-[1.01]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#30251F]/88 via-[#30251F]/60 to-[#30251F]/28" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#30251F]/70 via-transparent to-[#30251F]/35" />
      </div>

      {/* Subtle floating decorative champagne gold accents */}
      <motion.div
        animate={{ y: [0, -12, 0], opacity: [0.35, 0.6, 0.35] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
        className="hidden lg:block absolute top-28 right-16 w-40 h-40 rounded-full border border-[#D9C4A5]/35 pointer-events-none"
      />
      <motion.div
        animate={{ y: [0, 10, 0], opacity: [0.25, 0.5, 0.25] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        aria-hidden="true"
        className="hidden lg:block absolute bottom-20 right-28 w-24 h-24 rounded-full border border-[#B89B72]/40 pointer-events-none"
      />

      {/* Centered Editorial Content fitting desktop & mobile viewports */}
      <div className="relative z-10 flex-1 flex items-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="max-w-2xl w-full"
        >
          <h1 className="font-serif text-[36px] sm:text-5xl lg:text-[64px] font-medium text-[#FAF7F2] leading-[1.08] tracking-[-0.01em]">
            {lc.hero_title_line1}
            <br />
            <span className="italic text-[#D9C4A5] font-normal">{lc.hero_title_line2}</span>
          </h1>

          <p className="mt-4 sm:mt-6 text-sm sm:text-lg text-[#FAF7F2]/85 leading-relaxed max-w-xl font-light">
            {lc.hero_subtext}
          </p>

          <div className="mt-7 sm:mt-9 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
            <Link
              to="/shop"
              className="px-7 sm:px-8 py-3.5 sm:py-4 rounded-full bg-[#B89B72] hover:bg-[#D9C4A5] text-[#30251F] text-xs uppercase tracking-[0.18em] font-semibold inline-flex items-center justify-center gap-2.5 shadow-lg transition-all duration-300 hover:-translate-y-0.5"
            >
              <span>{lc.hero_primary_cta}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/custom-orders"
              className="px-7 sm:px-8 py-3.5 sm:py-4 rounded-full bg-[#FAF7F2]/10 hover:bg-[#FAF7F2] text-[#FAF7F2] hover:text-[#30251F] border border-[#FAF7F2]/45 backdrop-blur-sm text-xs uppercase tracking-[0.18em] font-semibold inline-flex items-center justify-center gap-2 transition-all duration-300"
            >
              <span>{lc.hero_secondary_cta}</span>
            </Link>
          </div>

          <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-[#FAF7F2]/15 grid grid-cols-3 gap-3 sm:gap-6 max-w-lg text-[#FAF7F2]/85">
            <div>
              <p className="font-serif text-xl sm:text-3xl text-[#D9C4A5]">100%</p>
              <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] mt-0.5 sm:mt-1">
                Hand-Poured
              </p>
            </div>
            <div>
              <p className="font-serif text-xl sm:text-3xl text-[#D9C4A5]">UV Safe</p>
              <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] mt-0.5 sm:mt-1">
                Archival Resin
              </p>
            </div>
            <div>
              <p className="font-serif text-xl sm:text-3xl text-[#D9C4A5]">Pan-India</p>
              <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] mt-0.5 sm:mt-1">
                Insured Delivery
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Subtle bottom breathing bar */}
      <div aria-hidden="true" className="relative z-10 h-4 sm:h-6 shrink-0" />
    </section>
  );
};
