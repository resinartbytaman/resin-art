import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { InstagramIcon } from '../components/common/SocialIcons';
import { SeoHead } from '../components/common/SeoHead';
import { useStore } from '../context/StoreContext';
import { FAQS } from '../data/seedData';
import { api } from '../services/api';

export const ContactPage: React.FC = () => {
  const { settings } = useStore();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.submitContactMessage(form);
      setSent(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#FAF7F2] min-h-screen">
      <SeoHead
        title="Contact Us & FAQs"
        description="Reach Resin Art By TAMAN via WhatsApp, email, or studio contact form. Read FAQs on customisation timelines, tracking, and care."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold mb-2">
            We're Here For You
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#30251F]">
            Connect With Our Studio
          </h1>
          <p className="text-sm text-[#887D73] mt-3">
            Have a question about an order, custom colour matching, or bulk wedding favours? Reach out anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-20">
          {/* Contact Details Card */}
          <div className="lg:col-span-5 bg-[#30251F] text-[#FAF7F2] rounded-3xl p-8 sm:p-10 space-y-6">
            <h2 className="font-serif text-3xl text-[#D9C4A5]">Studio Concierge</h2>
            <p className="text-sm text-[#FAF7F2]/80 leading-relaxed">
              Our artisans respond to all enquiries within 24 hours, Monday through Saturday (10 AM – 7 PM IST).
            </p>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#B89B72] mt-1 shrink-0" />
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#D9C4A5]">WhatsApp & Phone</p>
                  <p>{settings.whatsapp_number}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#B89B72] mt-1 shrink-0" />
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#D9C4A5]">Business Email</p>
                  <a href={`mailto:${settings.support_email}`} className="hover:underline">
                    {settings.support_email}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#B89B72] mt-1 shrink-0" />
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#D9C4A5]">Studio Location</p>
                  <p>{settings.studio_address}</p>
                </div>
              </div>
            </div>

            <div className="pt-4 flex flex-wrap gap-3">
              <a
                href={`https://wa.me/${settings.whatsapp_number.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="px-6 py-3 rounded-full bg-[#B89B72] hover:bg-[#D9C4A5] text-[#30251F] text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Studio
              </a>
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noreferrer"
                className="px-6 py-3 rounded-full border border-[#FAF7F2]/30 hover:border-[#D9C4A5] text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <InstagramIcon className="w-4 h-4" />
                Instagram
              </a>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-8 sm:p-10 border border-[#D9C4A5]/50 shadow-sm">
            {sent ? (
              <div className="py-12 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
                <h3 className="font-serif text-3xl text-[#30251F]">Message Received</h3>
                <p className="text-sm text-[#887D73] max-w-md mx-auto">
                  Thank you for writing to us. Our studio team will reply to your email shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-6 py-2.5 rounded-full border border-[#D9C4A5] text-xs uppercase tracking-wider font-semibold"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="font-serif text-3xl text-[#30251F] mb-2">Send a Message</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your Name *"
                    className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                  />
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Email Address *"
                    className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Phone / WhatsApp (Optional)"
                    className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                  />
                  <input
                    type="text"
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Subject *"
                    className="bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                  />
                </div>
                <textarea
                  rows={4}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us how we can help..."
                  className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B89B72]"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="px-8 py-3.5 rounded-full bg-[#30251F] hover:bg-[#B89B72] text-[#FAF7F2] text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
                >
                  {sending ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* FAQs */}
        <section id="faqs" className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold mb-2">
              Frequently Asked Questions
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#30251F]">
              Everything You Should Know
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.question}
                  className="bg-white rounded-2xl border border-[#D9C4A5]/45 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4"
                  >
                    <span className="font-serif text-xl text-[#30251F] font-medium">{faq.question}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#B89B72] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-[#887D73] leading-relaxed border-t border-[#D9C4A5]/25 pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
