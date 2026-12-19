import React from 'react';
import { useParams } from 'react-router-dom';
import { SeoHead } from '../components/common/SeoHead';
import { BRAND } from '../config/brand';

const POLICIES: Record<string, { title: string; sections: Array<{ heading: string; body: string }> }> = {
  shipping: {
    title: 'Shipping & Delivery Policy',
    sections: [
      {
        heading: 'Handcrafted Dispatch Timeline',
        body: 'Every piece at Resin Art By TAMAN is poured to order and cured in dust-free chambers. Ready-to-personalise keepsakes ship within 4–6 working days; larger trays, clocks, and deep-cast varmala blocks ship within 7–12 working days.',
      },
      {
        heading: 'Pan-India Insured Shipping',
        body: 'We ship across India via trusted air and surface courier partners. Orders above ₹1,499 qualify for complimentary shipping; orders below carry a flat ₹99 studio shipping fee.',
      },
    ],
  },
  returns: {
    title: 'Return & Replacement Policy',
    sections: [
      {
        heading: 'Made-to-Order Craftsmanship',
        body: 'Because personalised resin art carries custom initials, names, photographs, or preserved florals, customised pieces are not eligible for general returns once pouring begins.',
      },
      {
        heading: 'Transit Damage Guarantee',
        body: 'If your creation arrives damaged in transit, please share a 360-degree unboxing video within 48 hours of delivery. We will craft and dispatch a complimentary replacement.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'Personal Data & Reference Photographs',
        body: `${BRAND.name} collects your name, contact details, delivery address, and optional custom reference images solely to craft and deliver your orders. UPI payments (PhonePe, Google Pay, Paytm, BHIM) are processed directly through your chosen UPI app and never store bank credentials on our servers.`,
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    sections: [
      {
        heading: 'Artisanal Variations',
        body: 'Handmade epoxy resin art naturally exhibits organic swirl variations and subtle differences in real dried botanicals. These distinct touches confirm that your piece is genuinely hand-poured.',
      },
    ],
  },
};

export const PolicyPage: React.FC = () => {
  const { type } = useParams();
  const policy = POLICIES[type || 'shipping'] ?? POLICIES.shipping;

  return (
    <div className="pt-32 pb-24 bg-[#FAF7F2] min-h-screen px-4">
      <SeoHead title={policy.title} />
      <div className="max-w-3xl mx-auto bg-white rounded-3xl p-8 sm:p-12 border border-[#D9C4A5]/50 space-y-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#B89B72] font-semibold">Studio Policies</p>
          <h1 className="font-serif text-4xl text-[#30251F] mt-1">{policy.title}</h1>
        </div>
        <div className="space-y-6">
          {policy.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="font-serif text-2xl text-[#30251F] mb-2">{sec.heading}</h2>
              <p className="text-sm text-[#887D73] leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
