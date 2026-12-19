import { useEffect } from 'react';
import { BRAND } from '../../config/brand';

interface SeoHeadProps {
  title: string;
  description?: string;
  image?: string;
  structuredData?: Record<string, unknown>;
}

export const SeoHead: React.FC<SeoHeadProps> = ({ title, description, image, structuredData }) => {
  useEffect(() => {
    document.title = `${title} | ${BRAND.name}`;
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', description);

      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', description);
    }

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', `${title} | ${BRAND.name}`);

    if (image) {
      const ogImg = document.querySelector('meta[property="og:image"]');
      if (ogImg) ogImg.setAttribute('content', image);
    }

    const existingLd = document.getElementById('taman-json-ld');
    if (existingLd) existingLd.remove();
    if (structuredData) {
      const script = document.createElement('script');
      script.id = 'taman-json-ld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }
  }, [title, description, image, structuredData]);

  return null;
};
