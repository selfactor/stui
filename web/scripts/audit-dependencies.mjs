import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { patchBundledGlobs } from './patch-bundled-globs.mjs';

export function classifyAudit(report) {
  const counts = report.metadata?.vulnerabilities;
  if (report.error || !report.advisories || !counts) throw new Error('Incomplete dependency audit');
  const advisories = Object.values(report.advisories);
  const total = counts.info + counts.low + counts.moderate + counts.high + counts.critical;
  if (advisories.length !== total) throw new Error('Dependency audit count mismatch');
  return { upstreamFindings: total, blocked: [...new Set(advisories.map(advisory => advisory.module_name))].sort() };
}

function main() {
  const bundledProof = patchBundledGlobs({ checkOnly: true });
  const result = spawnSync('pnpm', ['audit', '--json'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, shell: process.platform === 'win32' });
  if (result.error?.code === 'ENOENT') throw new Error('Run through pnpm run audit:dependencies');
  if (result.error || result.signal || ![0, 1].includes(result.status)) throw new Error('Dependency audit failed to complete');
  const report = JSON.parse(result.stdout);
  const at = process.argv.indexOf('--report');
  if (at >= 0) {
    if (!process.argv[at + 1]) throw new Error('Missing audit report path');
    writeFileSync(process.argv[at + 1], JSON.stringify(report, null, 2) + '\n');
  }
  const verdict = classifyAudit(report);
  console.log(JSON.stringify({ ...verdict, bundledGlobMitigation: bundledProof }));
  if (verdict.blocked.length) process.exitCode = 1;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
