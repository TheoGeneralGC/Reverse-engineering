import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseCsv, parseAcceptance, extractEvidence, sanitizeReport, buildFeatures, readWorkspace, readDocument, saveSnapshot } from '../server/data.mjs';
import { createApi } from '../server/api.mjs';

const evidenceId = `ev_${'a'.repeat(64)}`;
const csv = 'id,family,status,original_evidence,acceptance_scenario,replica_evidence,gaps\r\nAA-001,Compose,in progress,research/original.md,research/acceptance.md,research/check.md,Comparison open\r\nAA-002,Teams,candidate,,,,Entitlement unknown\r\n';
async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 're-dashboard-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const project = path.join(root, 'apps/alpha');
  await mkdir(path.join(project, 'research'), { recursive: true });
  await mkdir(path.join(project, 'evidence/private/replica-e2e/20261027T010000Z'), { recursive: true });
  await writeFile(path.join(project, 'README.md'), '# Alpha\nObjective: Reconstruct the observed application.\n');
  await writeFile(path.join(project, 'research/parity.csv'), csv);
  await writeFile(path.join(project, 'research/original.md'), `# Original observations\n${evidenceId}\n`);
  await writeFile(path.join(project, 'research/acceptance.md'), '| A01 / AA-001,002 P,T | Compose test mail | Correct recipients |\n');
  await writeFile(path.join(project, 'research/status.md'), '# Status\n12/12 API tests and 8/9 frontend tests passed.\n');
  await writeFile(path.join(project, '.env'), 'PRIVATE_SENTINEL=never-expose');
  await writeFile(path.join(project, 'evidence/private/secret.md'), 'PRIVATE_SENTINEL');
  await writeFile(path.join(project, 'evidence/private/replica-e2e/20261027T010000Z/report.json'), JSON.stringify({ checked_at: '2026-10-27T01:00:00Z', passed: true, cases: [{ case: 'draft-save', passed: true, steps: 3, expected_steps: 3, evidence_id: evidenceId, completeness: { status: 'incomplete', equality_eligible: false, missing_sections: ['events'] }, response: { secret: 'PRIVATE_SENTINEL' }, page_errors: ['PRIVATE_SENTINEL'] }], source_changes: [], state_assertions: { persisted: true } }));
  return { root, project };
}

test('CSV preserves quoted commas, escaped quotes, Unicode and multiline fields', () => {
  const rows = parseCsv('\uFEFFid,family,status,gaps\r\nAA-001,"Compose, reply",in progress,"Line one\nLine two: ""café"""\r\n');
  assert.equal(rows.length, 1); assert.equal(rows[0].family, 'Compose, reply'); assert.equal(rows[0].gaps, 'Line one\nLine two: "café"');
});
test('malformed CSV and missing required columns do not produce reassuring empty totals', () => {
  assert.throws(() => parseCsv('id,family,status\nAA-001,"unfinished,in progress'), /unterminated/);
  assert.throws(() => parseCsv('name,value\nA,B'), /needs id/);
});
test('acceptance shorthand maps every feature and remains an unverified requirement', () => {
  const result = parseAcceptance('| A03 / SH-001,017 P | Switch accounts | No data crosses |\n| A04 / SH-002 E,T | Open split | Correct count |');
  assert.deepEqual(result[0].featureIds, ['SH-001', 'SH-017']); assert.deepEqual(result[0].requirements, ['P']); assert.equal(result[0].status, 'unverified');
  assert.deepEqual(result[1].requirements, ['T', 'E']);
});
test('linked references never automatically promote partial work to verified parity', () => {
  const rows = parseCsv(csv); const features = buildFeatures(rows, [], []);
  assert.equal(features[0].phase, 'in progress'); assert.equal(features[0].originalRefs.length, 1); assert.equal(features[0].replicaRefs.length, 1);
});
test('verification claims without all three references are flagged, and unknown statuses remain unknown', () => {
  const rows = parseCsv('id,family,status,original_evidence,replica_evidence\nAA-001,Compose,verified,original.md,check.md\nAA-002,Teams,almost done,,');
  const features = buildFeatures(rows, [], []);
  assert.equal(features[0].phase, 'unknown'); assert.equal(features[0].warnings.length, 1); assert.equal(features[1].phase, 'unknown');
});
test('duplicate feature IDs invalidate an inventory rather than double counting it', () => {
  assert.throws(() => buildFeatures(parseCsv('id,family,status\nAA-001,One,candidate\nAA-001,Two,candidate'), [], []), /unique/);
});
test('evidence IDs are exact, unique and not inferred from shorter digests', () => {
  assert.deepEqual(extractEvidence(`${evidenceId} ${evidenceId} ev_1234 ev_${'z'.repeat(64)}`), [evidenceId]);
});
test('private browser results expose only allowlisted fields, with completeness distinct from assertions', () => {
  const report = sanitizeReport({ passed: true, cookies: 'PRIVATE_SENTINEL', limits: ['PRIVATE_SENTINEL'], cases: [{ case: 'check', passed: true, steps: 4, expected_steps: 4, evidence_id: evidenceId, completeness: { status: 'incomplete', equality_eligible: false, missing_sections: ['events', 'PRIVATE_SENTINEL@secret.test'] }, page_errors: ['PRIVATE_SENTINEL'], url: 'PRIVATE_SENTINEL', screenshot: 'PRIVATE_SENTINEL' }] }, 'run', '2026-10-27T00:00:00.000Z');
  assert.equal(report.passedCases, 1); assert.equal(report.incompleteCases, 1); assert.equal(report.cases[0].pageErrorCount, 1);
  assert.equal(report.cases[0].equalityEligible, false); assert(!JSON.stringify(report).includes('PRIVATE_SENTINEL')); assert.deepEqual(report.cases[0].missingSections, ['events']);
});
test('workspace discovery reads inventories, definitions and documented counts without constructing the app', async t => {
  const { root } = await fixture(t); await mkdir(path.join(root, 'apps/progress-dashboard'), { recursive: true });
  const workspace = await readWorkspace(root); assert.equal(workspace.projects.length, 1);
  const project = workspace.projects[0]; assert.equal(project.id, 'alpha'); assert.equal(project.features.length, 2); assert.equal(project.acceptance.length, 1); assert.equal(project.counts['in progress'], 1); assert.equal(project.counts.candidate, 1); assert.equal(project.counts.verified, 0);
  assert.deepEqual(project.checks, { api: { passed: 12, total: 12 }, web: { passed: 8, total: 9 } });
  assert.equal(project.runs[0].incompleteCases, 1); assert(!JSON.stringify(workspace).includes('PRIVATE_SENTINEL'));
});
test('document reader rejects private paths, encoded traversal and symlinks outside the app', async t => {
  const { root, project } = await fixture(t);
  await writeFile(path.join(root, 'outside.md'), 'PRIVATE_SENTINEL'); await symlink(path.join(root, 'outside.md'), path.join(project, 'research/escape.md'));
  for (const candidate of ['.env', 'evidence/private/secret.md', '../outside.md', 'research/escape.md']) assert.equal(await readDocument(root, 'alpha', Buffer.from(candidate).toString('base64url')), null);
  assert.equal(await readDocument(root, '../alpha', 'anything'), null);
  const doc = await readDocument(root, 'alpha', Buffer.from('research/original.md').toString('base64url')); assert(doc.content.includes(evidenceId));
});
test('malformed reports are visible as warnings without hiding the valid run', async t => {
  const { root, project } = await fixture(t); const directory = path.join(project, 'evidence/private/replica-e2e/20261027T020000Z'); await mkdir(directory);
  await writeFile(path.join(directory, 'report.json'), '{incomplete');
  const { projects: [result] } = await readWorkspace(root); assert.equal(result.runs.length, 1); assert.match(result.warnings[0], /incomplete or unreadable/);
});
test('a malformed project does not remove other projects from the workspace', async t => {
  const { root } = await fixture(t); const bad = path.join(root, 'apps/beta/research'); await mkdir(bad, { recursive: true }); await writeFile(path.join(bad, 'parity.csv'), 'bad,header\n1,2');
  const workspace = await readWorkspace(root); assert.equal(workspace.projects.length, 1); assert.equal(workspace.warnings.length, 1); assert.match(workspace.warnings[0], /^beta:/);
});
test('snapshots begin at observation time, deduplicate refreshes and preserve status transitions', async t => {
  const { root, project } = await fixture(t); const historyRoot = path.join(root, '.local/dashboard');
  let workspace = await readWorkspace(root); let history = await saveSnapshot(historyRoot, workspace); assert.equal(history.length, 1); assert.deepEqual(history[0].changes, []);
  history = await saveSnapshot(historyRoot, workspace); assert.equal(history.length, 1);
  await writeFile(path.join(project, 'research/parity.csv'), csv.replace('AA-002,Teams,candidate', 'AA-002,Teams,in progress'));
  workspace = await readWorkspace(root); history = await saveSnapshot(historyRoot, workspace); assert.equal(history.length, 2); assert.deepEqual(history[1].changes, [{ id: 'AA-002', from: 'candidate', to: 'in progress' }]);
  const stored = await readFile(path.join(historyRoot, 'history.json'), 'utf8'); assert(!stored.includes('PRIVATE_SENTINEL'));
});
test('API serves same-origin read-only data and rejects foreign origins, hosts and writes', async t => {
  const { root } = await fixture(t); const handler = createApi({ root });
  const origin = 'http://127.0.0.1:4310';
  const invoke = async (options = {}) => {
    const response = { statusCode: 200, setHeader() {}, end(body) { this.body = JSON.parse(body); } };
    await handler({ url: '/api/dashboard', method: 'GET', ...options, headers: { host: '127.0.0.1:4310', ...options.headers } }, response);
    return response;
  };
  const good = await invoke(); assert.equal(good.statusCode, 200); assert.equal(good.body.projects[0].id, 'alpha');
  assert.equal((await invoke({ headers: { origin } })).statusCode, 200);
  assert.equal((await invoke({ headers: { origin: 'https://foreign.example.test' } })).statusCode, 403);
  assert.equal((await invoke({ headers: { host: 'foreign.example.test' } })).statusCode, 403);
  assert.equal((await invoke({ method: 'POST' })).statusCode, 405);
  assert.equal((await invoke({ url: `/api/projects/alpha/documents/${Buffer.from('.env').toString('base64url')}` })).statusCode, 404);
});
