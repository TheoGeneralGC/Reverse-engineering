// Copies the official shadcn/ui MIT-licensed registry components into this app.
// No original application assets or implementation are used by the dashboard.
import { mkdir, writeFile } from 'node:fs/promises';
const components = ['button', 'badge', 'card', 'input', 'table', 'tabs', 'sheet', 'separator', 'select', 'tooltip', 'progress', 'skeleton'];
for (const component of components) {
  const response = await fetch(`https://ui.shadcn.com/r/styles/new-york-v4/${component}.json`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`shadcn registry ${component}: ${response.status}`);
  const item = await response.json();
  const file = item.files.find(file => file.path.endsWith(`/${component}.tsx`));
  if (!file || typeof file.content !== 'string') throw new Error(`Missing ${component} component`);
  await mkdir(new URL('../src/components/ui/', import.meta.url), { recursive: true });
  const source = file.content.replace(/from "cn"/g, 'from "@/lib/utils"').replace(/transition-all/g, 'transition-[color,background-color,border-color,box-shadow,opacity]');
  await writeFile(new URL(`../src/components/ui/${component}.tsx`, import.meta.url), source);
  console.log(`shadcn/ui: ${component}`);
}
