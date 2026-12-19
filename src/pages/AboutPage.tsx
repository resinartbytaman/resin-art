import React from 'react';
import { SeoHead } from '../components/common/SeoHead';
import { BrandStorySection } from '../components/home/BrandStorySection';
import { CreationProcessSection } from '../components/home/CreationProcessSection';
import { InstagramGallery } from '../components/home/InstagramGallery';

export const AboutPage: React.FC = () => {
  return (
    <div className="pt-20">
      <SeoHead
        title="About Us — Our Story & Craftsmanship"
        description="Learn the story behind Resin Art By TAMAN, our studio process, archival UV-safe materials, and passion for preserving memories."
      />
      <BrandStorySection />
      <CreationProcessSection />
      <InstagramGallery />
    </div>
  );
};
