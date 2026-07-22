// Ritual registry — the catalog of "things the agent does when you're not
// looking". Only `available: true` rituals actually execute; the rest are
// honest "Coming soon" placeholders so the catalog looks alive but truthful.

export interface RitualDefinition {
  type: string;
  label: string;
  description: string;
  group: string;
  available: boolean;
}

export const RITUAL_DEFINITIONS: RitualDefinition[] = [
  {
    type: 'repurpose-winners',
    label: 'Repurpose Winners',
    group: 'Cross-platform',
    description: 'Turns your best post into a fresh draft for another platform.',
    available: true,
  },
  // Clearly-marked coming-soon entries (available: false):
  {
    type: 'weekly-analytics',
    label: 'Weekly Analytics',
    group: 'Cross-platform',
    description: 'A weekly digest of what published and what worked.',
    available: false,
  },
  {
    type: 'morning-brief',
    label: 'Morning Brief',
    group: 'Daily',
    description: 'A morning summary of today’s schedule and pending reviews.',
    available: false,
  },
];

/** Look up a definition by type. */
export function ritualDefinition(type: string): RitualDefinition | undefined {
  return RITUAL_DEFINITIONS.find((d) => d.type === type);
}

/** True when a ritual type exists and is actually implemented. */
export function isRitualAvailable(type: string): boolean {
  return ritualDefinition(type)?.available === true;
}
