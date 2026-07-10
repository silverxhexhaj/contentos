import type { SeedSkill } from './types';

// SKILLS
export const SKILLS: SeedSkill[] = [
  { id: 's1', name: 'Viral Hook Writer', description: 'First lines that stop the scroll, tuned per platform.', category: 'Writing', inputs: 'Topic · platform', outputs: '10 hooks' },
  { id: 's2', name: 'Instagram Caption Writer', description: 'Captions in your brand voice — hook, body, CTA.', category: 'Writing', inputs: 'Idea or image', outputs: 'Caption + alt text', biz: 'vento' },
  { id: 's3', name: 'LinkedIn Thought Leadership', description: 'Authority posts from a take, story or case study.', category: 'Writing', inputs: 'Take or story', outputs: 'Post + comment starter', biz: 'limited' },
  { id: 's4', name: 'X Thread Generator', description: 'Turns one idea into a tight, numbered thread.', category: 'Writing', inputs: 'Idea or article', outputs: '6–12 post thread' },
  { id: 's5', name: 'Carousel Creator', description: 'Slide-by-slide copy with cover hook and end CTA.', category: 'Structure', inputs: 'Topic or post', outputs: '5–10 slides' },
  { id: 's6', name: 'Story Sequence Creator', description: '3–6 story frames with polls, sliders, stickers.', category: 'Structure', inputs: 'Topic', outputs: 'Story frames' },
  { id: 's7', name: 'Short-Form Video Script Writer', description: 'Hook–value–CTA scripts for Reels, TikTok, Shorts.', category: 'Video', inputs: 'Idea', outputs: 'Script + shot notes' },
  { id: 's8', name: 'Video Storyboard Creator', description: 'Scene-by-scene storyboard with b-roll suggestions.', category: 'Video', inputs: 'Script', outputs: 'Storyboard panels' },
  { id: 's9', name: 'Content Repurposer', description: 'One post, every format — adapted per platform rules.', category: 'Structure', inputs: 'Existing post', outputs: 'All formats' },
  { id: 's10', name: 'Hashtag Researcher', description: 'Reach + niche hashtag sets sized to your account.', category: 'Optimization', inputs: 'Topic · platform', outputs: '3 hashtag sets' },
  { id: 's11', name: 'CTA Optimizer', description: 'Rewrites your ask to match objective and audience.', category: 'Optimization', inputs: 'Draft', outputs: '5 CTA options' },
  { id: 's12', name: 'Tone Rewriter', description: 'Same message, different voice — warm, bold, formal.', category: 'Optimization', inputs: 'Draft · target tone', outputs: 'Rewritten draft' },
  { id: 's13', name: 'Grammar & Clarity Editor', description: 'Tightens copy in English and Albanian.', category: 'Optimization', inputs: 'Draft', outputs: 'Clean draft' },
  { id: 's14', name: 'Educational Content Creator', description: 'How-tos and myth-busters from your expertise.', category: 'Writing', inputs: 'Topic', outputs: 'Educational post' },
  { id: 's15', name: 'Personal Brand Storyteller', description: 'Turns moments into narrative posts people share.', category: 'Writing', inputs: 'Voice note or story', outputs: 'Story post', biz: 'personal' },
  { id: 's16', name: 'Business Promo Writer', description: 'Value-first promo that never reads like an ad.', category: 'Commerce', inputs: 'Product · offer', outputs: 'Promo post', biz: 'amvisa' },
  { id: 's17', name: 'Offer Promotion Post Generator', description: 'Urgency + clarity for limited-time offers.', category: 'Commerce', inputs: 'Offer details', outputs: 'Offer post ×3' },
  { id: 's18', name: 'Product Launch Post Creator', description: 'Teaser → launch → social-proof sequence.', category: 'Commerce', inputs: 'Product info', outputs: '3-post sequence' },
  { id: 's19', name: 'Testimonial Post Generator', description: 'Customer words → credible social proof posts.', category: 'Commerce', inputs: 'Review or quote', outputs: 'Testimonial post' },
  { id: 's20', name: 'Image Prompt Generator', description: 'Art-directed prompts matching your visual identity.', category: 'Visual', inputs: 'Concept', outputs: '4 image prompts' },
];
