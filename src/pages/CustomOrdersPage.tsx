import React from 'react';
import { SeoHead } from '../components/common/SeoHead';
import { CreationProcessSection } from '../components/home/CreationProcessSection';
import { CustomStudioSection } from '../components/home/CustomStudioSection';

export const CustomOrdersPage: React.FC = () => {
  return (
    <div className="pt-20">
      <SeoHead
        title="Custom Order Studio"
        description="Commission personalised resin art, wedding varmala preservation, custom serving trays, and bespoke gifts with Resin Art By TAMAN."
      />
      <CustomStudioSection />
      <CreationProcessSection />
    </div>
  );
};
