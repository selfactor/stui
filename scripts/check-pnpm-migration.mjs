import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fail = [];
const packages = [
  '.', 'web', 'pet', 'telemetry-ingest', 'telemetry-stats', 'extensions/vscode',
  'integrations/bridge-core', 'integrations/dingtalk-bridge', 'integrations/feishu-bridge',
  'integrations/telegram-bridge', 'integrations/wecom-bridge', 'integrations/weixin-bridge',
  'npm/stui', 'npm/runtime-sdk', 'crates/engine/extension-host', 'docs/examples/whalenet-reuse',
];
for (const dir of packages) {
  if (existsSync(join(root, dir, 'package-lock.json'))) fail.push(`package-lock.json present: ${dir}`);
}
if (!existsSync(join(root, 'pnpm-workspace.yaml'))) fail.push('pnpm-workspace.yaml missing');
if (!existsSync(join(root, 'pnpm-lock.yaml'))) fail.push('pnpm-lock.yaml missing');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (!/^pnpm@\d/.test(pkg.packageManager ?? '')) fail.push('root package.json packageManager must pin pnpm');
if (pkg.workspaces) fail.push('root package.json must not declare npm workspaces');
if (pkg.overrides) fail.push('root package.json overrides belong in pnpm-workspace.yaml');
for (const dir of packages.slice(1)) {
  const member = JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf8'));
  if (member.overrides) fail.push(`overrides belong in pnpm-workspace.yaml: ${dir}`);
}
const workflowDir = join(root, '.github/workflows');
for (const file of readdirSync(workflowDir)) {
  const text = readFileSync(join(workflowDir, file), 'utf8');
  if (text.includes('npm ci')) fail.push(`npm ci in .github/workflows/${file}`);
  if (text.includes('package-lock')) fail.push(`package-lock reference in .github/workflows/${file}`);
}
const contributing = readFileSync(join(root, 'CONTRIBUTING.md'), 'utf8');
if (contributing.includes('npm ci')) fail.push('npm ci in CONTRIBUTING.md');
if (fail.length) {
  for (const line of fail) console.error(line);
  process.exit(1);
}
console.log('pnpm migration guard ok');
