import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyAudit } from './audit-dependencies.mjs';

function report(advisories = {}) {
  const counts = { info: 0, low: 0, moderate: 0, high: 0, critical: 0 };
  for (const advisory of Object.values(advisories)) counts[advisory.severity] += 1;
  return { advisories, metadata: { vulnerabilities: counts } };
}

test('a clean audit passes and every reported finding blocks', () => {
  assert.deepEqual(classifyAudit(report()), { upstreamFindings: 0, blocked: [] });
  const verdict = classifyAudit(report({
    1: { module_name: 'braces', severity: 'moderate' },
    2: { module_name: 'micromatch', severity: 'moderate' },
  }));
  assert.equal(verdict.upstreamFindings, 2);
  assert.deepEqual(verdict.blocked, ['braces', 'micromatch']);
});

test('missing or inconsistent audit data cannot pass', () => {
  assert.throws(() => classifyAudit({ error: { message: 'registry unavailable' } }), /Incomplete/);
  const mismatch = report(); mismatch.metadata.vulnerabilities.moderate++;
  assert.throws(() => classifyAudit(mismatch), /count mismatch/);
});
