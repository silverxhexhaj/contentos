'use client';

import * as React from 'react';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import type { AiErrorResponse, AssistantRequest, AssistantResponse } from '@/lib/ai/types';
import { Button, cn } from '@/components/ui';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  /** Revised caption offered by the assistant, when it proposed one. */
  caption?: string;
}

/**
 * Collapsible "Review with AI" chat rail for the Create Studio. Local state
 * only — no new studio-store fields — reads the current draft context from
 * the store and applies a returned caption via `editCaption` (the same
 * method CaptionEditor uses).
 */
export function StudioChat() {
  const biz = useStudioStore((s) => s.biz);
  const caption = useStudioStore((s) => s.captionLive);
  const hooks = useStudioStore((s) => s.hooks);
  const hookIdx = useStudioStore((s) => s.hookIdx);
  const platform = useStudioStore((s) => s.preview);
  const language = useStudioStore((s) => s.lang);
  const showToast = useAppStore((s) => s.showToast);

  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const listRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;

    if (!biz) {
      setMessages((m) => [
        ...m,
        { role: 'user', text },
        { role: 'assistant', text: 'Select a business first, then ask me anything about this draft.' },
      ]);
      setInput('');
      return;
    }

    setMessages((m) => [...m, { role: 'user', text }]);
    setInput('');
    setSending(true);

    const req: AssistantRequest = {
      businessId: biz,
      instruction: text,
      caption,
      hook: hooks[hookIdx],
      platform,
      language,
    };

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      const data = (await res.json()) as Partial<AssistantResponse & AiErrorResponse>;

      if (!res.ok || data.error) {
        setMessages((m) => [
          ...m,
          {
            role: 'assistant',
            text:
              data.error === 'unavailable'
                ? 'AI is off — add an Anthropic API key to enable chat.'
                : "Sorry, I couldn't reply just now — try again.",
          },
        ]);
        return;
      }

      setMessages((m) => [
        ...m,
        { role: 'assistant', text: data.reply || '(no reply)', caption: data.caption },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: 'assistant', text: "Sorry, I couldn't reach the assistant — check your connection and try again." },
      ]);
    } finally {
      setSending(false);
    }
  }

  function applyCaption(text: string) {
    useStudioStore.getState().editCaption(text);
    showToast('Caption updated');
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={listRef}
        className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-0.5 py-1"
      >
        {messages.length === 0 ? (
          <div className="mt-6 px-2 text-center text-[12px] leading-[1.5] text-[var(--ink-muted)]">
            Ask for edits — &ldquo;make hook 2 punchier&rdquo;, &ldquo;tighten the CTA&rdquo;,
            &ldquo;more playful&rdquo;.
          </div>
        ) : (
          messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                'max-w-[92%] rounded-[12px] px-3 py-2 text-[12.5px] leading-[1.5]',
                m.role === 'user'
                  ? 'self-end bg-[var(--ink)] text-[var(--bg)]'
                  : 'self-start border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]'
              )}
            >
              <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
              {m.caption ? (
                <button
                  type="button"
                  onClick={() => applyCaption(m.caption!)}
                  className="mt-2 rounded-full border border-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)] transition-colors duration-150 hover:bg-[rgba(11,126,133,.08)]"
                >
                  Apply to caption
                </button>
              ) : null}
            </div>
          ))
        )}
        {sending ? (
          <div className="self-start rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--ink-muted)]">
            Thinking…
          </div>
        ) : null}
      </div>
      <div className="mt-2 flex items-end gap-2 border-t border-[var(--border-hairline)] pt-2.5">
        <textarea
          aria-label="Message"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder="Ask for an edit or feedback…"
          rows={2}
          className="flex-1 resize-none rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-[12.5px] text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          style={{ fontFamily: 'inherit' }}
        />
        <Button size="sm" onClick={() => void send()} disabled={sending || !input.trim()}>
          Send
        </Button>
      </div>
    </div>
  );
}

export default StudioChat;
