import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUp, Check, Lock, Mail, MapPin, Phone, ShieldCheck, X } from 'lucide-react';
import { InstagramIcon } from '../common/SocialIcons';
import { BRAND } from '../../config/brand';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { api } from '../../services/api';
import { BrandLogo } from './BrandLogo';

const CURRENT_YEAR = new Date().getFullYear();

export const Footer: React.FC = () => {
  const navigate = useNavigate();
  const { isAdmin, signInAdminWithPassword } = useAuth();
  const { settings } = useStore();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState('');

  // Admin password modal state
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState(settings.support_email || BRAND.defaultEmail);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminErr, setAdminErr] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    try {
      await api.subscribeNewsletter(email);
      setSubscribed(true);
      setEmail('');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAdminButtonClick = () => {
    if (isAdmin) {
      navigate('/admin');
      return;
    }
    setAdminErr('');
    setAdminPassword('');
    setAdminEmail(settings.support_email || BRAND.defaultEmail);
    setAdminModalOpen(true);
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminErr('');
    setAdminBusy(true);
    try {
      await signInAdminWithPassword(adminPassword, adminEmail);
      setAdminModalOpen(false);
      setAdminPassword('');
      navigate('/admin');
    } catch (err) {
      setAdminErr((err as Error).message);
    } finally {
      setAdminBusy(false);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <footer className="bg-[#30251F] text-[#FAF7F2] pt-20 pb-10 border-t border-[#B89B72]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 pb-14 border-b border-[#FAF7F2]/12">
            {/* Column 1: Brand */}
            <div className="space-y-5">
              <BrandLogo inverted />
              <p className="font-serif italic text-xl text-[#D9C4A5]">{settings.tagline || BRAND.tagline}</p>
              <p className="text-sm text-[#FAF7F2]/75 leading-relaxed">
                Handcrafted resin art, personalised keepsakes, and heirloom floral preservation made in small
                batches across India.
              </p>
              <div className="space-y-2.5 text-xs text-[#FAF7F2]/80 pt-1">
                <p className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#B89B72] shrink-0 mt-0.5" />
                  <span>{settings.studio_address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#B89B72] shrink-0" />
                  <a href={`mailto:${settings.support_email}`} className="hover:text-[#D9C4A5]">
                    {settings.support_email}
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#B89B72] shrink-0" />
                  <a href={`tel:${settings.whatsapp_number.replace(/[^+\d]/g, '')}`} className="hover:text-[#D9C4A5]">
                    {settings.whatsapp_number}
                  </a>
                </p>
              </div>
            </div>

            {/* Column 2: Explore */}
            <div>
              <h3 className="text-xs uppercase tracking-[0.2em] text-[#D9C4A5] font-semibold mb-5">Explore</h3>
              <ul className="space-y-3 text-sm text-[#FAF7F2]/80">
                <li><Link to="/" className="hover:text-[#D9C4A5] transition-colors">Home</Link></li>
                <li><Link to="/shop" className="hover:text-[#D9C4A5] transition-colors">Shop All Pieces</Link></li>
                <li><Link to="/collections" className="hover:text-[#D9C4A5] transition-colors">Collections</Link></li>
                <li><Link to="/custom-orders" className="hover:text-[#D9C4A5] transition-colors">Custom Order Studio</Link></li>
                <li><Link to="/about" className="hover:text-[#D9C4A5] transition-colors">About Us</Link></li>
                <li><Link to="/track-order" className="hover:text-[#D9C4A5] transition-colors">Track Your Order</Link></li>
              </ul>
            </div>

            {/* Column 3: Customer Support */}
            <div>
              <h3 className="text-xs uppercase tracking-[0.2em] text-[#D9C4A5] font-semibold mb-5">
                Customer Support
              </h3>
              <ul className="space-y-3 text-sm text-[#FAF7F2]/80">
                <li><Link to="/contact" className="hover:text-[#D9C4A5] transition-colors">Contact Us</Link></li>
                <li><Link to="/contact#faqs" className="hover:text-[#D9C4A5] transition-colors">FAQs</Link></li>
                <li><Link to="/policy/shipping" className="hover:text-[#D9C4A5] transition-colors">Shipping Policy</Link></li>
                <li><Link to="/policy/returns" className="hover:text-[#D9C4A5] transition-colors">Return & Replacement Policy</Link></li>
                <li><Link to="/policy/privacy" className="hover:text-[#D9C4A5] transition-colors">Privacy Policy</Link></li>
                <li><Link to="/policy/terms" className="hover:text-[#D9C4A5] transition-colors">Terms of Service</Link></li>
              </ul>
            </div>

            {/* Column 4: Follow Us & Newsletter */}
            <div className="space-y-6">
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] text-[#D9C4A5] font-semibold mb-4">
                  Follow Us
                </h3>
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    className="px-3.5 py-2 rounded-full border border-[#FAF7F2]/20 hover:border-[#B89B72] hover:text-[#D9C4A5] text-xs inline-flex items-center gap-1.5 transition-colors"
                  >
                    <InstagramIcon className="w-3.5 h-3.5" />
                    Instagram
                  </a>
                  <a
                    href="https://pinterest.com"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-full border border-[#FAF7F2]/20 hover:border-[#B89B72] hover:text-[#D9C4A5] text-xs transition-colors"
                  >
                    Pinterest
                  </a>
                  <a
                    href="https://facebook.com"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-full border border-[#FAF7F2]/20 hover:border-[#B89B72] hover:text-[#D9C4A5] text-xs transition-colors"
                  >
                    Facebook
                  </a>
                </div>
              </div>

              <div>
                <h4 className="text-xs uppercase tracking-[0.18em] text-[#FAF7F2] font-medium mb-2">
                  Studio Notes & Early Drops
                </h4>
                <p className="text-xs text-[#FAF7F2]/70 mb-3">
                  Receive limited botanical releases and seasonal gifting privileges.
                </p>
                {subscribed ? (
                  <div className="flex items-center gap-2 text-xs text-[#D9C4A5] bg-[#FAF7F2]/10 rounded-lg px-3 py-2.5">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Welcome to the {BRAND.name} inner circle.</span>
                  </div>
                ) : (
                  <form onSubmit={handleSubscribe} className="flex gap-2">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Your email address"
                      className="flex-1 min-w-0 bg-[#FAF7F2]/10 border border-[#FAF7F2]/20 rounded-lg px-3 py-2 text-xs text-[#FAF7F2] placeholder-[#FAF7F2]/50 focus:outline-none focus:border-[#B89B72]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#B89B72] hover:bg-[#D9C4A5] text-[#30251F] text-xs font-semibold tracking-wider uppercase transition-colors shrink-0"
                    >
                      Join
                    </button>
                  </form>
                )}
                {error && <p className="text-xs text-rose-300 mt-1.5">{error}</p>}
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="pt-8 flex flex-col lg:flex-row items-center justify-between gap-4 text-xs text-[#FAF7F2]/65">
            <p>
              © {CURRENT_YEAR} {BRAND.name}. All rights reserved. Handcrafted in India.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#FAF7F2]/50 mr-1">UPI Payments:</span>
              {['PhonePe', 'Google Pay', 'Paytm', 'BHIM UPI', 'UPI QR'].map((method) => (
                <span
                  key={method}
                  className="px-2.5 py-1 rounded border border-[#FAF7F2]/15 bg-[#FAF7F2]/5 text-[11px] text-[#FAF7F2]/80"
                >
                  {method}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleAdminButtonClick}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#B89B72]/50 bg-[#FAF7F2]/8 hover:bg-[#B89B72] text-[#D9C4A5] hover:text-[#30251F] font-medium transition-colors"
              >
                <Lock className="w-3 h-3" />
                <span>Admin Dashboard</span>
              </button>

              <button
                type="button"
                onClick={scrollToTop}
                aria-label="Back to top"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#FAF7F2]/20 hover:border-[#D9C4A5] text-[#D9C4A5] transition-colors"
              >
                <span>Top</span>
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Password-Protected Admin Access Modal */}
      {adminModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#30251F]/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setAdminModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF7F2] text-[#30251F] rounded-3xl max-w-md w-full p-6 sm:p-8 border border-[#D9C4A5] shadow-2xl space-y-5 relative"
          >
            <button
              type="button"
              onClick={() => setAdminModalOpen(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-[#D9C4A5]/30 text-[#887D73]"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-[#30251F] text-[#D9C4A5] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#B89B72] font-semibold">
                Studio Control Access
              </p>
              <h3 className="font-serif text-3xl text-[#30251F]">Admin Dashboard</h3>
              <p className="text-xs text-[#887D73]">
                Enter your studio administrator password to manage orders, products, enquiries, and landing page
                customisation.
              </p>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-4">
              {isSupabaseConfigured && (
                <div>
                  <label className="block text-xs uppercase tracking-wider font-semibold mb-1.5">
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="resinartbytaman@gmail.com"
                    className="w-full bg-white border border-[#D9C4A5]/80 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs uppercase tracking-wider font-semibold mb-1.5">
                  Admin Password
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full bg-white border border-[#D9C4A5]/80 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                />
              </div>

              {adminErr && <p className="text-xs text-rose-700 font-medium">{adminErr}</p>}

              <button
                type="submit"
                disabled={adminBusy}
                className="w-full py-3.5 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
              >
                {adminBusy ? 'Verifying...' : 'Unlock Admin Studio'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
