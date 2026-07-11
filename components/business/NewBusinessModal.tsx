'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBusinessStore } from '@/lib/store/businessStore';
import { useAppStore } from '@/lib/store/appStore';
import { Modal, Button } from '@/components/ui';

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

export default function NewBusinessModal({ open, onOpenChange }: NewBusinessModalProps) {
  const router = useRouter();
  const addBusiness = useBusinessStore((s) => s.addBusiness);
  const setWorkspace = useAppStore((s) => s.setWorkspace);
  const showToast = useAppStore((s) => s.showToast);

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [site, setSite] = useState('');
  const [handle, setHandle] = useState('');
  const [mission, setMission] = useState('');

  function reset() {
    setName('');
    setIndustry('');
    setSite('');
    setHandle('');
    setMission('');
  }

  function handleCreate() {
    if (!name.trim() || !industry.trim()) return;
    const id = addBusiness({ name, industry, site, handle, mission });
    setWorkspace(id);
    onOpenChange(false);
    reset();
    showToast(`${name.trim()} created — set up its brand voice`);
    router.push('/settings');
  }

  const valid = Boolean(name.trim() && industry.trim());

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Add business"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" disabled={!valid} onClick={handleCreate}>
            Create business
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
            />
          </div>
        </div>
        <div>
          <label htmlFor="nb-mission" style={fieldLabel}>
            Mission / positioning
          </label>
          <textarea
            id="nb-mission"
            value={mission}
            onChange={(e) => setMission(e.target.value)}
            placeholder="One line the AI should know about this brand…"
            rows={2}
            style={{ ...fieldInput, resize: 'vertical' }}
          />
        </div>
        <div style={{ fontSize: 11, color: 'var(--ink-faint)', lineHeight: 1.5 }}>
          You&apos;ll land in Brand Settings next to define voice, keywords, audiences and offers —
          the AI uses them on every generation.
        </div>
      </div>
    </Modal>
  );
}
