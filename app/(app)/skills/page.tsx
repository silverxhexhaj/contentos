'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SEED } from '@/lib/seed';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { useActiveBusinessId } from '@/lib/store/tenancy';
import { Button, Chip, SearchInput } from '@/components/ui';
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
    loadStudio({ skill: skillName, ...(format ? { format } : {}) });
    router.push('/create');
    showToast('Skill loaded — describe your topic and generate');
  };

  const handleRunWorkflow = () => {
    if (!activeBusinessId) {
      showToast('Select a business before running a workflow');
      return;
    }
    loadStudio({
      skill: 'Workflow · 3 skills',
      format: 'Social post',
      plats: ['ig'],
      biz: activeBusinessId,
      generate: true,
    });
    router.push('/create');
    showToast('Running: Hooks → Caption → Hashtags');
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
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              showToast('Custom skill builder — name it, add instructions, save')
            }
          >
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
    </div>
  );
}
