'use client';

import { useState } from 'react';
import type { BizId } from '@/lib/seed/types';
import BusinessGrid from '@/components/business/BusinessGrid';
import BusinessDetail from '@/components/business/BusinessDetail';

export default function BusinessesPage() {
  const [selectedBiz, setSelectedBiz] = useState<BizId | null>(null);

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', width: '100%', padding: '20px 32px 48px' }}>
      {selectedBiz ? (
        <BusinessDetail bizId={selectedBiz} onBack={() => setSelectedBiz(null)} />
      ) : (
        <BusinessGrid onSelect={(id) => setSelectedBiz(id)} />
      )}
    </div>
  );
}
