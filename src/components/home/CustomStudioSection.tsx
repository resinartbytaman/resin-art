import React, { useState } from 'react';
import { CheckCircle2, ImagePlus, MessageCircle, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { DEFAULT_LANDING_CONFIG } from '../../data/seedData';
import { api } from '../../services/api';
import type { CustomRequest } from '../../types';

const BUDGET_RANGES = [
  'Under ₹1,000',
  '₹1,000 – ₹2,500',
  '₹2,500 – ₹5,000',
  '₹5,000 – ₹10,000',
  '₹10,000+ (Bespoke Heirloom / Bulk)',
];

export const CustomStudioSection: React.FC = () => {
  const { user } = useAuth();
  const { categories, settings } = useStore();
  const lc = settings.landing_config ?? DEFAULT_LANDING_CONFIG;

  const [form, setForm] = useState({
    customer_name: user?.full_name || '',
    email: user?.email || '',
    whatsapp_number: user?.phone || '',
    category_name: 'Wedding Varmala Preservation',
    desired_dimensions: '',
    preferred_color: '',
    personalization_details: '',
    budget_range: BUDGET_RANGES[1],
    required_delivery_date: '',
    additional_instructions: '',
  });
  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState<CustomRequest | null>(null);

  const categoryOptions = [
    ...categories.map((c) => c.name),
    'Wedding Varmala Preservation',
    'Resin Nameplate',
    'Bulk Wedding / Corporate Favours',
  ];

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 4 - referenceImages.length);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const urls = await Promise.all(
        files.map((f) => api.uploadImage(f, 'custom-references', user?.id || 'guest'))
      );
      setReferenceImages((prev) => [...prev, ...urls]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.customer_name.trim() || !form.email.trim() || !form.whatsapp_number.trim()) {
      setError('Please enter your name, email address, and WhatsApp number.');
      return;
    }
    if (!form.personalization_details.trim()) {
      setError('Please share your personalisation idea or design inspiration.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await api.submitCustomRequest({
        user_id: user?.id ?? null,
        customer_name: form.customer_name.trim(),
        email: form.email.trim(),
        whatsapp_number: form.whatsapp_number.trim(),
        category_name: form.category_name,
        desired_dimensions: form.desired_dimensions.trim() || undefined,
        preferred_color: form.preferred_color.trim() || undefined,
        personalization_details: form.personalization_details.trim(),
        budget_range: form.budget_range,
        required_delivery_date: form.required_delivery_date || undefined,
        reference_images: referenceImages,
        additional_instructions: form.additional_instructions.trim() || undefined,
      });
      setSubmittedRequest(created);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="custom-studio" className="py-20 sm:py-24 bg-[#F3EDE2]/75 border-y border-[#D9C4A5]/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Intro & Visual */}
          <div className="lg:col-span-5 space-y-6">
            <p className="text-xs uppercase tracking-[0.22em] text-[#B89B72] font-semibold">
              Custom Order Studio
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#30251F] leading-tight">
              {lc.custom_studio_heading_line1}
              <br />
              <span className="italic text-[#B89B72] font-normal">{lc.custom_studio_heading_line2}</span>
            </h2>
            <p className="text-sm sm:text-base text-[#887D73] leading-relaxed">
              {lc.custom_studio_description}
            </p>

            <div className="rounded-2xl overflow-hidden border border-[#D9C4A5]/50 shadow-lg aspect-[4/3]">
              <img
                src="/images/cat-frames.jpg"
                alt="Custom deep-cast floral preservation frame"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#D9C4A5]/40 space-y-2 text-xs text-[#887D73]">
              <p className="font-semibold text-[#30251F] uppercase tracking-wider">What happens next?</p>
              <p>1. You receive a unique Request ID immediately upon submission.</p>
              <p>2. Our lead resin artist reviews your references & prepares a personalised quotation within 24 hours.</p>
              <p>3. You approve the palette mockup before we pour a single drop.</p>
            </div>
          </div>

          {/* Right Form or Confirmation */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-10 border border-[#D9C4A5]/50 shadow-[0_20px_50px_-28px_rgba(48,37,31,0.28)]">
            {submittedRequest ? (
              <div className="py-8 text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#B89B72] font-semibold">
                  Custom Request Received
                </p>
                <h3 className="font-serif text-3xl text-[#30251F]">
                  Thank you, {submittedRequest.customer_name}
                </h3>
                <div className="inline-block bg-[#FAF7F2] border border-[#D9C4A5] rounded-2xl px-6 py-4">
                  <p className="text-xs text-[#887D73] uppercase tracking-wider">Your Unique Request ID</p>
                  <p className="font-serif text-3xl font-semibold text-[#30251F] mt-1">
                    {submittedRequest.request_code}
                  </p>
                </div>
                <p className="text-sm text-[#887D73] max-w-md mx-auto leading-relaxed">
                  Your enquiry has been saved to our studio dashboard. We will message you on WhatsApp (
                  {submittedRequest.whatsapp_number}) and email with your design plan and quotation.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href={`https://wa.me/${settings.whatsapp_number.replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Hi Resin Art By TAMAN! I just submitted Custom Request ${submittedRequest.request_code} for ${submittedRequest.category_name}.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-6 py-3 rounded-full bg-[#30251F] text-[#FAF7F2] text-xs uppercase tracking-[0.16em] font-semibold inline-flex items-center gap-2 hover:bg-[#B89B72] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Chat on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRequest(null);
                      setReferenceImages([]);
                      setForm((prev) => ({
                        ...prev,
                        desired_dimensions: '',
                        preferred_color: '',
                        personalization_details: '',
                        additional_instructions: '',
                      }));
                    }}
                    className="px-6 py-3 rounded-full border border-[#D9C4A5] text-xs uppercase tracking-[0.16em] font-medium text-[#30251F] hover:bg-[#FAF7F2]"
                  >
                    Submit Another Idea
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                      Customer Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                      placeholder="Your full name"
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                      WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.whatsapp_number}
                      onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                      Product Category
                    </label>
                    <select
                      value={form.category_name}
                      onChange={(e) => setForm({ ...form, category_name: e.target.value })}
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                    >
                      {categoryOptions.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                      Desired Dimensions
                    </label>
                    <input
                      type="text"
                      value={form.desired_dimensions}
                      onChange={(e) => setForm({ ...form, desired_dimensions: e.target.value })}
                      placeholder="e.g. 12 x 12 inch round, 8 x 10 frame"
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                      Preferred Colour Palette
                    </label>
                    <input
                      type="text"
                      value={form.preferred_color}
                      onChange={(e) => setForm({ ...form, preferred_color: e.target.value })}
                      placeholder="e.g. Pearl Ivory, Blush & 24k Gold Leaf"
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                      Budget Range
                    </label>
                    <select
                      value={form.budget_range}
                      onChange={(e) => setForm({ ...form, budget_range: e.target.value })}
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                    >
                      {BUDGET_RANGES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                      Required Delivery Date
                    </label>
                    <input
                      type="date"
                      value={form.required_delivery_date}
                      onChange={(e) => setForm({ ...form, required_delivery_date: e.target.value })}
                      className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                    Personalisation Details *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={form.personalization_details}
                    onChange={(e) => setForm({ ...form, personalization_details: e.target.value })}
                    placeholder="Names, dates, quotes, floral preservation details, or gift occasion..."
                    className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                  />
                </div>

                {/* Upload Reference Images */}
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                    Upload Reference Images (Up to 4)
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="cursor-pointer px-4 py-2.5 rounded-xl border border-dashed border-[#B89B72] bg-[#FAF7F2] hover:bg-[#F3EDE2] text-xs font-medium text-[#30251F] inline-flex items-center gap-2 transition-colors">
                      <ImagePlus className="w-4 h-4 text-[#B89B72]" />
                      <span>{uploading ? 'Uploading...' : 'Choose Inspiration Photos'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={uploading || referenceImages.length >= 4}
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                    {referenceImages.map((url, idx) => (
                      <div key={idx} className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#D9C4A5]">
                        <img src={url} alt={`Reference ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setReferenceImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-0.5 right-0.5 bg-[#30251F]/80 text-white rounded-full p-0.5"
                          aria-label="Remove reference image"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#30251F] font-semibold mb-1.5">
                    Additional Instructions
                  </label>
                  <input
                    type="text"
                    value={form.additional_instructions}
                    onChange={(e) => setForm({ ...form, additional_instructions: e.target.value })}
                    placeholder="Hardware finish, gift note, or special shipping instructions"
                    className="w-full bg-[#FAF7F2] border border-[#D9C4A5]/70 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#B89B72]"
                  />
                </div>

                {error && <p className="text-xs text-rose-700 font-medium">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="w-full py-4 rounded-full bg-[#30251F] hover:bg-[#B89B72] disabled:opacity-60 text-[#FAF7F2] text-xs uppercase tracking-[0.18em] font-semibold transition-colors shadow-md"
                >
                  {submitting ? 'Submitting to Studio...' : 'Submit Custom Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
