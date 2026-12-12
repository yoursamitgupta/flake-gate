#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { FlakeGateEngine, parseJUnitFailures } from '../src/index.ts';
import type { TestFailureContext } from '../src/index.ts';

const args = process.argv.slice(2);
const command = args[0] ?? 'help';
const engine = new FlakeGateEngine();

if (command === 'evaluate') {
  const json = args[1];
  if (!json) {
    console.error('Usage: flake-gate evaluate \'<TestFailureContext JSON>\'');
    process.exit(1);
  }
  const ctx = JSON.parse(json) as TestFailureContext;
  const result = engine.evaluateFailure(ctx);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.noul ? 2 : 0);
}

if (command === 'junit') {
  const xmlPath = args[1];
  const diffSummary = args[2] ?? '';
  if (!xmlPath) {
    console.error('Usage: flake-gate junit <path/to/junit.xml> [gitDiffSummary]');
    process.exit(1);
  }
  const xml = readFileSync(xmlPath, 'utf8');
  const failures = parseJUnitFailures(xml);
  const results = failures.map((f) => ({
    testIdentifier: f.testIdentifier,
    ...engine.evaluateFailure({
      testIdentifier: f.testIdentifier,
      stackTrace: f.stackTrace,
      gitDiffSummary: diffSummary,
      historicalFailureRate30d: 0.1,
      executionDurationMs: f.executionDurationMs,
      runnerResourceUtilization: 0.5,
    }),
  }));
  console.log(JSON.stringify(results, null, 2));
  process.exit(results.some((r) => r.noul) ? 2 : 0);
}

console.log(`flake-gate — Sub-100ms CI/CD Flaky Test vs. Real Regression Classifier

Commands:
  evaluate '<json>'            Classify a TestFailureContext payload
  junit <file.xml> [gitDiff]   Parse JUnit XML failures and classify each test
`);
