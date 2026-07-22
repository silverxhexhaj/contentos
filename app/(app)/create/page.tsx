'use client';

import InputsPanel from '@/components/studio/InputsPanel';
import Canvas from '@/components/studio/Canvas';
import PreviewPanel from '@/components/studio/PreviewPanel';

/**
 * Package editor layout: inputs | canvas | preview on desktop;
 * stacked responsive panes on narrow viewports.
 */
export default function CreatePage() {
  return (
    <div className="flex h-full min-h-0 w-full flex-col lg:flex-row overflow-x-auto">
      <div className="shrink-0 border-b border-[var(--border)] lg:border-b-0 lg:max-w-[300px] lg:overflow-y-auto">
        <InputsPanel />
      </div>
      <div className="min-h-0 min-w-0 flex-1 bg-[var(--bg)] lg:min-w-[430px]">
        <Canvas />
      </div>
      <div className="shrink-0 border-t border-[var(--border)] lg:border-t-0 lg:overflow-y-auto">
        <PreviewPanel />
      </div>
    </div>
  );
}
