import React from 'react';
import { Play } from 'lucide-react';
import { InstagramIcon } from '../common/SocialIcons';
import { INSTAGRAM_POSTS } from '../../data/seedData';
import { useStore } from '../../context/StoreContext';

export const InstagramGallery: React.FC = () => {
  const { settings } = useStore();

  return (
    <section className="py-20 sm:py-24 bg-[#F3EDE2]/60 border-t border-[#D9C4A5]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold mb-2">
              @resinartbytaman
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#30251F]">
              Inside the Resin Studio
            </h2>
          </div>
          <a
            href={settings.instagram_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-[0.16em] font-semibold transition-colors self-start md:self-auto"
          >
            <InstagramIcon className="w-4 h-4" />
            <span>Follow Our Creative Journey</span>
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {INSTAGRAM_POSTS.map((post) => {
            const isReel = post.type.includes('Reel') || post.type.includes('Pouring');
            return (
              <a
                key={post.id}
                href={settings.instagram_url}
                target="_blank"
                rel="noreferrer"
                className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-white border border-[#D9C4A5]/40 shadow-sm"
              >
                <img
                  src={post.image}
                  alt={post.caption}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#30251F]/70 backdrop-blur-sm text-[10px] text-[#FAF7F2] inline-flex items-center gap-1">
                  {isReel && <Play className="w-2.5 h-2.5 fill-current" />}
                  <span>{post.type}</span>
                </div>
                <div className="absolute inset-0 bg-[#30251F]/75 opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-4 flex items-end">
                  <p className="text-xs text-[#FAF7F2] leading-relaxed">{post.caption}</p>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
