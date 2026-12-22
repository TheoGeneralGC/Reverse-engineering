import type { Phase } from '@/types';

export const phases: Phase[] = ['candidate', 'observed', 'specified', 'in progress', 'implemented', 'verified', 'blocked', 'unknown'];
export const phaseLabels: Record<Phase, string> = { candidate: 'Discovery', observed: 'Observed', specified: 'Specified', 'in progress': 'In progress', implemented: 'Implemented', verified: 'Parity verified', blocked: 'Blocked', unknown: 'Needs review' };
export const phaseDescriptions: Record<Phase, string> = {
  candidate: 'Identified in the inventory; investigation and implementation remain open.',
  observed: 'Original behavior has been recorded; implementation has not been declared complete.',
  specified: 'A concrete behavior and acceptance specification is recorded.',
  'in progress': 'Partial implementation or comparison is underway. The inventory does not quantify how much of this family is complete.',
  implemented: 'Implementation is recorded; original-product comparison still needs verification.',
  verified: 'The inventory explicitly records original evidence, replica checks and acceptance references. See the linked evidence for scope.',
  blocked: 'The inventory explicitly records a blocked feature.',
  unknown: 'The recorded status cannot be reliably interpreted. Review the inventory.',
};
export function relativeTime(value: string) {
  const difference = Math.max(0, Date.now() - new Date(value).getTime());
  if (difference < 60_000) return 'just now';
  if (difference < 3_600_000) return `${Math.floor(difference / 60_000)}m ago`;
  if (difference < 86_400_000) return `${Math.floor(difference / 3_600_000)}h ago`;
  return `${Math.floor(difference / 86_400_000)}d ago`;
}
export function fullDate(value: string) { return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Los_Angeles' }).format(new Date(value)); }
export function shortDate(value: string) { return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' }).format(new Date(value)); }
export function titleCase(value: string) { return value.replace(/[-_]/g, ' ').replace(/\b\w/g, character => character.toUpperCase()); }
