import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { subscribeRealtime } from '../../lib/realtime';
import { api } from '../../services/api';
import type { Review } from '../../types';

export const ReviewsSection: React.FC = () => {
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    const load = () => api.getReviews().then((data) => setReviews(data.slice(0, 6)));
    load();
    return subscribeRealtime(['reviews'], load);
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className="py-20 sm:py-24 bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold mb-2">
            Collector Stories
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#30251F]">
            Words From Warm Homes
          </h2>
          <p className="text-sm text-[#887D73] mt-3">
            Genuine customer reflections and clearly labelled studio sample showcases.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="bg-white rounded-2xl p-6 border border-[#D9C4A5]/45 shadow-[0_10px_30px_-20px_rgba(48,37,31,0.2)] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < rev.rating ? 'fill-[#B89B72] text-[#B89B72]' : 'text-[#D9C4A5]/40'
                        }`}
                      />
                    ))}
                  </div>
                  <span
                    className={`text-[10px] uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-full font-medium ${
                      rev.is_sample
                        ? 'bg-[#F3EDE2] text-[#887D73]'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {rev.is_sample ? 'Sample Review' : 'Verified Purchase'}
                  </span>
                </div>

                <p className="text-sm text-[#30251F] leading-relaxed italic font-serif text-lg">
                  “{rev.review_text}”
                </p>

                {rev.review_images && rev.review_images.length > 0 && (
                  <div className="mt-4 flex gap-2">
                    {rev.review_images.map((img, i) => (
                      <img
                        key={i}
                        src={img}
                        alt={`${rev.customer_name} review`}
                        loading="lazy"
                        className="w-16 h-16 rounded-xl object-cover border border-[#D9C4A5]/40"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-[#D9C4A5]/30 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-[#30251F]">{rev.customer_name}</p>
                  {rev.product_name && <p className="text-[#887D73] mt-0.5">{rev.product_name}</p>}
                </div>
                <time className="text-[#887D73]">
                  {new Date(rev.created_at).toLocaleDateString('en-IN', {
                    month: 'short',
                    year: 'numeric',
                  })}
                </time>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
