import { readFile, readdir, realpath, stat, mkdir, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const MAX_TEXT = 1_500_000;
const MAX_REPORT = 3_000_000;
export const PHASES = ['candidate', 'observed', 'specified', 'in progress', 'implemented', 'verified', 'blocked', 'unknown'];
const validSlug = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(value);
const digest = value => createHash('sha256').update(value).digest('hex');
const safeText = (value, max = 1500) => typeof value === 'string' ? value.slice(0, max) : '';
const dateValue = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
const nonnegative = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const exists = async value => { try { await stat(value); return true; } catch { return false; } };

export function parseCsv(text) {
  const records = []; let row = []; let field = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (char === ',' && !quoted) { row.push(field); field = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(field); if (row.some(cell => cell.trim())) records.push(row); row = []; field = '';
    } else field += char;
  }
  if (quoted) throw new Error('The inventory contains an unterminated quoted field.');
  row.push(field); if (row.some(cell => cell.trim())) records.push(row);
  if (!records.length) return [];
  const headers = records.shift().map(cell => cell.trim().replace(/^\uFEFF/, ''));
  if (!headers.includes('id') || !headers.includes('family') || !headers.includes('status')) throw new Error('The inventory needs id, family and status columns.');
  return records.map(cells => Object.fromEntries(headers.map((header, index) => [header, (cells[index] ?? '').trim()])));
}

export function parseAcceptance(text) {
  return text.split('\n').flatMap(line => {
    if (!/^\|\s*A\d+\b/.test(line)) return [];
    const cells = line.split(/(?<!\\)\|/).slice(1, -1).map(cell => cell.trim().replace(/\\\|/g, '|'));
    if (cells.length < 3) return [];
    const id = cells[0].match(/A\d+/)?.[0];
    const featureIds = [...cells[0].matchAll(/([A-Z]+)-(\d+(?:,\d+)*)/g)].flatMap(match => match[2].split(',').map(number => `${match[1]}-${number.padStart(3, '0')}`));
    return [{ id, featureIds, given: cells[1], expected: cells[2], requirements: ['P', 'T', 'E'].filter(flag => new RegExp(`\\b${flag}\\b`).test(cells[0])), status: 'unverified' }];
  });
}

export function extractEvidence(text) { return [...new Set(text.match(/\bev_[a-f0-9]{64}\b/g) ?? [])]; }

async function readWithin(root, relative, maxSize = MAX_TEXT) {
  if (!relative || path.isAbsolute(relative) || relative.split(/[\\/]/).some(part => part === '..' || part.startsWith('.'))) throw new Error('Path is not public.');
  const canonicalRoot = await realpath(root);
  const filename = await realpath(path.join(root, relative));
  if (!filename.startsWith(canonicalRoot + path.sep)) throw new Error('Path leaves its project.');
  const info = await stat(filename);
  if (!info.isFile() || info.size > maxSize) throw new Error('File unavailable or too large.');
  return { text: await readFile(filename, 'utf8'), modifiedAt: info.mtime.toISOString() };
}

async function publicDocuments(projectRoot) {
  const paths = ['README.md', 'api/README.md', 'web/README.md'];
  async function walk(relative, depth) {
    if (depth > 3) return;
    const entries = await readdir(path.join(projectRoot, relative), { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (entry.isSymbolicLink() || entry.name.startsWith('.') || ['private', 'raw', 'node_modules'].includes(entry.name)) continue;
      const child = `${relative}/${entry.name}`;
      if (entry.isDirectory()) await walk(child, depth + 1);
      else if (entry.isFile() && entry.name.endsWith('.md')) paths.push(child);
    }
  }
  await walk('research', 0);
  const docs = [];
  for (const relative of paths.sort()) {
    try {
      const result = await readWithin(projectRoot, relative);
      const title = result.text.match(/^#\s+(.+)$/m)?.[1] ?? path.basename(relative);
      const kind = /source-inventory|findings/.test(relative) ? 'Static & mixed findings' : /runtime-observations/.test(relative) ? 'Original observation' : /live-check/.test(relative) ? 'Live integration' : /scenarios\//.test(relative) ? 'Replica checks' : /acceptance|plan/.test(relative) ? 'Acceptance & plan' : 'Research record';
      docs.push({ id: Buffer.from(relative).toString('base64url'), path: relative, title, kind, modifiedAt: result.modifiedAt, evidenceIds: extractEvidence(result.text), content: result.text });
    } catch { /* Missing optional documents are not fabricated. */ }
  }
  return docs;
}

export function sanitizeReport(report, id, fallbackDate) {
  if (!report || typeof report !== 'object' || !Array.isArray(report.cases)) throw new Error('Not a scenario report.');
  const cases = report.cases.slice(0, 500).map(item => ({
    name: typeof item.case === 'string' && /^[a-z0-9][a-z0-9_-]{0,119}$/.test(item.case) ? item.case : 'unnamed-workflow', passed: item.passed === true,
    steps: nonnegative(item.steps), expectedSteps: nonnegative(item.expected_steps),
    evidenceId: /^ev_[a-f0-9]{64}$/.test(item.evidence_id) ? item.evidence_id : null,
    complete: item.completeness?.status === 'complete',
    equalityEligible: item.completeness?.equality_eligible === true,
    missingSections: (Array.isArray(item.completeness?.missing_sections) ? item.completeness.missing_sections : []).filter(value => ['events', 'dom', 'accessibility', 'url', 'screenshot', 'screenshots', 'network', 'console', 'storage', 'requests', 'responses', 'timings', 'performance', 'sources'].includes(value)),
    pageErrorCount: Array.isArray(item.page_errors) ? item.page_errors.length : 0,
    sourceStable: Array.isArray(item.source_changes) ? item.source_changes.length === 0 : null,
  }));
  const stateValues = Object.values(report.state_assertions ?? {}).filter(value => typeof value === 'boolean');
  return { id, checkedAt: dateValue(report.checked_at) ?? fallbackDate,
    passed: report.passed === true, cases, caseCount: cases.length, passedCases: cases.filter(item => item.passed).length,
    steps: cases.reduce((total, item) => total + item.steps, 0), expectedSteps: cases.reduce((total, item) => total + item.expectedSteps, 0),
    incompleteCases: cases.filter(item => !item.complete).length,
    stateAssertions: { total: stateValues.length, passed: stateValues.filter(Boolean).length },
    sourceStable: Array.isArray(report.source_changes) ? report.source_changes.length === 0 : null,
    skippedCount: Array.isArray(report.skipped_cases) ? report.skipped_cases.length : 0,
    // Deliberately omit arbitrary error text, URLs, bodies, traces and private capture paths.
    limits: ['Replica scenario checks; this is not an original-product comparison.', 'Provider delivery and OAuth are outside these browser runs.', 'Only the declared UI states and fixture assertions were exercised.'],
  };
}

async function browserRuns(projectRoot, warnings) {
  const root = path.join(projectRoot, 'evidence/private/replica-e2e');
  const canonicalProject = await realpath(projectRoot);
  const canonicalReports = await realpath(root).catch(() => null);
  if (!canonicalReports) return [];
  if (!canonicalReports.startsWith(canonicalProject + path.sep)) { warnings.push('Scenario reports outside the project were skipped.'); return []; }
  const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
  const runs = [];
  for (const entry of entries.filter(entry => entry.isDirectory() && /^\d{8}T\d{6}Z$/.test(entry.name)).sort((a, b) => b.name.localeCompare(a.name)).slice(0, 120)) {
    try {
      const result = await readWithin(root, `${entry.name}/report.json`, MAX_REPORT);
      runs.push(sanitizeReport(JSON.parse(result.text), entry.name, result.modifiedAt));
    } catch { warnings.push(`Scenario report ${entry.name} is incomplete or unreadable; it was excluded.`); }
  }
  return runs.sort((a, b) => b.checkedAt.localeCompare(a.checkedAt));
}

function references(text, documents) {
  return text.split(';').map(value => value.trim()).filter(Boolean).map(value => {
    const relative = value.match(/^[\w./-]+/)?.[0] ?? value;
    const doc = documents.find(item => item.path === relative);
    return { path: relative, documentId: doc?.id ?? null, kind: relative.endsWith('.md') ? 'document' : 'source' };
  });
}

export function buildFeatures(rows, documents, scenarios) {
  const used = new Set();
  return rows.map(row => {
    if (!/^[A-Z][A-Z0-9]*-\d{2,5}$/.test(row.id) || used.has(row.id)) throw new Error('Inventory IDs must be unique and use a project prefix plus number.');
    used.add(row.id);
    const warnings = [];
    let phase = PHASES.includes(row.status.toLowerCase()) ? row.status.toLowerCase() : 'unknown';
    if (phase === 'verified' && (!row.original_evidence || !row.replica_evidence || !row.acceptance_scenario)) {
      phase = 'unknown'; warnings.push('The inventory claims verification but is missing original, replica or acceptance references.');
    }
    return { id: row.id, name: row.family, phase, recordedStatus: row.status,
      gaps: row.gaps ?? '', originalRefs: references(row.original_evidence ?? '', documents),
      replicaRefs: references(row.replica_evidence ?? '', documents),
      acceptanceRef: row.acceptance_scenario ?? '', scenarios: scenarios.filter(item => item.featureIds.includes(row.id)), warnings };
  });
}

function reportedChecks(content) {
  // Counts are explicitly labelled "documented"; no tests are run by this reader.
  const api = content.match(/(\d+)\/(\d+) API tests/);
  const web = content.match(/(\d+)\/(\d+) frontend tests/);
  return { api: api ? { passed: +api[1], total: +api[2] } : null, web: web ? { passed: +web[1], total: +web[2] } : null };
}

async function projectData(repoRoot, slug) {
  const projectRoot = path.join(repoRoot, 'apps', slug);
  const canonicalApps = await realpath(path.join(repoRoot, 'apps'));
  if (!(await realpath(projectRoot)).startsWith(canonicalApps + path.sep)) throw new Error('Project leaves the workspace.');
  const warnings = [];
  const inventory = await readWithin(projectRoot, 'research/parity.csv');
  const documents = await publicDocuments(projectRoot);
  const doc = name => documents.find(item => item.path === name);
  const acceptance = parseAcceptance(doc('research/acceptance.md')?.content ?? '');
  const features = buildFeatures(parseCsv(inventory.text), documents, acceptance);
  const counts = Object.fromEntries(PHASES.map(phase => [phase, features.filter(item => item.phase === phase).length]));
  const runs = await browserRuns(projectRoot, warnings);
  const status = doc('research/status.md');
  const latestResearch = [...documents].sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt))[0];
  const source = doc('research/source-inventory.md')?.content ?? '';
  const finding = doc('research/findings.md')?.content ?? '';
  const version = finding.match(/\bSuperhuman\s+([\d.]+)\s+is installed/)?.[1] ?? null;
  const build = source.match(/build\/([a-f0-9]{12,})\.page\.js/)?.[1] ?? null;
  const name = slug.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
  const revision = digest(inventory.text + documents.map(item => item.content).join('\n') + JSON.stringify(runs.map(run => [run.id, run.passed, run.steps])));
  return { id: slug, name, description: doc('README.md')?.content.split('\n').find(line => /^Objective:/.test(line))?.replace(/^Objective:\s*/, '') ?? `Application reconstruction in apps/${slug}`,
    target: { desktopVersion: version, webBuild: build, originalUrl: source.match(/against the authenticated `([^`]+)`/)?.[1] ?? null },
    appUrl: slug === 'superhuman' ? 'http://127.0.0.1:5173' : null,
    inventoryPath: `apps/${slug}/research/parity.csv`, inventoryUpdatedAt: inventory.modifiedAt,
    updatedAt: latestResearch?.modifiedAt ?? inventory.modifiedAt, revision, counts,
    features, acceptance, runs, documents: documents.map(({ content, ...metadata }) => metadata),
    checks: reportedChecks(status?.content ?? ''), statusDocumentId: status?.id ?? null,
    evidenceCount: new Set(documents.flatMap(item => item.evidenceIds)).size,
    warnings: [...warnings, ...features.flatMap(item => item.warnings.map(warning => `${item.id}: ${warning}`))],
    completionRule: 'A verified family requires original behavior evidence, replica checks and concrete acceptance scenarios. Passing implementation tests alone does not establish parity.',
  };
}

export async function readWorkspace(repoRoot) {
  const entries = await readdir(path.join(repoRoot, 'apps'), { withFileTypes: true });
  const projects = []; const warnings = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !validSlug(entry.name) || !await exists(path.join(repoRoot, 'apps', entry.name, 'research/parity.csv'))) continue;
    try { projects.push(await projectData(repoRoot, entry.name)); }
    catch (error) { warnings.push(`${entry.name}: ${safeText(error.message, 180)}`); }
  }
  return { generatedAt: new Date().toISOString(), refreshSeconds: 15, repository: 'https://github.com/TheoGeneralGC/Reverse-engineering', projects, warnings };
}

export async function readDocument(repoRoot, projectId, documentId) {
  if (!validSlug(projectId) || !/^[A-Za-z0-9_-]{1,400}$/.test(documentId)) return null;
  const projectRoot = path.join(repoRoot, 'apps', projectId);
  const appsRoot = await realpath(path.join(repoRoot, 'apps'));
  const canonicalProject = await realpath(projectRoot).catch(() => null);
  if (!canonicalProject?.startsWith(appsRoot + path.sep)) return null;
  const docs = await publicDocuments(projectRoot);
  return docs.find(doc => doc.id === documentId) ?? null;
}

export async function saveSnapshot(historyRoot, workspace) {
  await mkdir(historyRoot, { recursive: true, mode: 0o700 });
  const filename = path.join(historyRoot, 'history.json');
  let history;
  try { history = JSON.parse(await readFile(filename, 'utf8')); if (!Array.isArray(history)) history = []; }
  catch { history = []; }
  let changed = false;
  for (const project of workspace.projects) {
    const prior = history.findLast(item => item.projectId === project.id);
    if (prior?.revision === project.revision) continue;
    const phases = Object.fromEntries(project.features.map(feature => [feature.id, feature.phase]));
    const changes = prior ? project.features.filter(feature => prior.phases?.[feature.id] !== feature.phase).map(feature => ({ id: feature.id, from: prior.phases?.[feature.id] ?? 'new', to: feature.phase })) : [];
    history.push({ projectId: project.id, capturedAt: workspace.generatedAt, revision: project.revision,
      total: project.features.length, counts: project.counts, phases, changes });
    changed = true;
  }
  history = history.slice(-1000);
  if (changed) {
    const temp = path.join(historyRoot, 'history.next.json');
    await writeFile(temp, JSON.stringify(history, null, 2) + '\n', { mode: 0o600 });
    await rename(temp, filename);
  }
  return history;
}
