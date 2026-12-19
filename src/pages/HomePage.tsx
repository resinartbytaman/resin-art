import React from 'react';
import { SeoHead } from '../components/common/SeoHead';
import { BestsellersSection } from '../components/home/BestsellersSection';
import { BrandStorySection } from '../components/home/BrandStorySection';
import { CategoryGrid } from '../components/home/CategoryGrid';
import { CreationProcessSection } from '../components/home/CreationProcessSection';
import { CustomStudioSection } from '../components/home/CustomStudioSection';
import { HeroSection } from '../components/home/HeroSection';
import { InstagramGallery } from '../components/home/InstagramGallery';
import { ReviewsSection } from '../components/home/ReviewsSection';
import { BRAND } from '../config/brand';
import { useStore } from '../context/StoreContext';
import { DEFAULT_LANDING_CONFIG } from '../data/seedData';

export const HomePage: React.FC = () => {
  const { settings } = useStore();
  const lc = settings.landing_config ?? DEFAULT_LANDING_CONFIG;

  return (
    <>
      <SeoHead
        title="Handcrafted Luxury Resin Art"
        description={lc.hero_subtext || BRAND.heroSubtext}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Store',
          name: settings.brand_name || BRAND.name,
          description: lc.hero_subtext || BRAND.heroSubtext,
          slogan: settings.tagline || BRAND.tagline,
          priceRange: '₹199 - ₹10000',
        }}
      />
      <HeroSection />
      {lc.show_categories && <CategoryGrid />}
      {lc.show_bestsellers && <BestsellersSection />}
      {lc.show_story && <BrandStorySection />}
      {lc.show_process && <CreationProcessSection />}
      {lc.show_custom_studio && <CustomStudioSection />}
      {lc.show_reviews && <ReviewsSection />}
      {lc.show_instagram && <InstagramGallery />}
    </>
  );
};
