import { Check, Circle, CircleDashed, CircleDot, Ban, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { phaseLabels } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Phase, Counts } from '@/types';

export function PhaseBadge({ phase }: { phase: Phase }) {
  const Icon = phase === 'verified' ? Check : phase === 'candidate' ? CircleDashed : phase === 'blocked' ? Ban : phase === 'unknown' ? TriangleAlert : CircleDot;
  return <Badge variant="outline" className={cn('phase-badge', `phase-${phase.replaceAll(' ', '-')}`)}><Icon aria-hidden="true" />{phaseLabels[phase]}</Badge>;
}
export function EvidenceDot({ present }: { present: boolean }) {
  return <span className={cn('evidence-marker', present && 'is-present')}><Circle aria-hidden="true" size={12} fill={present ? 'currentColor' : 'none'} />{present ? 'Linked' : 'Unrecorded'}</span>;
}
export function PhaseBar({ counts, total }: { counts: Counts; total: number }) {
  const ordered: Phase[] = ['verified', 'implemented', 'in progress', 'specified', 'observed', 'candidate', 'blocked', 'unknown'];
  return <div className="phase-bar" role="img" aria-label={ordered.filter(phase => counts[phase]).map(phase => `${counts[phase]} ${phaseLabels[phase]}`).join(', ') || 'No features recorded'}>
    {ordered.filter(phase => counts[phase] > 0).map(phase => <span key={phase} className={`segment-${phase.replaceAll(' ', '-')}`} style={{ flex: counts[phase] / Math.max(total, 1) }} title={`${counts[phase]} ${phaseLabels[phase]}`} />)}
  </div>;
}
