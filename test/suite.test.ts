import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FlakeGateEngine, parseJUnitFailures } from '../src/index.ts';

describe('flake-gate', () => {
  const engine = new FlakeGateEngine();

  it('blocks real assertion regressions in modified code paths', () => {
    const res = engine.evaluateFailure({
      testIdentifier: 'billing.spec.ts#charges_tax',
      stackTrace: 'AssertionError: expect(received).toBe(108) Received: 100',
      gitDiffSummary: 'src/billing/taxCalculator.ts',
      historicalFailureRate30d: 0.02,
      executionDurationMs: 210,
      runnerResourceUtilization: 0.3,
    });
    assert.equal(res.noul, true);
    assert.equal(res.choice, 'BLOCK_REAL_REGRESSION');
    assert.ok(res.latencyMs < 100);
  });

  it('auto-retries high-confidence transient infra flakes', () => {
    const res = engine.evaluateFailure({
      testIdentifier: 'search.spec.ts#loads_results',
      stackTrace: 'TimeoutError: ECONNRESET while connecting to upstream',
      gitDiffSummary: 'README.md',
      historicalFailureRate30d: 0.65,
      executionDurationMs: 30010,
      runnerResourceUtilization: 0.95,
    });
    assert.equal(res.noul, false);
    assert.equal(res.choice, 'AUTO_RETRY_FLAKE');
  });

  it('quarantines ambiguous failures without blocking pipeline', () => {
    const res = engine.evaluateFailure({
      testIdentifier: 'profile.spec.ts#updates_avatar',
      stackTrace: 'Unknown element state mismatch',
      gitDiffSummary: 'src/footer/links.tsx',
      historicalFailureRate30d: 0.25,
      executionDurationMs: 4200,
      runnerResourceUtilization: 0.5,
    });
    assert.equal(res.noul, false);
    assert.equal(res.choice, 'QUARANTINE_AND_TICKET');
  });

  it('parses JUnit XML failure testcases', () => {
    const xml = `<testsuite name="e2e">
      <testcase classname="auth.spec.ts" name="login" time="1.25">
        <failure message="Timeout">TimeoutError: waiting for selector</failure>
      </testcase>
      <testcase classname="home.spec.ts" name="renders" time="0.2"/>
    </testsuite>`;
    const parsed = parseJUnitFailures(xml);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].testIdentifier, 'auth.spec.ts#login');
    assert.equal(parsed[0].executionDurationMs, 1250);
  });
});
