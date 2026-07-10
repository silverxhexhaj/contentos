import PageHeader from '@/components/shell/PageHeader';
import BrandSettingsEditor from '@/components/settings/BrandSettingsEditor';

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Brand Settings"
        subtitle="Per-business brand context that the AI uses automatically on every generation: visual identity (colors, typography, logo), tone of voice with use/avoid keywords, audience segments, preferred CTAs, hashtag groups, and saved default prompts."
      />
      <BrandSettingsEditor />
    </>
  );
}
