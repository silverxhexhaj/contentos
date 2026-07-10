import InputsPanel from '@/components/studio/InputsPanel';
import Canvas from '@/components/studio/Canvas';
import PreviewPanel from '@/components/studio/PreviewPanel';

export default function CreatePage() {
  return (
    <div className="flex h-full min-h-0 w-full overflow-x-auto">
      <InputsPanel />
      <div className="min-w-[430px] flex-1 bg-[var(--bg)]">
        <Canvas />
      </div>
      <PreviewPanel />
    </div>
  );
}
