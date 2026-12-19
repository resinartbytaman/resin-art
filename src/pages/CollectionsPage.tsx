import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SeoHead } from '../components/common/SeoHead';

const CURATED_COLLECTIONS = [
  {
    title: 'Wedding & Varmala Preservation',
    subtitle: 'Forever Keepsakes',
    description:
      'Preserve your wedding varmala blooms, bridal bouquet petals, and sacred vows inside crystal-clear deep-cast resin blocks and frames.',
    image: '/images/cat-frames.jpg',
    link: '/shop?category=photo-frames',
  },
  {
    title: 'Coastal Ocean Wave Series',
    subtitle: 'Serene Table & Home Art',
    description:
      'Translucent turquoise tides, frothy white seafoam lacing, and shimmering sand pigments layered on heirloom trays and gilded coasters.',
    image: '/images/cat-trays.jpg',
    link: '/shop?category=resin-trays',
  },
  {
    title: 'Pressed Botanical Keepsakes',
    subtitle: 'Everyday Poetry',
    description:
      'Real pressed roses, lavender, and wildflowers delicately sealed with 24k gold flakes into bookmarks, initial keychains, and jewellery.',
    image: '/images/cat-keychains.jpg',
    link: '/shop?category=personalised-keychains',
  },
  {
    title: 'Gilded Home & Gifting',
    subtitle: 'Bespoke Milestones',
    description:
      'Housewarming nameplates, silent-sweep geode wall clocks, and curated luxury resin gift boxes wrapped in ivory satin ribbons.',
    image: '/images/prod-nameplate.jpg',
    link: '/shop?category=customised-gifts',
  },
];

export const CollectionsPage: React.FC = () => {
  return (
    <div className="pt-28 pb-24 bg-[#FAF7F2] min-h-screen">
      <SeoHead
        title="Signature Collections"
        description="Explore our curated collections: Wedding Varmala Preservation, Coastal Ocean Series, Botanical Keepsakes, and Gilded Home Decor."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold mb-2">
            Signature Themes
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#30251F]">
            Curated Studio Collections
          </h1>
          <p className="text-sm text-[#887D73] mt-3">
            Every collection captures a distinct mood — from luminous wedding memories to sunlit coastal shores.
          </p>
        </div>

        <div className="space-y-12">
          {CURATED_COLLECTIONS.map((col, idx) => (
            <div
              key={col.title}
              className="bg-white rounded-3xl overflow-hidden border border-[#D9C4A5]/45 shadow-[0_14px_40px_-24px_rgba(48,37,31,0.22)] grid grid-cols-1 lg:grid-cols-2 items-center"
            >
              <div className={`aspect-[4/3] overflow-hidden ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <img
                  src={col.image}
                  alt={col.title}
                  loading="lazy"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                />
              </div>
              <div className="p-8 sm:p-12 space-y-5">
                <p className="text-xs uppercase tracking-[0.2em] text-[#B89B72] font-semibold">
                  {col.subtitle}
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#30251F]">
                  {col.title}
                </h2>
                <p className="text-sm sm:text-base text-[#887D73] leading-relaxed">{col.description}</p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    to={col.link}
                    className="px-7 py-3 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <span>Explore Collection</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/custom-orders"
                    className="px-6 py-3 rounded-full border border-[#D9C4A5] text-xs uppercase tracking-[0.16em] font-medium text-[#30251F] hover:bg-[#FAF7F2]"
                  >
                    Customise This Style
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
