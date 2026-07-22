'use client';

import * as React from 'react';
import InputsPanel from '@/components/studio/InputsPanel';
import Canvas from '@/components/studio/Canvas';
import PreviewPanel from '@/components/studio/PreviewPanel';
import { StudioChat } from '@/components/studio/StudioChat';
import { Drawer } from '@/components/ui';

/**
 * Package editor layout: inputs | canvas | preview on desktop;
 * stacked responsive panes on narrow viewports. "Review with AI" is a
 * toggleable overlay drawer (default collapsed) so it never affects the
 * 3-pane flex layout above.
 */
export default function CreatePage() {
  const [chatOpen, setChatOpen] = React.useState(false);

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

      <button
        type="button"
        onClick={() => setChatOpen(true)}
        aria-label="Review with AI"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 py-2.5 text-[12.5px] font-semibold text-[var(--bg)] shadow-[var(--shadow-card)] transition-transform duration-150 hover:scale-[1.03]"
      >
        <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor">
          <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
        </svg>
        Review with AI
      </button>

      <Drawer
        open={chatOpen}
        onOpenChange={setChatOpen}
        title="Review with AI"
        headerRight={
          <button
            type="button"
            onClick={() => setChatOpen(false)}
            aria-label="Close"
            className="rounded-full p-1 text-[var(--ink-muted)] transition-colors duration-150 hover:bg-[var(--border-hairline)] hover:text-[var(--ink)]"
          >
            ✕
          </button>
        }
      >
        <StudioChat />
      </Drawer>
    </div>
  );
}
