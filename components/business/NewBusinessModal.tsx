'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBusinessStore } from '@/lib/store/businessStore';
import { useAppStore } from '@/lib/store/appStore';
import { Modal, Button } from '@/components/ui';
import { requestBrandAutofill, draftToPatch } from '@/lib/ai/brandAutofillClient';

interface NewBusinessModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const fieldLabel: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  color: 'var(--ink-secondary)',
  marginBottom: 4,
};

const fieldInput: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  borderRadius: 'var(--radius-input)',
  border: '1px solid var(--border-strong)',
  background: 'var(--bg)',
  color: 'var(--ink)',
  fontSize: 12.5,
  boxSizing: 'border-box',
};

const SparkleIcon = (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
    <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
  </svg>
);

export default function NewBusinessModal({ open, onOpenChange }: NewBusinessModalProps) {
  const router = useRouter();
  const addBusiness = useBusinessStore((s) => s.addBusiness);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  const setWorkspace = useAppStore((s) => s.setWorkspace);
  const showToast = useAppStore((s) => s.showToast);

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [site, setSite] = useState('');
  const [handle, setHandle] = useState('');
  const [mission, setMission] = useState('');
  const [busy, setBusy] = useState(false);

  function reset() {
    setName('');
    setIndustry('');
    setSite('');
    setHandle('');
    setMission('');
    setBusy(false);
  }

  function finish(id: string) {
    setWorkspace(id);
    onOpenChange(false);
    reset();
    router.push('/settings');
  }

  /** Create the business with no brand context — user fills it in manually. */
  function handleCreateBlank() {
    if (!valid || busy) return;
    const id = addBusiness({ name, industry, site, handle, mission });
    showToast(`${name.trim()} created — set up its brand voice`);
    finish(id);
  }

  /** Create the business, then draft its full brand profile with AI. */
  async function handleSmartCreate() {
    if (!valid || busy) return;
    setBusy(true);

    const id = addBusiness({ name, industry, site, handle, mission });
    const created = useBusinessStore.getState().businesses[id];

    const resp = await requestBrandAutofill({
      name: name.trim(),
      industry: industry.trim(),
      website: site.trim() || undefined,
      description: mission.trim() || undefined,
    });

    if (resp.error === 'unavailable') {
      showToast(`${name.trim()} created — AI setup is off, fill the brand in manually`);
    } else if (resp.error === 'failed' || !created) {
      showToast(`${name.trim()} created — couldn't draft the brand, add it manually`);
    } else {
      const patch = draftToPatch(resp.profile, created, 'replace');
      updateBusiness(id, patch);
      showToast(
        resp.sourced
          ? `${name.trim()} created — brand drafted from ${site.trim()}. Review & refine →`
          : `${name.trim()} created — brand drafted by AI. Review & refine →`
      );
    }

    finish(id);
  }

  const valid = Boolean(name.trim() && industry.trim());

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (busy) return; // don't let the modal close mid-generation
        onOpenChange(next);
      }}
      title="Add business"
      footer={
        <>
          <Button variant="ghost" size="sm" disabled={busy} onClick={handleCreateBlank}>
            Create blank
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={!valid || busy}
            leftIcon={busy ? null : SparkleIcon}
            onClick={handleSmartCreate}
          >
            {busy
              ? site.trim()
                ? 'Reading your website…'
                : 'Drafting brand…'
              : 'Generate brand & create'}
          </Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div>
          <label htmlFor="nb-name" style={fieldLabel}>
            Name *
          </label>
          <input
            id="nb-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Drita Studio"
            style={fieldInput}
            autoFocus
            disabled={busy}
          />
        </div>
        <div>
          <label htmlFor="nb-industry" style={fieldLabel}>
            Industry *
          </label>
          <input
            id="nb-industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="e.g. Photography studio"
            style={fieldInput}
            disabled={busy}
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label htmlFor="nb-site" style={fieldLabel}>
              Website
            </label>
            <input
              id="nb-site"
              value={site}
              onChange={(e) => setSite(e.target.value)}
              placeholder="drita.al"
              style={fieldInput}
              disabled={busy}
            />
          </div>
          <div>
            <label htmlFor="nb-handle" style={fieldLabel}>
              Handle
            </label>
            <input
              id="nb-handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="dritastudio"
              style={fieldInput}
              disabled={busy}
            />
          </div>
        </div>
        <div>
          <label htmlFor="nb-mission" style={fieldLabel}>
            Anything the AI should know
          </label>
          <textarea
            id="nb-mission"
            value={mission}
            onChange={(e) => setMission(e.target.value)}
            placeholder="One line about the brand, what makes it different…"
            rows={2}
            style={{ ...fieldInput, resize: 'vertical' }}
            disabled={busy}
          />
        </div>
        <div
          style={{
            fontSize: 11,
            color: 'var(--ink-faint)',
            lineHeight: 1.5,
            display: 'flex',
            gap: 7,
            alignItems: 'flex-start',
          }}
        >
          <span style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 1 }}>{SparkleIcon}</span>
          <span>
            <strong style={{ color: 'var(--ink-secondary)' }}>Generate brand &amp; create</strong> reads
            your website and drafts voice, audience, pillars, keywords, CTAs and offers — the context the
            AI uses on every generation. You review and refine it next in Brand Settings.
          </span>
        </div>
      </div>
    </Modal>
  );
}
