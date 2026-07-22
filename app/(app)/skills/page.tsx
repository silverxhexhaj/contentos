'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SEED } from '@/lib/seed';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { useActiveBusinessId } from '@/lib/store/tenancy';
import { Button, Chip, SearchInput, Modal } from '@/components/ui';
import { WorkflowBanner } from '@/components/skills/WorkflowBanner';
import { SkillCard } from '@/components/skills/SkillCard';

const CATEGORIES = ['All', 'Writing', 'Structure', 'Video', 'Optimization', 'Commerce', 'Visual'];

const FORMAT_BY_SKILL: Record<string, string> = {
  s4: 'X thread',
  s5: 'Carousel',
  s6: 'Story',
  s7: 'Short video',
  s8: 'Short video',
  s3: 'LinkedIn post',
};

export default function SkillsPage() {
  const router = useRouter();
  const loadStudio = useStudioStore((s) => s.loadStudio);
  const activeBusinessId = useActiveBusinessId();
  const showToast = useAppStore((s) => s.showToast);

  const [skillCat, setSkillCat] = useState('All');
  const [skillSearch, setSkillSearch] = useState('');
  const [favOnly, setFavOnly] = useState(false);
  const [favs, setFavs] = useState<Record<string, boolean>>({ s1: true, s3: true, s7: true });
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [customFormat, setCustomFormat] = useState('Social post');

  const filtered = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    return SEED.skills.filter(
      (k) =>
        (skillCat === 'All' || k.category === skillCat) &&
        (!favOnly || favs[k.id]) &&
        (!q ||
          k.name.toLowerCase().includes(q) ||
          k.description.toLowerCase().includes(q)),
    );
  }, [skillCat, skillSearch, favOnly, favs]);

  const toggleFav = (id: string) => {
    setFavs((f) => ({ ...f, [id]: !f[id] }));
  };

  const handleUse = (skillId: string, skillName: string) => {
    const format = FORMAT_BY_SKILL[skillId];
    const skillPromptHints: Record<string, string> = {
      s1: 'Write viral hooks first — then pay them off in captions.',
      s4: 'Produce a tight numbered X thread.',
      s5: 'Build a carousel with cover hook and end CTA slides.',
      s6: 'Create a short story-frame sequence.',
      s7: 'Write a short-form video script with shot notes.',
      s10: 'Prioritize a researched hashtag set.',
    };
    loadStudio({
      skill: skillName,
      ...(format ? { format } : {}),
      ...(skillPromptHints[skillId]
        ? { prompt: useStudioStore.getState().prompt || skillPromptHints[skillId] }
        : {}),
    });
    router.push('/create');
    showToast(`${skillName} loaded — describe your topic and generate`);
  };

  const handleRunWorkflow = () => {
    if (!activeBusinessId) {
      showToast('Select a business before running a workflow');
      return;
    }
    loadStudio({
      skill: 'Content Repurposer',
      format: 'Social post',
      plats: ['ig', 'li', 'x'],
      biz: activeBusinessId,
      prompt:
        useStudioStore.getState().prompt ||
        'Repurpose one strong idea across Instagram, LinkedIn, and X with distinct platform variants.',
      generate: true,
    });
    router.push('/create');
    showToast('Running workflow: Hooks → multi-platform captions → hashtags');
  };

  const saveCustomSkill = () => {
    const name = customName.trim() || 'Custom skill';
    const instructions = customInstructions.trim();
    if (!instructions) {
      showToast('Add instructions for the custom skill');
      return;
    }
    loadStudio({
      skill: name,
      format: customFormat,
      prompt: useStudioStore.getState().prompt || instructions,
    });
    setCustomOpen(false);
    setCustomName('');
    setCustomInstructions('');
    router.push('/create');
    showToast(`${name} loaded in Studio`);
  };

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', width: '100%', padding: '20px 32px 48px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h1 style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>AI Skills</h1>
          <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
            {filtered.length} of {SEED.skills.length} skills
          </span>
          <span style={{ flex: 1 }} />
          <div style={{ width: 210 }}>
            <SearchInput value={skillSearch} onChange={setSkillSearch} placeholder="Search skills…" />
          </div>
          <Chip active={favOnly} onClick={() => setFavOnly((v) => !v)}>
            ★ Favorites
          </Chip>
          <Button variant="primary" size="sm" onClick={() => setCustomOpen(true)}>
            + New skill
          </Button>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {CATEGORIES.map((c) => (
            <Chip key={c} active={skillCat === c} onClick={() => setSkillCat(c)}>
              {c}
            </Chip>
          ))}
        </div>

        <WorkflowBanner onRun={handleRunWorkflow} />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(252px, 1fr))',
            gap: 12,
          }}
        >
          {filtered.map((skill) => (
            <SkillCard
              key={skill.id}
              skill={skill}
              isFav={!!favs[skill.id]}
              onToggleFav={() => toggleFav(skill.id)}
              onUse={() => handleUse(skill.id, skill.name)}
            />
          ))}
        </div>
      </div>

      <Modal open={customOpen} onOpenChange={setCustomOpen} title="Custom skill">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 2px 8px' }}>
          <input
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Skill name"
            style={{
              fontSize: 13,
              padding: '8px 10px',
              borderRadius: 10,
              border: '1px solid var(--border)',
            }}
          />
          <select
            value={customFormat}
            onChange={(e) => setCustomFormat(e.target.value)}
            style={{
              fontSize: 12,
              padding: '8px 10px',
              borderRadius: 10,
              border: '1px solid var(--border)',
            }}
          >
            {['Social post', 'Carousel', 'Story', 'X thread', 'Short video', 'LinkedIn post'].map(
              (f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              )
            )}
          </select>
          <textarea
            value={customInstructions}
            onChange={(e) => setCustomInstructions(e.target.value)}
            placeholder="Instructions the model should follow…"
            rows={5}
            style={{
              fontSize: 12.5,
              lineHeight: 1.5,
              padding: 10,
              borderRadius: 10,
              border: '1px solid var(--border)',
              resize: 'vertical',
            }}
          />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button size="sm" variant="ghost" onClick={() => setCustomOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={saveCustomSkill}>
              Load in Studio
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
