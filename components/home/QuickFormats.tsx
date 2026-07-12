'use client';

import { useRouter } from 'next/navigation';
import { useStudioStore } from '@/lib/store/studioStore';
import { useActiveBusinessId } from '@/lib/store/tenancy';
import { useAppStore } from '@/lib/store/appStore';

interface QuickFormat {
  label: string;
  d: string;
  format: string;
}

const QUICK_FORMATS: QuickFormat[] = [
  {
    label: 'Social post',
    d: 'M2.2 2.2 H9.8 V9.8 H2.2 Z M4.7 5.1 a0.9 0.9 0 1 0 0 -0.01 M3 9 L6.4 6.2 L9.6 9.4',
    format: 'Social post',
  },
  {
    label: 'Carousel',
    d: 'M1.6 2.8 H7.4 V9.2 H1.6 Z M8.8 3.8 H10.4 V8.2 H8.8',
    format: 'Carousel',
  },
  {
    label: 'Story',
    d: 'M3.8 1.4 H8.2 V10.6 H3.8 Z M9.8 3 V9',
    format: 'Story',
  },
  {
    label: 'Short video',
    d: 'M1.4 2.8 H10.6 V9.2 H1.4 Z M5 4.6 L7.6 6 L5 7.4 Z',
    format: 'Short video',
  },
  {
    label: 'LinkedIn post',
    d: 'M3.2 5.5 V9.3 M3.2 3.1 V3.11 M5.7 9.3 V5.5 M5.7 6.8 a1.7 1.7 0 0 1 3.2 0.6 V9.3',
    format: 'LinkedIn post',
  },
  {
    label: 'Campaign',
    d: 'M2.6 1.6 V10.4 M2.6 2.4 H9.4 L8 4.3 L9.4 6.2 H2.6',
    format: 'Social post',
  },
];

export default function QuickFormats() {
  const router = useRouter();
  const loadStudio = useStudioStore((s) => s.loadStudio);
  const bizId = useActiveBusinessId();
  const showToast = useAppStore((s) => s.showToast);

  return (
    <div className="grid grid-cols-6 gap-[10px]">
      {QUICK_FORMATS.map((q) => (
        <button
          key={q.label}
          type="button"
          onClick={() => {
            if (!bizId) {
              showToast('Create a business first');
              return;
            }
            loadStudio({ format: q.format, biz: bizId });
            router.push('/create');
          }}
          className="flex flex-col gap-[9px] cursor-pointer text-left"
          style={{
            background: 'var(--surface)',
            borderRadius: 16,
            padding: 13,
            boxShadow: '0 1px 2px rgba(11,15,16,.04), 0 4px 14px rgba(11,15,16,.03)',
            border: '1px solid transparent',
          }}
        >
          <div
            className="flex items-center justify-center"
            style={{ width: 26, height: 26, borderRadius: 8, background: 'rgba(11,126,133,.09)' }}
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 12 12"
              fill="none"
              stroke="var(--accent)"
              strokeWidth={1.2}
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path d={q.d} />
            </svg>
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)' }}>{q.label}</span>
        </button>
      ))}
    </div>
  );
}
