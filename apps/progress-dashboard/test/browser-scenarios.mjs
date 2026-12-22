// Repeatable UI checks against the local dashboard. Invokes the pinned REA CLI.
// Never opens the original app or calls mail, Calendar or model providers.
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const app = path.join(root, 'apps/progress-dashboard');
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const output = path.join(app, 'evidence/private', stamp);
await mkdir(output, { recursive: true, mode: 0o700 });
const selector = value => ({ kind: 'css', selector: value });
const role = (value, name) => value === 'heading' ? selector(`h1:has-text(${JSON.stringify(name)})`) : ({ kind: 'role', role: value, name });
const wait = (id, locator, state = 'visible') => ({ step_id: id, action: 'wait_for', locator: typeof locator === 'string' ? selector(locator) : locator, state, timeout_ms: 10_000 });
const click = (id, locator) => ({ step_id: id, action: 'click', locator: typeof locator === 'string' ? selector(locator) : locator, timeout_ms: 10_000 });
const fill = (id, locator, value) => ({ step_id: id, action: 'fill', locator, value: { source: 'literal', value }, timeout_ms: 10_000 });
const base = {
  browser: { mode: 'launch', executable_path: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' },
  start_url: { url: 'http://127.0.0.1:4310/?project=superhuman&view=overview' },
  environment: { viewport: { width: 1440, height: 1000, device_scale_factor: 1 }, locale: 'en-US', timezone: 'America/Los_Angeles', color_scheme: 'light', reduced_motion: 'reduce', service_workers: 'block' },
  capture: { at_end: ['screenshot', 'dom', 'accessibility', 'url'], events: ['page-errors'], after_each_step: ['dom', 'accessibility', 'url'] },
};
const desktop = [
  wait('overview-ready', role('heading', 'Superhuman')),
  click('explore-features', role('button', 'Explore all features')),
  wait('inventory-table', '.feature-table tbody tr:nth-child(21)'),
  fill('search-calendar', role('textbox', 'Search features'), 'calendar'),
  wait('one-result', '.result-count:has-text("Showing 1 of 21")'),
  click('open-calendar', '.feature-name[href*="feature=SH-011"]'),
  wait('feature-detail', '[data-slot="sheet-title"]:has-text("Calendar availability")'),
  click('acceptance-tab', role('tab', 'Acceptance 2')),
  click('expand-acceptance', 'summary:has-text("A22")'),
  wait('acceptance-result', '.scenario-body:visible:has-text("Visible range")'),
  click('evidence-tab', role('tab', 'Evidence')),
  click('live-record', role('button', 'research/calendar-live-check.md')),
  wait('live-record-loaded', '.markdown h1:has-text("Controlled Calendar and Meet")'),
  click('back-to-feature', role('button', 'Back to SH-011')),
  click('close-feature', role('button', 'Close')),
  wait('focus-restored', '.feature-name[href*="feature=SH-011"]:focus'),
  click('clear-search', role('button', 'Clear feature search')),
  click('filter-status', role('combobox', 'Filter by feature status')),
  click('discovery-filter', role('option', 'Discovery (5)')),
  wait('five-discovery-results', '.result-count:has-text("Showing 5 of 21")'),
  click('open-evidence', 'nav[aria-label="Project"] a[href*="view=evidence"]'),
  wait('run-list-ready', '.run-row:first-child'),
  click('inspect-latest-run', '.run-row:first-child'),
  wait('run-summary', '.run-summary-grid'),
  click('inspect-reply-all', '.check-case summary:has-text("Reply All")'),
  wait('capture-limit-visible', '.case-body:visible:has-text("Incomplete: missing events")'),
  click('close-run', role('button', 'Close')),
  click('activity-view', 'nav[aria-label="Project"] a[href*="view=activity"]'),
  wait('history-snapshot', '.snapshot:first-child'),
  click('all-projects', 'nav[aria-label="Workspace"] a'),
  wait('project-card', '.project-card h2:has-text("Superhuman")'),
  click('return-to-project', '.project-card'),
  wait('overview-again', role('button', 'Explore all features')),
  click('dark-theme', role('button', 'Use dark theme')),
  wait('dark-theme-applied', 'html.dark'),
  click('light-theme', role('button', 'Use light theme')),
  wait('light-theme-applied', 'html:not(.dark)'),
];
const mobile = [
  wait('mobile-overview', role('heading', 'Superhuman')),
  click('mobile-menu', role('button', 'Open navigation')),
  wait('mobile-nav', '.mobile-sidebar'),
  click('mobile-features', '.mobile-sidebar nav[aria-label="Project"] a[href*="view=features"]'),
  wait('navigation-closed', '.mobile-sidebar', 'hidden'),
  fill('mobile-search', role('textbox', 'Search features'), 'SH-004'),
  wait('mobile-one-result', '.result-count:has-text("Showing 1 of 21")'),
  click('mobile-open-feature', '.feature-name[href*="feature=SH-004"]'),
  wait('mobile-drawer', '[data-slot="sheet-title"]:has-text("Compose reply forward")'),
  click('mobile-close', role('button', 'Close')),
  wait('mobile-focus-restored', '.feature-name[href*="feature=SH-004"]:focus'),
  click('mobile-menu-again', role('button', 'Open navigation')),
  click('mobile-overview-link', '.mobile-sidebar nav[aria-label="Project"] a[href*="view=overview"]'),
  wait('mobile-overview-restored', role('heading', 'Superhuman')),
];

async function hashSources() {
  const files = [];
  async function walk(directory) {
    for (const entry of await readdir(path.join(app, directory), { withFileTypes: true })) {
      if (['node_modules', 'dist', 'evidence'].includes(entry.name) || entry.name.startsWith('.')) continue;
      const relative = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(relative);
      else if (entry.isFile()) files.push(relative);
    }
  }
  await walk('');
  const hash = createHash('sha256');
  for (const relative of files.sort()) { hash.update(relative); hash.update(await readFile(path.join(app, relative))); }
  return hash.digest('hex');
}
const results = [];
for (const [name, actions, viewport] of [['desktop', desktop, { width: 1440, height: 1000, device_scale_factor: 1 }], ['mobile', mobile, { width: 390, height: 844, device_scale_factor: 1 }]]) {
  const scenario = { ...base, environment: { ...base.environment, viewport }, actions };
  const scenarioFile = path.join(output, `${name}.scenario.json`);
  await writeFile(scenarioFile, JSON.stringify(scenario, null, 2));
  const before = await hashSources();
  const child = spawn('npm', ['run', '--silent', 'rea', '--', 'capture-browser-scenario', scenarioFile, '--json'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = ''; let stderr = ''; child.stdout.on('data', data => stdout += data); child.stderr.on('data', data => stderr += data);
  const timer = setTimeout(() => child.kill('SIGTERM'), 160_000);
  const exitCode = await new Promise(resolve => child.on('close', resolve)); clearTimeout(timer);
  await writeFile(path.join(output, `${name}.json`), stdout); await writeFile(path.join(output, `${name}.stderr.txt`), stderr);
  let record; try { record = JSON.parse(stdout); } catch { throw new Error(`No completed REA evidence for ${name}. Inspect owned browser cleanup before continuing: ${output}`); }
  const result = record.normalized_result ?? {}; const steps = result.steps ?? [];
  const failed = steps.filter(step => step.status !== 'completed').map(step => ({ step: step.step_id, status: step.status, error: step.error }));
  const pageErrors = (result.events?.items ?? []).filter(item => item.kind === 'page-error');
  const after = await hashSources();
  const screenshots = [];
  for (const step of steps) {
    const image = step.artifacts?.screenshot;
    if (image?.state === 'captured') { const filename = `${name}-${step.step_id}.png`; await writeFile(path.join(output, filename), Buffer.from(image.value.data_base64, 'base64')); screenshots.push(filename); }
  }
  const summary = { name, passed: exitCode === 0 && steps.length === actions.length + 1 && !failed.length && !pageErrors.length && before === after, evidenceId: record.evidence_id, steps: steps.length, expectedSteps: actions.length + 1, failed, pageErrorCount: pageErrors.length, completeness: result.completeness, cleanup: result.browser?.cleanup, screenshots, sourceBefore: before, sourceAfter: after, error: record.error ?? null };
  results.push(summary); console.log(JSON.stringify(summary));
  if (!summary.passed) break;
}
await writeFile(path.join(output, 'summary.json'), JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2));
console.log(`Evidence: ${output}`);
if (results.length !== 2 || results.some(result => !result.passed)) process.exitCode = 1;
