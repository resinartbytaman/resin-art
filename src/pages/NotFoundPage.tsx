import React from 'react';
import { Link } from 'react-router-dom';
import { SeoHead } from '../components/common/SeoHead';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="pt-36 pb-24 bg-[#FAF7F2] min-h-screen flex flex-col items-center justify-center text-center px-4">
      <SeoHead title="Page Not Found" />
      <p className="text-xs uppercase tracking-[0.24em] text-[#B89B72] font-semibold">404</p>
      <h1 className="font-serif text-5xl sm:text-6xl text-[#30251F] mt-2">Lost in the Studio</h1>
      <p className="text-sm text-[#887D73] max-w-md mt-3 mb-8">
        The creation or page you are looking for could not be found. Let us guide you back to our gallery.
      </p>
      <div className="flex gap-3">
        <Link
          to="/"
          className="px-7 py-3 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold"
        >
          Back Home
        </Link>
        <Link
          to="/shop"
          className="px-7 py-3 rounded-full border border-[#D9C4A5] text-xs uppercase tracking-widest font-semibold text-[#30251F]"
        >
          Explore Shop
        </Link>
      </div>
    </div>
  );
};
