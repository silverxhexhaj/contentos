'use client';

import * as React from 'react';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { addDays, dateKeyFromDate, formatDateLabel } from '@/lib/posts/dates';
import { Button, Modal } from '@/components/ui';
import { Instagram } from './previews/Instagram';
import { LinkedIn } from './previews/LinkedIn';
import { XPost } from './previews/XPost';
import { Vertical } from './previews/Vertical';
import { Facebook } from './previews/Facebook';

interface ScheduleSlot {
  key: string;
  label: string;
  day: number;
  time: string;
  tag?: string;
}

function buildScheduleSlots(): ScheduleSlot[] {
  const today = new Date();
  const tomorrow = addDays(today, 1);
  // Prefer Saturday this week / next week as a third quick pick.
  const dow = today.getDay();
  const daysUntilSat = (6 - dow + 7) % 7 || 7;
  const saturday = addDays(today, daysUntilSat);
  return [
    {
      key: 'today',
      label: `Today · 18:00`,
      day: dateKeyFromDate(today),
      time: '18:00',
    },
    {
      key: 'tomorrow',
      label: `Tomorrow · 09:30`,
      day: dateKeyFromDate(tomorrow),
      time: '09:30',
      tag: 'Best time',
    },
    {
      key: 'sat',
      label: `${formatDateLabel(dateKeyFromDate(saturday))} · 11:00`,
      day: dateKeyFromDate(saturday),
      time: '11:00',
    },
  ];
}
export function PreviewPanel() {
  const biz = useStudioStore((s) => s.biz);
  const preview = useStudioStore((s) => s.preview);
  const caption = useStudioStore((s) => s.caption);
  const captionLive = useStudioStore((s) => s.captionLive);
  const hashtags = useStudioStore((s) => s.hashtags);
  const imgRatio = useStudioStore((s) => s.imgRatio);
  const imgGen = useStudioStore((s) => s.imgGen);
  const imgUrl = useStudioStore((s) => s.imgUrl);
  const generated = useStudioStore((s) => s.generated);
  const plats = useStudioStore((s) => s.plats);

  const setPreview = useStudioStore((s) => s.setPreview);
  const saveDraft = useStudioStore((s) => s.saveDraft);
  const sendForApproval = useStudioStore((s) => s.sendForApproval);
  const schedule = useStudioStore((s) => s.schedule);
  const publishNow = useStudioStore((s) => s.publishNow);
  const exportPackage = useStudioStore((s) => s.exportPackage);
  const imgPersisting = useStudioStore((s) => s.imgPersisting);

  const showToast = useAppStore((s) => s.showToast);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedSlot, setSelectedSlot] = React.useState<string>('tomorrow');
  const [customPickerOpen, setCustomPickerOpen] = React.useState(false);
  const [customDateTime, setCustomDateTime] = React.useState('');
  const scheduleSlots = React.useMemo(() => buildScheduleSlots(), []);

  const business = useBusinessStore((s) => s.businesses[biz as BizId]);
  const platform = SEED.platforms.find((p) => p.id === preview);

  const rawCaption = captionLive || caption;
  const displayCaption = rawCaption || 'Your caption appears here after you generate.';

  function requireGenerated(action: () => void) {
    if (!generated) {
      showToast('Generate content first');
      return;
    }
    action();
  }

  function handleSave() {
    requireGenerated(() => saveDraft());
  }

  function handleOpenSchedule() {
    requireGenerated(() => setModalOpen(true));
  }

  function handlePublish() {
    requireGenerated(() => publishNow());
  }

  function handleSendForApproval() {
    requireGenerated(() => sendForApproval());
  }

  function handleCopy() {
    requireGenerated(async () => {
      const parts = [captionLive || caption];
      if (hashtags.length) parts.push(hashtags.join(' '));
      try {
        await navigator.clipboard.writeText(parts.filter(Boolean).join('\n\n'));
        showToast('Caption + hashtags copied');
      } catch {
        showToast('Could not copy to clipboard');
      }
    });
  }

  function handleAddToCampaign() {
    const campaign = useStudioStore.getState().campaign;
    if (!campaign || campaign === 'None') {
      showToast('Pick a campaign in Inputs, then save — it attaches to the package');
      return;
    }
    showToast(`Campaign “${campaign}” is set on this package — Save or Schedule to persist`);
  }

  function handleExport() {
    requireGenerated(() => void exportPackage());
  }

  function handleConfirmSchedule() {
    if (customPickerOpen && customDateTime) {
      const dt = new Date(customDateTime);
      if (!Number.isNaN(dt.getTime())) {
        const hh = String(dt.getHours()).padStart(2, '0');
        const mm = String(dt.getMinutes()).padStart(2, '0');
        schedule(dateKeyFromDate(dt), `${hh}:${mm}`);
        setModalOpen(false);
        return;
      }
    }
    const slot = scheduleSlots.find((s) => s.key === selectedSlot) ?? scheduleSlots[1];
    schedule(slot.day, slot.time);
    setModalOpen(false);
  }

  const previewProps = {
    business,
    caption: displayCaption,
    hashtags,
    imgRatio,
    imgGen,
    imgUrl: imgUrl || undefined,
  };

  let mockup: React.ReactNode = null;
  switch (preview) {
    case 'ig':
      mockup = <Instagram {...previewProps} />;
      break;
    case 'li':
      mockup = <LinkedIn {...previewProps} />;
      break;
    case 'x':
      mockup = <XPost {...previewProps} />;
      break;
    case 'tt':
      mockup = <Vertical {...previewProps} variant="tt" />;
      break;
    case 'yt':
      mockup = <Vertical {...previewProps} variant="yt" />;
      break;
    case 'fb':
      mockup = <Facebook {...previewProps} />;
      break;
    default:
      mockup = <Instagram {...previewProps} />;
  }

  const platsLabel = plats
    .map((k) => SEED.platforms.find((p) => p.id === k)?.name ?? k)
    .join(', ');

  return (
    <div
      className="flex w-[344px] shrink-0 flex-col bg-[var(--surface)] border-l border-[var(--border)]"
      style={{ height: '100%' }}
    >
      {/* Header: platform tabs + LIVE indicator */}
      <div
        className="flex items-center gap-[5px] border-b border-[var(--border-hairline)]"
        style={{ padding: '12px 16px 10px' }}
      >
        {SEED.platforms.map((p) => {
          const active = preview === p.id;
          return (
            <button
              key={p.id}
              type="button"
              title={p.name}
              onClick={() => setPreview(p.id)}
              className="grid shrink-0 place-items-center transition-colors duration-150"
              style={{
                width: 30,
                height: 30,
                borderRadius: 9,
                background: active ? p.color : '#fff',
                border: `1px solid ${active ? p.color : '#e3e9e8'}`,
              }}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 12 12"
                fill="none"
                stroke={active ? '#ffffff' : '#647070'}
                strokeWidth={1.2}
                strokeLinejoin="round"
              >
                <path d={p.glyph} />
              </svg>
            </button>
          );
        })}
        <span
          className="ml-auto"
          style={{
            fontFamily: "'Geist Mono', monospace",
            fontSize: 8.5,
            letterSpacing: '.1em',
            color: 'var(--ink-muted)',
          }}
        >
          LIVE
        </span>
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: 'var(--success)',
            animation: 'pulseDot 2s infinite',
          }}
        />
      </div>

      {/* Body: mockup */}
      <div
        className="flex flex-1 items-start justify-center overflow-auto"
        style={{ background: '#eef2f2', padding: '18px 16px', minHeight: 0 }}
      >
        {mockup}
      </div>

      {/* Footer */}
      <div
        className="flex flex-col gap-2 border-t border-[var(--border-hairline)] bg-[var(--surface)]"
        style={{ padding: '12px 16px' }}
      >
        <div className="flex items-center text-[11px] text-[var(--ink-muted)]">
          <span className="min-w-0 flex-1 truncate">
            Best for {platform?.name ?? preview}:{' '}
            <span className="font-semibold text-[var(--accent)]">Tomorrow 09:30</span>
          </span>
          <button
            type="button"
            onClick={handleAddToCampaign}
            className="ml-auto shrink-0 font-semibold text-[var(--accent)] hover:opacity-80"
          >
            + Campaign
          </button>
        </div>

        <div className="grid grid-cols-2 gap-[7px]">
          <button
            type="button"
            onClick={handleExport}
            disabled={imgPersisting}
            className="text-center font-semibold transition-colors duration-150 disabled:opacity-60"
            style={{
              padding: 9,
              borderRadius: 11,
              fontSize: 12,
              color: 'var(--ink-secondary)',
              background: 'var(--bg)',
            }}
          >
            Export package
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="text-center font-semibold transition-colors duration-150"
            style={{
              padding: 9,
              borderRadius: 11,
              fontSize: 12,
              color: 'var(--ink-secondary)',
              background: 'var(--bg)',
            }}
          >
            Copy caption
          </button>
        </div>

        <div className="grid grid-cols-2 gap-[7px]">
          <button
            type="button"
            onClick={handleSave}
            disabled={imgPersisting}
            className="text-center font-semibold transition-colors duration-150 disabled:opacity-60"
            style={{
              padding: 9,
              borderRadius: 11,
              fontSize: 12,
              color: 'var(--ink-secondary)',
              background: 'var(--bg)',
            }}
          >
            {imgPersisting ? 'Saving image…' : 'Save draft'}
          </button>
          <button
            type="button"
            onClick={handleSendForApproval}
            disabled={imgPersisting}
            className="text-center font-semibold transition-colors duration-150 disabled:opacity-60"
            style={{
              padding: 9,
              borderRadius: 11,
              fontSize: 12,
              color: '#c2620b',
              border: '1px solid rgba(194,98,11,.4)',
            }}
          >
            Send for approval
          </button>
        </div>

        <div className="grid grid-cols-2 gap-[7px]">
          <button
            type="button"
            onClick={handleOpenSchedule}
            disabled={imgPersisting}
            className="text-center font-semibold transition-colors duration-150 disabled:opacity-60"
            style={{
              padding: 9,
              borderRadius: 11,
              fontSize: 12,
              color: 'var(--accent)',
              border: '1px solid rgba(11,126,133,.4)',
            }}
          >
            Schedule
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={imgPersisting}
            className="text-center font-semibold transition-colors duration-150 disabled:opacity-60"
            style={{
              padding: 10,
              borderRadius: 11,
              fontSize: 12.5,
              color: '#f3f6f6',
              background: 'var(--accent)',
              boxShadow: '0 2px 10px rgba(11,126,133,.3)',
            }}
          >
            Publish / hand off
          </button>
        </div>
      </div>

      {/* Schedule modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Schedule post"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConfirmSchedule}>
              Confirm schedule
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-[13px]">
          <div
            className="flex items-center gap-2 text-[11.5px] text-[var(--ink-secondary)]"
            style={{ background: 'var(--bg)', borderRadius: 10, padding: '8px 11px' }}
          >
            <span className="font-semibold text-[var(--ink)]">{business?.name}</span>
            <span>·</span>
            <span>{platsLabel}</span>
          </div>

          <div className="flex flex-col gap-[7px]">
            {scheduleSlots.map((slot) => {
              const active = selectedSlot === slot.key;
              return (
                <button
                  key={slot.key}
                  type="button"
                  onClick={() => setSelectedSlot(slot.key)}
                  className="flex items-center gap-[10px] text-left transition-colors duration-150"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 11,
                    border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                    background: active ? 'rgba(11,126,133,.06)' : 'var(--surface)',
                  }}
                >
                  <span className="text-[12.5px] font-semibold text-[var(--ink)]">{slot.label}</span>
                  {slot.tag ? (
                    <span
                      className="font-semibold text-[var(--accent)]"
                      style={{
                        fontSize: 9.5,
                        background: 'rgba(11,126,133,.1)',
                        borderRadius: 999,
                        padding: '2px 8px',
                      }}
                    >
                      {slot.tag}
                    </span>
                  ) : null}
                  {active ? (
                    <span className="ml-auto text-[13px] font-semibold text-[var(--accent)]">✓</span>
                  ) : null}
                </button>
              );
            })}
            {customPickerOpen ? (
              <input
                type="datetime-local"
                value={customDateTime}
                onChange={(e) => setCustomDateTime(e.target.value)}
                autoFocus
                style={{
                  padding: '10px 12px',
                  borderRadius: 11,
                  border: '1px solid var(--accent)',
                  fontSize: 12.5,
                  color: 'var(--ink)',
                  background: 'rgba(11,126,133,.06)',
                  fontFamily: 'inherit',
                }}
              />
            ) : (
              <button
                type="button"
                onClick={() => setCustomPickerOpen(true)}
                className="text-center transition-colors duration-150"
                style={{
                  padding: '10px 12px',
                  borderRadius: 11,
                  border: '1px dashed var(--ink-faint)',
                  fontSize: 12,
                  color: 'var(--ink-muted)',
                }}
              >
                Pick a custom date &amp; time…
              </button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default PreviewPanel;
