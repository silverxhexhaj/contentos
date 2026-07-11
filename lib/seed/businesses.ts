import type { BizId, SeedBrandSettings, SeedBusiness, SeedBusinessCore } from './types';

// BIZ
const BIZ_CORE: Record<BizId, SeedBusinessCore> = {
  personal: { id: 'personal', name: 'Silver Xhexhaj', short: 'SX', color: '#3f4a54', industry: 'Personal brand', site: 'silverxhexhaj.com', handle: 'silverxhexhaj', caption: 'Personal', followers: '9.4k' },
  vento: { id: 'vento', name: 'Vento Caffè', short: 'V', color: '#7c5c3e', industry: 'Coffee subscription', site: 'ventocaffe.com', handle: 'ventocaffe', caption: 'Coffee subscription', followers: '12.4k' },
  limited: { id: 'limited', name: 'LimitedLabs', short: 'L', color: '#101013', industry: 'AI agency · brand · software', site: 'limitedlabs.io', handle: 'limitedlabs', caption: 'AI agency', followers: '7.1k' },
  amvisa: { id: 'amvisa', name: 'Amvisa', short: 'A', color: '#b45309', industry: 'Home & kitchen marketplace', site: 'amvisa.shop', handle: 'amvisa.shop', caption: 'Home e-commerce', followers: '18.9k' },
};

// BS
const BRAND_SETTINGS: Record<BizId, SeedBrandSettings> = {
  vento: {
    summary: 'Specialty coffee subscription roasting weekly in Tirana, shipping across the Balkans within 48h of roast.',
    mission: 'Make the morning ritual sacred again — fresh, traceable coffee without the snobbery.',
    style: 'Warm, sensory, unhurried. Albanian first, English second. Short sentences. Zero jargon.',
    colors: ['#7c5c3e', '#c89f6f', '#2f2a25', '#f5efe6'],
    font: 'Canela (display) · Geist (UI)',
    tones: ['Warm', 'Sensory', 'Unhurried'],
    aud: [
      { n: 'Urban professionals 25–40', d: 'Ritual seekers who value convenience + quality' },
      { n: 'Home-brew hobbyists', d: 'Gear owners who care about origin and recipes' },
    ],
    kw: ['pjekje e freskët', 'single-origin', 'ritual', '48h roast-to-door'],
    avoid: ['cheap', 'deal', 'instant', 'discount'],
    ctas: ['Abonohu →', 'Provo pjekjen e korrikut', 'Zbulo origjinën'],
    tagGroups: [
      { n: 'Core', tags: '#kafe #specialtycoffee #ventocaffe' },
      { n: 'Ritual', tags: '#morningritual #coffeelovers #shqipëri' },
    ],
    prompts: ['Weekly roast drop announcement', 'Subscriber story format', 'Brew guide — 3 steps'],
    pillars: [
      { n: 'Ritual & lifestyle', pct: 40 },
      { n: 'Coffee education', pct: 30 },
      { n: 'Origin stories', pct: 20 },
      { n: 'Offers & drops', pct: 10 },
    ],
    offers: [
      { n: 'July Roast Drop — Yirgacheffe', d: 'Monthly subscription · €18/bag', s: 'Live' },
      { n: 'Starter kit: V60 + first bag', d: 'One-time · €39', s: 'Live' },
      { n: 'Gift subscription — 3 months', d: 'Prepaid · €52', s: 'Draft' },
    ],
    accounts: [
      { pl: 'ig', h: '@ventocaffe', f: '12.4k' },
      { pl: 'tt', h: '@ventocaffe', f: '3.1k' },
      { pl: 'fb', h: 'Vento Caffè', f: '8.2k' },
      { pl: 'yt', h: 'Vento Caffè', f: '940' },
    ],
    examples: [
      'E shtunë, ora 7:40. Filxhani i parë nga pjekja e së enjtes.\n\nYirgacheffe këtë javë — luleshtrydhe, bergamot, dhe ajo ëmbëlsia që s\'ka nevojë për sheqer.\n\nRituali yt i mëngjesit meriton kafe të pjekur këtë javë, jo këtë vit.\n\nAbonohu → linku në bio ☕',
      'Kafeja jote ka një datë. Jo "best before 2027" — por "u poq të enjten".\n\n48 orë nga pjekja në derën tënde. Kaq.\n\nProvo pjekjen e korrikut →',
    ],
  },
  limited: {
    summary: 'AI agency building agents, brand systems and content ops for B2B clients across Europe.',
    mission: 'Give small teams the output of big ones — automation with taste.',
    style: 'Sharp, confident, numbers-first. English. Short paragraphs, concrete claims, no hype words.',
    colors: ['#101013', '#565d6b', '#0b7e85', '#eceef2'],
    font: 'Geist · Geist Mono',
    tones: ['Confident', 'Direct', 'Technical'],
    aud: [
      { n: 'B2B founders & CMOs', d: 'Want outcomes and proof, allergic to agency fluff' },
      { n: 'Ops leads', d: 'Evaluate tooling, care about integration detail' },
    ],
    kw: ['AI agents', 'workflow', 'shipped', 'case study', '2 weeks'],
    avoid: ['revolutionary', 'game-changing', 'synergy', '🚀'],
    ctas: ['Book a workflow audit', 'See the case study', 'Steal this playbook'],
    tagGroups: [
      { n: 'Authority', tags: '#aiagents #automation #b2b' },
      { n: 'Culture', tags: '#agencylife #buildinpublic' },
    ],
    prompts: ['Case study teardown format', 'Contrarian take on AI news', 'Hiring post — culture first'],
    pillars: [
      { n: 'Case studies', pct: 35 },
      { n: 'POV & takes', pct: 30 },
      { n: 'Process & playbooks', pct: 20 },
      { n: 'Culture & hiring', pct: 15 },
    ],
    offers: [
      { n: 'Workflow audit', d: 'Fixed scope · €1.5k', s: 'Live' },
      { n: 'AI agent sprint', d: '2 weeks · €9k', s: 'Live' },
      { n: 'Content ops retainer', d: 'Monthly · €3k', s: 'Live' },
    ],
    accounts: [
      { pl: 'li', h: 'LimitedLabs', f: '2.4k' },
      { pl: 'x', h: '@limitedlabs', f: '5.6k' },
    ],
    examples: [
      'A client asked us to "add AI" to their content workflow.\n\nWe removed 11 steps instead.\n\nBefore: 14 steps, 3 tools, 2 approvals, 6 days per campaign.\nAfter: 3 steps, 1 pipeline, same approvals, 4 hours.\n\nThe AI part took 2 weeks to build. The removing part took one honest meeting.\n\nCase study in the comments.',
      'Most "AI transformations" fail at the same step: nobody wrote down how the work actually happens today.\n\nWe spend the first week of every sprint just mapping reality. Boring? Yes. Also the only reason the next 2 weeks work.',
    ],
  },
  amvisa: {
    summary: 'E-commerce marketplace for home products — kitchen, personal care, small appliances. Built for busy households.',
    mission: 'Make the home easier to run, one clever product at a time.',
    style: 'Helpful, warm, practical. Albanian-first. Lists and numbers. Always lead with the problem solved.',
    colors: ['#b45309', '#e3a361', '#2e2620', '#faf4ee'],
    font: 'Geist',
    tones: ['Helpful', 'Warm', 'Practical'],
    aud: [
      { n: 'Housewives & home managers 28–50', d: 'Value time saved, trust reviews and demos' },
      { n: 'Gift buyers', d: 'Seasonal spikes, bundle-friendly' },
    ],
    kw: ['kursen kohë', 'praktike', 'garanci', 'dërgesa falas'],
    avoid: ['luxury', 'premium pricing', 'jargon'],
    ctas: ['Bli tani →', 'Shiko ofertën', 'Porosit sot'],
    tagGroups: [
      { n: 'Core', tags: '#kuzhina #shtëpia #amvisa' },
      { n: 'Deals', tags: '#oferta #homehacks' },
    ],
    prompts: ['Product demo — problem first', 'Para & pas format', 'Weekly deal roundup'],
    pillars: [
      { n: 'Product utility', pct: 40 },
      { n: 'Home hacks', pct: 25 },
      { n: 'Social proof', pct: 20 },
      { n: 'Offers', pct: 15 },
    ],
    offers: [
      { n: 'Summer Refresh — 20% off kitchen', d: 'Campaign · ends Jul 20', s: 'Live' },
      { n: 'Free shipping week', d: 'Sitewide · Jul 8–14', s: 'Live' },
      { n: 'Blender + scale bundle', d: 'Bundle · €49', s: 'Draft' },
    ],
    accounts: [
      { pl: 'ig', h: '@amvisa.shop', f: '18.9k' },
      { pl: 'tt', h: '@amvisa', f: '11.2k' },
      { pl: 'fb', h: 'Amvisa', f: '24.6k' },
      { pl: 'yt', h: 'Amvisa', f: '1.8k' },
    ],
    examples: [
      '15 minuta çdo mëngjes duke pritur që hekuri të ngrohet? ⏱️\n\nKy hekur me avull arrin temperaturën në 30 sekonda:\n\n1. Mbush me ujë\n2. Prit gjysmë minute\n3. Gati\n\nKursen ~90 minuta në javë. Garanci 2 vjet, dërgesa falas.\n\nBli tani → linku në bio',
      'Para: 3 tenxhere, 40 minuta, lavamani plot.\nPas: 1 tigan, 15 minuta, zero rrëmujë.\n\nTigani multifunksional që zëvendëson gjysmën e kuzhinës. Praktike, jo luks.\n\nShiko ofertën →',
    ],
  },
  personal: {
    summary: 'Founder building Vento, LimitedLabs and Amvisa in public — sharing the systems behind running 3 brands with AI.',
    mission: 'Prove one person + AI can run world-class content for multiple companies.',
    style: 'First person, honest, specific numbers. English-first with Albanian moments. No guru energy.',
    colors: ['#3f4a54', '#94a3ad', '#101315', '#f2f4f4'],
    font: 'Geist',
    tones: ['Honest', 'Specific', 'Curious'],
    aud: [
      { n: 'Founders & operators', d: 'Want repeatable systems, not motivation' },
      { n: 'Albanian tech community', d: 'Local relevance, building-in-public' },
    ],
    kw: ['build in public', 'system', 'context', '90 minutes a day'],
    avoid: ['hustle', 'grind', 'passive income'],
    ctas: ['Follow the build →', 'Steal this template', 'Reply with your stack'],
    tagGroups: [{ n: 'Core', tags: '#buildinpublic #contentops #aitools' }],
    prompts: ['Weekly numbers recap', 'Lesson from a failure', 'System breakdown post'],
    pillars: [
      { n: 'Build in public', pct: 40 },
      { n: 'AI systems', pct: 30 },
      { n: 'Lessons & stories', pct: 20 },
      { n: 'Coffee side quests', pct: 10 },
    ],
    offers: [
      { n: 'Brand-context template', d: 'Free download', s: 'Live' },
      { n: 'Content system walkthrough', d: 'YouTube series', s: 'Draft' },
    ],
    accounts: [
      { pl: 'x', h: '@silverxhexhaj', f: '9.4k' },
      { pl: 'li', h: 'Silver Xhexhaj', f: '4.2k' },
      { pl: 'yt', h: 'Silver Xhexhaj', f: '1.1k' },
    ],
    examples: [
      'I run content for 3 brands in 90 minutes a day.\n\nNot because I\'m fast. Because the context lives in the system, not in my head.\n\nEvery brand has a file: voice, pillars, offers, audience. The AI reads it before every post. I just approve.\n\nThe template is free — link below.',
      'This week\'s numbers, no filter:\n\n- Vento: 3 posts, 1 flopped (carousel, too long)\n- LimitedLabs: 2 posts, 1 booked call\n- Amvisa: 4 posts, best week yet\n\nLesson: the post I almost didn\'t publish performed best. Again.',
    ],
  },
};

// BIZ merged with BS — each business carries its full brand context.
export const BUSINESSES: Record<BizId, SeedBusiness> = {
  personal: { ...BIZ_CORE.personal, ...BRAND_SETTINGS.personal },
  vento: { ...BIZ_CORE.vento, ...BRAND_SETTINGS.vento },
  limited: { ...BIZ_CORE.limited, ...BRAND_SETTINGS.limited },
  amvisa: { ...BIZ_CORE.amvisa, ...BRAND_SETTINGS.amvisa },
};
