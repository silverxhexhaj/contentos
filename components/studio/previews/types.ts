import type { SeedBusiness } from '@/lib/seed/types';

/** Shared props for every platform preview mockup. */
export interface PreviewProps {
  business: SeedBusiness;
  /** Full live caption text (captionLive || caption, with a fallback placeholder upstream). */
  caption: string;
  hashtags: string[];
  imgRatio: string;
  imgGen: boolean;
  /** Public/data URL of a generated image, when one exists. */
  imgUrl?: string;
}

/**
 * Background for a preview's image area. Renders the real generated image when
 * `imgUrl` is present, otherwise a brand-tinted gradient / diagonal-stripe
 * placeholder.
 */
export function imgAreaBg(business: SeedBusiness, imgGen: boolean, imgUrl?: string): string {
  if (imgUrl) {
    return `url("${imgUrl}") center / cover no-repeat`;
  }
  if (imgGen) {
    const c = business.color;
    return `linear-gradient(135deg, ${c}33, ${c}1a)`;
  }
  const [a, b] = business.colors?.length >= 2 ? business.colors : [business.color, business.color];
  return `repeating-linear-gradient(45deg, ${a}22 0 5px, ${b}22 5px 10px)`;
}

/** padding-top percentage for the image aspect ratio. */
export function imgPadForRatio(ratio: string): string {
  return ({ '1:1': '100%', '4:5': '125%', '9:16': '165%' } as Record<string, string>)[ratio] || '100%';
}

export function firstLine(caption: string): string {
  return (caption.split('\n')[0] || '').trim();
}

export function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + '…' : text;
}
