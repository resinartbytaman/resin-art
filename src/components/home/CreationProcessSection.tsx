import React from 'react';
import { motion } from 'framer-motion';

const STEPS = [
  {
    num: '01',
    title: 'Your Idea',
    description: 'Share your concept, design or inspiration — from wedding blooms to a custom palette.',
    image: '/images/cat-frames.jpg',
  },
  {
    num: '02',
    title: 'Design',
    description: 'We plan colours, botanical layouts, gold foil accents and personalisation lettering.',
    image: '/images/process-pour.jpg',
  },
  {
    num: '03',
    title: 'Craft',
    description: 'Our artists carefully pour, cure and polish your creation across multi-day layers.',
    image: '/images/studio-craft.jpg',
  },
  {
    num: '04',
    title: 'Deliver',
    description: 'Your finished keepsake is quality-checked, ribbon-boxed and securely delivered.',
    image: '/images/cat-gifts.jpg',
  },
];

export const CreationProcessSection: React.FC = () => {
  return (
    <section className="py-20 sm:py-24 bg-[#30251F] text-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs uppercase tracking-[0.22em] text-[#D9C4A5] font-semibold mb-2">
            From Emotion to Heirloom
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-medium">Our Creation Process</h2>
          <p className="text-sm text-[#FAF7F2]/75 mt-3 leading-relaxed">
            Patience is an essential ingredient in resin art. Here is how each custom memory takes shape inside
            our studio.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((step, idx) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="group bg-[#FAF7F2]/6 border border-[#D9C4A5]/25 rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] overflow-hidden relative">
                <img
                  src={step.image}
                  alt={`${step.num} - ${step.title}`}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#30251F]/85 border border-[#D9C4A5]/40 font-serif text-sm text-[#D9C4A5]">
                  {step.num}
                </span>
              </div>
              <div className="p-6 flex-1">
                <h3 className="font-serif text-2xl font-medium text-[#D9C4A5]">{step.title}</h3>
                <p className="text-xs sm:text-sm text-[#FAF7F2]/80 mt-2 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
