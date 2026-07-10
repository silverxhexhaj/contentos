// Structure + length guidance builder for the Create Studio AI backend.
// Pure string builder — no side effects, no external dependencies.

const FORMAT_GUIDANCE: Record<string, string> = {
  'Social post':
    'FORMAT: Social post.\n' +
    '- A single self-contained caption: hook line, 2-4 short supporting lines, one clear CTA at the end.\n' +
    '- No slide/scene numbering. Should read naturally as one post.',
  Carousel:
    'FORMAT: Carousel (multi-slide).\n' +
    '- Slide 1 (cover): the hook — punchy, no more than 1-2 lines, designed to stop the scroll.\n' +
    '- Slides 2-6 (5 content slides): one idea per slide, short lines (max ~2 sentences each), numbered or clearly separated.\n' +
    '- Final slide: a soft CTA reinforcing the core message.\n' +
    '- In the caption field, write the cover hook plus the 5 slides as a numbered list, then the CTA.',
  Story:
    'FORMAT: Story (short frames).\n' +
    '- 3-5 very short "frames" (1 line each), meant to be read in seconds per frame.\n' +
    '- Frame 1 hooks, middle frames build the idea fast, last frame has a single CTA / sticker prompt (poll, link, question).\n' +
    '- Extremely short sentences. No long paragraphs.',
  'Short video':
    'FORMAT: Short video (Reels/TikTok/Shorts script).\n' +
    '- Structure: HOOK (first 1-2 seconds, spoken line that stops the scroll) -> VALUE (3-5 spoken beats delivering the payoff) -> CTA (one spoken line).\n' +
    '- Write it as a spoken script, not a caption — short, punchy sentences meant to be said aloud, with beat breaks.\n' +
    '- Caption field can include the script beats labeled HOOK / VALUE / CTA.',
  'LinkedIn post':
    'FORMAT: LinkedIn post.\n' +
    '- Professional register, first-person or brand-voice insight.\n' +
    '- Generous whitespace: short paragraphs (1-2 sentences), line breaks between ideas, no wall of text.\n' +
    '- Optional numbered list for a framework or lesson.\n' +
    '- End with a discussion-style CTA (question or soft ask) — never hashtag spam.',
  'X thread':
    'FORMAT: X thread.\n' +
    '- Numbered posts (1/, 2/, 3/...), each under ~280 characters.\n' +
    '- Post 1 is the hook and must work standalone.\n' +
    '- Middle posts build the argument or story, one idea per post.\n' +
    '- Final post has the CTA and can recap the thread in one line.',
};

const PLATFORM_NOTES: Record<string, string> = {
  ig: '- Instagram: caption can run longer (first 1-2 lines matter most, rest is "more" collapsed) — emojis welcome sparingly, hashtags at the end (max ~8-10), line breaks for readability.',
  li: '- LinkedIn: professional tone, no emoji spam, avoid hashtag stuffing (0-3 relevant hashtags max), reward substance over cleverness.',
  x: '- X (Twitter): hard 280-character limit per post — be ruthless about length, punchy and direct, 0-2 hashtags max.',
  tt: '- TikTok: this is a spoken script, not a caption — write for the voice, casual and energetic, hook in the first sentence, minimal hashtags.',
  fb: '- Facebook: conversational, slightly longer-form OK, community/discussion tone, emojis fine in moderation.',
  yt: '- YouTube (Shorts): spoken script like TikTok — hook instantly, deliver one clear payoff, casual narration style.',
};

/**
 * Builds a concise instruction block describing structure and length
 * constraints for a given content format and target platforms.
 */
export function formatGuidance(format: string, platforms: string[]): string {
  const lines: string[] = [];

  const known = FORMAT_GUIDANCE[format];
  if (known) {
    lines.push(known);
  } else {
    lines.push(
      `FORMAT: ${format || 'Social post'}.\n` +
        '- Write a self-contained caption with a clear hook, short supporting lines, and one CTA.'
    );
  }

  const platformList = Array.isArray(platforms) ? platforms.filter(Boolean) : [];
  if (platformList.length > 0) {
    lines.push('PLATFORM NOTES:');
    for (const p of platformList) {
      const note = PLATFORM_NOTES[p];
      if (note) lines.push(note);
    }
  }

  return lines.join('\n');
}
