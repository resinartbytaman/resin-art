import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Menu, Search, ShoppingBag, ShieldCheck, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../config/brand';
import { BrandLogo } from './BrandLogo';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Collections', to: '/collections' },
  { label: 'Custom Orders', to: '/custom-orders' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export const Navbar: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { cartCount, wishlistIds, setCartOpen, isSearchOpen, setSearchOpen, products } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isHome = pathname === '/';
  const transparent = isHome && !scrolled && !mobileOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const matchingProducts = searchQuery.trim()
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (p.category_name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.short_description.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .slice(0, 5)
    : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          transparent
            ? 'bg-gradient-to-b from-[#30251F]/55 via-[#30251F]/20 to-transparent text-[#FAF7F2]'
            : 'bg-[#FAF7F2]/95 backdrop-blur-md text-[#30251F] border-b border-[#D9C4A5]/40 shadow-[0_6px_24px_-16px_rgba(48,37,31,0.22)]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          {/* Mobile menu toggle + Left Logo */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-1.5 sm:p-2 rounded-full hover:bg-black/5 transition-colors shrink-0"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link to="/" aria-label="Resin Art By TAMAN Home" className="min-w-0">
              <BrandLogo inverted={transparent} compact />
            </Link>
          </div>

          {/* Center Navigation */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative py-1.5 text-[13px] tracking-[0.12em] uppercase font-medium transition-colors ${
                    transparent
                      ? isActive
                        ? 'text-white'
                        : 'text-white/85 hover:text-white'
                      : isActive
                        ? 'text-[#30251F]'
                        : 'text-[#887D73] hover:text-[#30251F]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-underline"
                        className={`absolute left-0 right-0 -bottom-0.5 h-[1.5px] ${
                          transparent ? 'bg-[#D9C4A5]' : 'bg-[#B89B72]'
                        }`}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right Utility Icons */}
          <div className="flex items-center gap-1 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search creations"
              className="p-2 rounded-full hover:bg-[#B89B72]/15 transition-colors"
            >
              <Search className="w-[19px] h-[19px]" />
            </button>

            {isAdmin && (
              <Link
                to="/admin"
                title="Admin Dashboard"
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium tracking-wide border transition-colors ${
                  transparent
                    ? 'border-[#D9C4A5]/60 text-[#FAF7F2] hover:bg-white/10'
                    : 'border-[#B89B72]/50 text-[#30251F] bg-[#F3EDE2] hover:bg-[#D9C4A5]/30'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#B89B72]" />
                Studio Admin
              </Link>
            )}

            <Link
              to="/account"
              aria-label={user ? 'My Account' : 'Sign In'}
              className="p-2 rounded-full hover:bg-[#B89B72]/15 transition-colors relative"
            >
              <User className="w-[19px] h-[19px]" />
              {user && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#B89B72]" />
              )}
            </Link>

            <Link
              to="/account?tab=wishlist"
              aria-label="Wishlist"
              className="p-2 rounded-full hover:bg-[#B89B72]/15 transition-colors relative"
            >
              <Heart className="w-[19px] h-[19px]" />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#B89B72] text-white text-[10px] font-semibold flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Shopping bag"
              className="p-2 rounded-full hover:bg-[#B89B72]/15 transition-colors relative"
            >
              <ShoppingBag className="w-[19px] h-[19px]" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#30251F] text-[#FAF7F2] text-[10px] font-semibold flex items-center justify-center border border-[#FAF7F2]">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-[#FAF7F2] text-[#30251F] border-t border-[#D9C4A5]/40 overflow-hidden"
            >
              <div className="px-6 py-6 flex flex-col gap-3">
                {NAV_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `py-2 text-sm uppercase tracking-[0.15em] border-b border-[#D9C4A5]/25 ${
                        isActive ? 'text-[#30251F] font-semibold' : 'text-[#887D73]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    to="/track-order"
                    className="text-xs uppercase tracking-[0.14em] text-[#B89B72] font-semibold"
                  >
                    Track Order
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="text-xs uppercase tracking-[0.14em] text-[#30251F] font-semibold"
                    >
                      Admin Studio →
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Global Search Overlay */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#30251F]/50 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#FAF7F2] rounded-2xl shadow-2xl border border-[#D9C4A5]/60 p-6"
            >
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 border-b border-[#D9C4A5]/60 pb-3">
                <Search className="w-5 h-5 text-[#B89B72]" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search coasters, varmala frames, floral keychains, trays..."
                  className="flex-1 bg-transparent text-[#30251F] placeholder-[#887D73] focus:outline-none text-base"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="p-1.5 rounded-full hover:bg-[#D9C4A5]/30 text-[#887D73]"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>

              {matchingProducts.length > 0 ? (
                <div className="mt-4 divide-y divide-[#D9C4A5]/30">
                  {matchingProducts.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-4 py-3 hover:bg-white/70 px-2 rounded-lg transition-colors"
                    >
                      <img
                        src={p.images[0]?.image_url || '/images/cat-gifts.jpg'}
                        alt={p.name}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-serif text-lg font-medium text-[#30251F] truncate">{p.name}</p>
                        <p className="text-xs text-[#887D73]">{p.category_name}</p>
                      </div>
                      <span className="text-sm font-semibold text-[#30251F]">{formatINR(p.price_inr)}</span>
                    </Link>
                  ))}
                </div>
              ) : searchQuery.trim() ? (
                <p className="text-sm text-[#887D73] py-6 text-center">
                  No pieces matched "{searchQuery}". Try{' '}
                  <Link
                    to="/custom-orders"
                    onClick={() => setSearchOpen(false)}
                    className="text-[#B89B72] underline"
                  >
                    Commissioning a Custom Piece
                  </Link>
                  .
                </p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  {['Floral Keychain', 'Bookmark', 'Coasters', 'Photo Frame', 'Serving Tray', 'Wall Clock'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSearchQuery(tag)}
                      className="px-3 py-1.5 rounded-full text-xs bg-white border border-[#D9C4A5]/60 text-[#30251F] hover:border-[#B89B72]"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
