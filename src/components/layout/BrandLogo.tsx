import React from 'react';
import { BRAND } from '../../config/brand';

interface BrandLogoProps {
  inverted?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ inverted = false, compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 sm:gap-3 group select-none min-w-0">
      <span
        className={`relative rounded-full overflow-hidden shrink-0 border border-[#B89B72]/80 bg-[#0B0A09] shadow-sm transition-transform duration-500 group-hover:scale-105 ${
          compact ? 'w-9 h-9 sm:w-11 sm:h-11' : 'w-12 h-12'
        }`}
      >
        <img
          src="/images/brand-logo.jpg"
          alt={`${BRAND.name} Logo`}
          className="w-full h-full object-cover scale-105"
        />
      </span>
      <span className="flex flex-col leading-none min-w-0">
        <span
          className={`font-serif uppercase truncate ${
            compact
              ? 'text-xs sm:text-base tracking-[0.1em] sm:tracking-[0.14em]'
              : 'text-base sm:text-lg tracking-[0.14em]'
          } font-semibold ${inverted ? 'text-[#FAF7F2]' : 'text-[#30251F]'}`}
        >
          {BRAND.name}
        </span>
        {!compact && (
          <span
            className={`text-[10px] tracking-[0.22em] uppercase mt-1 ${
              inverted ? 'text-[#D9C4A5]' : 'text-[#887D73]'
            }`}
          >
            Handcrafted Studio
          </span>
        )}
      </span>
    </span>
  );
};
