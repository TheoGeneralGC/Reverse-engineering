import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, CheckCheck, CircleAlert, Copy, FileText, GitCompareArrows, Link2, LoaderCircle, TestTube2 } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { PhaseBadge } from './status';
import { phaseDescriptions, fullDate, titleCase } from '@/lib/format';
import type { Detail, Project, Reference, Scenario, Run } from '@/types';
const DocumentReader = lazy(() => import('./document-reader'));

export function ScenarioList({ scenarios }: { scenarios: Scenario[] }) {
  if (!scenarios.length) return <div className="empty-inline"><CircleAlert size={18} /><p>No matching acceptance scenarios are recorded yet.</p></div>;
  return <div className="scenario-list">{scenarios.map(scenario => <details key={scenario.id} className="scenario-item">
    <summary><span className="mono scenario-id">{scenario.id}</span><span>{scenario.given}</span><Badge variant="outline">Unverified</Badge></summary>
    <div className="scenario-body"><span className="eyebrow">Expected result</span><p>{scenario.expected}</p><div className="scenario-tags">{scenario.requirements.includes('P') && <Badge variant="secondary">Provider access</Badge>}{scenario.requirements.includes('T') && <Badge variant="secondary">Approved test participants</Badge>}{scenario.requirements.includes('E') && <Badge variant="secondary">Original entitlement</Badge>}</div><p className="caption">A scenario definition is a requirement, not a passing result.</p></div>
  </details>)}</div>;
}

function References({ title, refs, openDocument }: { title: string; refs: Reference[]; openDocument: (id: string) => void }) {
  return <section className="detail-section"><h3>{title}</h3>{refs.length ? <div className="reference-list">{refs.map((ref, index) => ref.documentId
    ? <button type="button" className="reference-link" key={`${ref.path}-${index}`} onClick={() => openDocument(ref.documentId!)}><FileText size={16} aria-hidden="true" /><span>{ref.path}</span><ArrowUpRight size={14} aria-hidden="true" /></button>
    : <div key={`${ref.path}-${index}`} className="reference-code"><TestTube2 size={16} aria-hidden="true" /><code>{ref.path}</code><Badge variant="secondary">Source reference</Badge></div>)}</div>
    : <p className="muted">No references recorded in the feature inventory.</p>}<p className="caption">Links identify supporting records. They do not independently certify full coverage.</p></section>;
}

export function RunDetail({ run }: { run: Run }) {
  return <div className="run-detail"><div className="run-summary-grid"><div><strong>{run.passedCases}<span>/{run.caseCount}</span></strong><small>Workflows passed</small></div><div><strong>{run.steps}<span>/{run.expectedSteps}</span></strong><small>Captured steps</small></div><div><strong>{run.incompleteCases}</strong><small>Incomplete captures</small></div></div>
    <div className="notice"><GitCompareArrows size={18} /><div><strong>Replica behavior check</strong><p>This run does not compare the reconstruction with the original. Capture completeness and passing assertions are separate.</p></div></div>
    <h3 className="detail-heading">Workflow results</h3><div className="check-cases">{run.cases.map((check, index) => <details key={`${check.name}-${index}`} className="check-case"><summary><span className={check.passed ? 'check-ok' : 'check-fail'}>{check.passed ? <CheckCheck size={16} /> : <CircleAlert size={16} />}</span><span>{titleCase(check.name)}</span><span className="mono muted">{check.steps}/{check.expectedSteps}</span></summary><div className="case-body"><p><strong>Capture:</strong> {check.complete ? 'Complete within declared scope' : `Incomplete${check.missingSections.length ? `: missing ${check.missingSections.join(', ')}` : ''}`}</p><p><strong>Comparison eligible:</strong> {check.equalityEligible ? 'Capture eligible; no comparison is asserted' : 'No'}</p><p><strong>Page errors:</strong> {check.pageErrorCount}</p>{check.evidenceId && <EvidenceId id={check.evidenceId} />}</div></details>)}</div>
    <section className="detail-section"><h3>Coverage limits</h3><ul className="plain-list">{run.limits.map(limit => <li key={limit}>{limit}</li>)}</ul><p className="caption">Source manifest: {run.sourceStable === true ? 'stable during this run' : run.sourceStable === false ? 'changed during this run' : 'not recorded'}. Persisted assertions: {run.stateAssertions.passed}/{run.stateAssertions.total}. Skipped cases: {run.skippedCount}.</p></section>
  </div>;
}

function EvidenceId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => { if (!copied) return; const timer = setTimeout(() => setCopied(false), 2000); return () => clearTimeout(timer); }, [copied]);
  return <div className="evidence-id"><code>{id}</code><Button size="icon-sm" variant="ghost" aria-label="Copy evidence ID" onClick={async () => { try { await navigator.clipboard.writeText(id); setCopied(true); } catch { setError(true); } }}>{copied ? <CheckCheck /> : <Copy />}</Button><span className="sr-only" role="status">{copied ? 'Evidence ID copied' : error ? 'Copy unavailable. Select the ID to copy it.' : ''}</span></div>;
}


export function DetailPanel({ detail, project, setDetail, onCloseFocus }: { detail: Detail; project: Project; setDetail: (detail: Detail) => void; onCloseFocus: () => void }) {
  const retained = useRef(detail);
  useEffect(() => { if (detail) retained.current = detail; }, [detail]);
  const displayed = detail ?? retained.current;
  const feature = displayed?.kind === 'feature' ? project.features.find(item => item.id === displayed.id) : null;
  const doc = displayed?.kind === 'document' ? project.documents.find(item => item.id === displayed.id) : null;
  const run = displayed?.kind === 'run' ? project.runs.find(item => item.id === displayed.id) : null;
  const openDoc = (id: string) => setDetail({ kind: 'document', id, back: feature?.id ?? detail?.back });
  return <Sheet open={!!detail} onOpenChange={open => { if (!open) setDetail(null); }}><SheetContent className="detail-sheet" onCloseAutoFocus={event => { event.preventDefault(); onCloseFocus(); }}>
    <SheetHeader className="detail-header">{detail?.back && <Button className="back-button" variant="ghost" size="sm" onClick={() => setDetail({ kind: 'feature', id: detail.back! })}><ArrowLeft />Back to {detail.back}</Button>}
      <div className="detail-kicker">{feature ? <><span className="mono">{feature.id}</span><PhaseBadge phase={feature.phase} /></> : doc ? <><FileText size={16} /><span>Research record</span></> : run ? <><TestTube2 size={16} /><span>Browser check</span></> : <span>Project record</span>}</div>
      <SheetTitle className="detail-title">{feature?.name ?? doc?.title ?? (run ? `Run ${run.id}` : 'Record unavailable')}</SheetTitle>
      <SheetDescription>{feature ? phaseDescriptions[feature.phase] : doc ? doc.path : run ? `${fullDate(run.checkedAt)} PT · ${run.passed ? 'Passed' : 'Failed or interrupted'}` : 'The record may have changed. Close this panel and refresh.'}</SheetDescription>
    </SheetHeader>
    <div className="detail-scroll">{feature && <Tabs defaultValue="overview" key={feature.id}><TabsList className="detail-tabs" variant="line"><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="scenarios">Acceptance <span className="tab-count">{feature.scenarios.length}</span></TabsTrigger><TabsTrigger value="evidence">Evidence</TabsTrigger></TabsList>
      <TabsContent value="overview"><section className="detail-section"><h3>Remaining work & known limits</h3><p className="gap-copy">{feature.gaps || 'No remaining-work description is recorded. This is a documentation gap, not evidence that the feature is complete.'}</p></section>
        {feature.warnings.map(warning => <div className="notice warning" key={warning}><CircleAlert /><p>{warning}</p></div>)}
        <div className="completion-gates"><h3>Parity requirements</h3><div><FileText size={16} /><span>Original behavior record</span><Badge variant="outline">{feature.originalRefs.length ? 'Linked' : 'Needed'}</Badge></div><div><TestTube2 size={16} /><span>Replica implementation checks</span><Badge variant="outline">{feature.replicaRefs.length ? 'Linked' : 'Needed'}</Badge></div><div><GitCompareArrows size={16} /><span>Whole-family comparison</span><Badge variant="outline">{feature.phase === 'verified' ? 'Recorded verified' : 'Open'}</Badge></div></div>
        <p className="caption">Recorded status: <code>{feature.recordedStatus}</code>. Source: <code>{project.inventoryPath}</code>. A linked record is not a passed parity requirement.</p>
        <Button variant="outline" className="w-full mt-5" onClick={() => { const acceptance = project.documents.find(item => item.path === 'research/acceptance.md'); if (acceptance) openDoc(acceptance.id); }} disabled={!project.documents.some(item => item.path === 'research/acceptance.md')}><Link2 />Read the acceptance specification<ArrowUpRight /></Button>
      </TabsContent><TabsContent value="scenarios"><p className="caption mb-4">These are proposed acceptance definitions. Matching browser workflow names do not mark them passed.</p><ScenarioList scenarios={feature.scenarios} /></TabsContent><TabsContent value="evidence"><References title="Original references" refs={feature.originalRefs} openDocument={openDoc} /><References title="Replica references" refs={feature.replicaRefs} openDocument={openDoc} /></TabsContent>
    </Tabs>}{doc && <Suspense fallback={<div className="reader-loading" role="status"><LoaderCircle className="spin" />Loading research reader…</div>}><DocumentReader project={project} id={doc.id} openDocument={openDoc} /></Suspense>}{run && <RunDetail run={run} />}</div>
  </SheetContent></Sheet>;
}
