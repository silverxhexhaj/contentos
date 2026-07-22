'use client';

import * as React from 'react';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { addDays, dateKeyFromDate, formatDateLabel } from '@/lib/posts/dates';
import type { StoryFrame, VideoScript } from '@/lib/packages/types';
import { Button, Modal, SegmentedTabs } from '@/components/ui';
import { CarouselEditor } from '@/components/carousel/CarouselEditor';
import { Instagram } from './previews/Instagram';
import { LinkedIn } from './previews/LinkedIn';
import { XPost } from './previews/XPost';
import { Vertical } from './previews/Vertical';
import { Facebook } from './previews/Facebook';
import { PhoneFrame } from './previews/PhoneFrame';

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

/**
 * Read-only "Script" view — the on-screen script for a video (`VideoScript`)
 * or the ordered frame lines for a Story (`StoryFrame[]`). Video takes
 * priority when both happen to be present. `dark` matches whichever chrome
 * the caller is nesting this inside (PhoneFrame vs. the plain card style
 * used by the feed previews).
 */
function renderScript(
  video: VideoScript | null,
  frames: StoryFrame[],
  dark: boolean
): React.ReactNode {
  if (!video && frames.length === 0) return null;

  const wrapStyle: React.CSSProperties = dark
    ? {
        width: 216,
        height: 384,
        overflowY: 'auto',
        background: '#101013',
        color: 'rgba(255,255,255,.92)',
        padding: '30px 13px 22px',
        fontFamily: "'Geist', sans-serif",
        fontSize: 11,
        lineHeight: 1.5,
      }
    : {
        width: 282,
        background: '#fff',
        borderRadius: 14,
        boxShadow: '0 2px 6px rgba(11,15,16,.06), 0 16px 40px rgba(11,15,16,.1)',
        overflow: 'hidden',
        padding: 16,
        fontFamily: "'Geist', sans-serif",
        color: '#0b0f10',
        fontSize: 11.5,
        lineHeight: 1.5,
      };

  const labelStyle: React.CSSProperties = {
    fontSize: 9.5,
    fontWeight: 700,
    letterSpacing: '.06em',
    textTransform: 'uppercase',
    color: dark ? 'rgba(255,255,255,.5)' : '#647070',
    marginBottom: 4,
    marginTop: 12,
  };

  const bodyStyle: React.CSSProperties = {
    fontSize: dark ? 11 : 11.5,
    lineHeight: 1.5,
  };

  return (
    <div style={wrapStyle}>
      {video ? (
        <>
          {video.hook ? (
            <>
              <div style={{ ...labelStyle, marginTop: 0 }}>Hook</div>
              <div style={bodyStyle}>{video.hook}</div>
            </>
          ) : null}
          {video.valueBeats?.filter(Boolean).length ? (
            <>
              <div style={labelStyle}>Value beats</div>
              <ol style={{ margin: 0, paddingLeft: 16, listStyleType: 'decimal', listStylePosition: 'outside' }}>
                {video.valueBeats.filter(Boolean).map((beat, i) => (
                  <li key={i} style={{ ...bodyStyle, marginBottom: 3 }}>
                    {beat}
                  </li>
                ))}
              </ol>
            </>
          ) : null}
          {video.onScreenText?.filter(Boolean).length ? (
            <>
              <div style={labelStyle}>On-screen text</div>
              <div style={bodyStyle}>{video.onScreenText.filter(Boolean).join(' · ')}</div>
            </>
          ) : null}
          {video.shotList?.filter(Boolean).length ? (
            <>
              <div style={labelStyle}>Shot list</div>
              <ul style={{ margin: 0, paddingLeft: 16, listStyleType: 'disc', listStylePosition: 'outside' }}>
                {video.shotList.filter(Boolean).map((shot, i) => (
                  <li key={i} style={{ ...bodyStyle, marginBottom: 3 }}>
                    {shot}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {video.spokenScript ? (
            <>
              <div style={labelStyle}>Spoken script</div>
              <div style={{ ...bodyStyle, whiteSpace: 'pre-wrap' }}>{video.spokenScript}</div>
            </>
          ) : null}
        </>
      ) : (
        frames
          .slice()
          .sort((a, b) => a.index - b.index)
          .map((f, i) => (
            <div key={f.index ?? i} style={{ marginBottom: 12 }}>
              <div style={{ ...labelStyle, marginTop: i === 0 ? 0 : 12 }}>Frame {i + 1}</div>
              <div style={bodyStyle}>{f.text}</div>
              {f.stickerHint ? (
                <div
                  style={{
                    fontSize: 10,
                    marginTop: 3,
                    color: dark ? 'rgba(255,255,255,.55)' : '#0b7e85',
                  }}
                >
                  ✦ {f.stickerHint}
                </div>
              ) : null}
            </div>
          ))
      )}
    </div>
  );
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
  const format = useStudioStore((s) => s.format);
  const video = useStudioStore((s) => s.video);
  const frames = useStudioStore((s) => s.frames);
  const slides = useStudioStore((s) => s.slides);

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
  const [previewTab, setPreviewTab] = React.useState<'caption' | 'script'>('caption');
  const [carouselOpen, setCarouselOpen] = React.useState(false);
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

  // Instagram Reels share the "in-app phone" look with TikTok/Shorts once the
  // package format is a short video — the feed-style card is only for a
  // regular IG feed post.
  const isReel = preview === 'ig' && format === 'Short video';
  const isPhoneFormat = preview === 'tt' || preview === 'yt' || isReel;

  let mockup: React.ReactNode = null;
  switch (preview) {
    case 'ig':
      mockup = isReel ? (
        <Vertical {...previewProps} variant="ig" framed />
      ) : (
        <Instagram {...previewProps} />
      );
      break;
    case 'li':
      mockup = <LinkedIn {...previewProps} />;
      break;
    case 'x':
      mockup = <XPost {...previewProps} />;
      break;
    case 'tt':
      mockup = <Vertical {...previewProps} variant="tt" framed />;
      break;
    case 'yt':
      mockup = <Vertical {...previewProps} variant="yt" framed />;
      break;
    case 'fb':
      mockup = <Facebook {...previewProps} />;
      break;
    default:
      mockup = <Instagram {...previewProps} />;
  }

  // Script/Caption toggle — only relevant when this package actually has a
  // video script (Short video format) or ordered story frames (Story format).
  const hasScript = Boolean(video) || frames.length > 0;
  const activeTab: 'caption' | 'script' = hasScript ? previewTab : 'caption';
  const scriptNode = activeTab === 'script' ? renderScript(video, frames, isPhoneFormat) : null;

  const bodyContent = scriptNode ?? mockup;
  const framedBody = isPhoneFormat ? <PhoneFrame>{bodyContent}</PhoneFrame> : bodyContent;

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
        className="flex flex-1 flex-col items-center overflow-auto"
        style={{ background: '#eef2f2', padding: '18px 16px', gap: 10, minHeight: 0 }}
      >
        {hasScript ? (
          <SegmentedTabs
            options={[
              { value: 'caption', label: 'Caption' },
              { value: 'script', label: 'Script' },
            ]}
            value={activeTab}
            onValueChange={(v) => setPreviewTab(v as 'caption' | 'script')}
            className="shrink-0"
          />
        ) : null}
        <div className="flex w-full justify-center">{framedBody}</div>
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

        {slides.length > 0 ? (
          <button
            type="button"
            onClick={() => setCarouselOpen(true)}
            className="text-center font-semibold transition-colors duration-150"
            style={{
              padding: 9,
              borderRadius: 11,
              fontSize: 12,
              color: 'var(--accent)',
              border: '1px solid rgba(11,126,133,.4)',
            }}
          >
            Edit carousel ({slides.length} slides)
          </button>
        ) : null}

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

      {/* Carousel editor */}
      <CarouselEditor
        open={carouselOpen}
        onOpenChange={setCarouselOpen}
        brand={{
          name: business?.name || biz || 'Brand',
          short: business?.short || biz || 'BR',
          color: business?.color || '#0b7e85',
          colors: business?.colors,
        }}
      />
    </div>
  );
}

export default PreviewPanel;
