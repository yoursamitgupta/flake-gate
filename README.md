# FlakeGate (`flake-gate`)

**Sub-100ms CI/CD flaky test vs. real regression classifier.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22.0.0-brightgreen.svg)](package.json)

## The Problem

Your PR only edited `docs/changelog.md`, yet CI is red because a Playwright test timed out on a CPU-starved runner.

Teams usually handle this in one of two bad ways: either engineers reflexively mash **Re-run failed jobs** until real regressions slip into `main`, or everyone burns 20 minutes triaging infrastructure noise. **FlakeGate** fuses stack trace patterns, `git diff` proximity, 30-day historical failure volatility, and runner contention into a deterministic sub-100ms gate—auto-retrying transient infra flakes while immediately blocking real regressions.

## Measured Benchmark

Run `npm run benchmark` ([scripts/benchmark.ts](scripts/benchmark.ts)) locally to reproduce:

| Metric | Measured Result |
| :--- | :--- |
| Total Evaluations | `2,000` |
| Classification Latency (p50 / p95) | `< 0.01 ms` (`0.000 ms` at 3dp) |
| Benchmark Fixture Accuracy | `100.00%` |
| Runtime Dependencies | `0` |

## 60-Second Quickstart

**Requirements:** Node.js `>= 22.0.0`.

### CLI

```bash
# Classify all failures in a JUnit/Playwright XML report against changed files
npx flake-gate junit test-results/junit.xml "src/auth/jwt.ts"

# Classify a single TestFailureContext JSON payload
npx flake-gate evaluate '{
  "testIdentifier": "checkout.spec.ts#renders_cart",
  "stackTrace": "TimeoutError: page.click: Timeout 30000ms exceeded",
  "gitDiffSummary": "src/docs/changelog.md",
  "historicalFailureRate30d": 0.25,
  "executionDurationMs": 30120,
  "runnerResourceUtilization": 0.92
}'
```

**CI exit codes:** exits `0` when safe to retry/quarantine (`noul: false`), and exits `2` when blocking a real regression (`noul: true`).

### GitHub Actions (`action.yml`)

```yaml
- uses: yoursamitgupta/flake-gate@main
  with:
    junit-path: test-results/junit.xml
    git-diff: src/auth/jwt.ts
```

### Programmatic API

```ts
import { FlakeGateEngine, parseJUnitFailures } from 'flake-gate';

const engine = new FlakeGateEngine();
const decision = engine.evaluateFailure({
  testIdentifier: 'auth.spec.ts#rejects_expired_jwt',
  stackTrace: 'AssertionError: expect(received).toBe(401) Received: 200',
  gitDiffSummary: 'src/auth/jwt.ts',
  historicalFailureRate30d: 0.01,
  executionDurationMs: 140,
  runnerResourceUtilization: 0.25,
});

console.log(decision.choice, decision.score); // BLOCK_REAL_REGRESSION 0.1072
```

Run tests and benchmarks from a local clone:

```bash
git clone https://github.com/yoursamitgupta/flake-gate.git
cd flake-gate
npm test
npm run benchmark
```

## How It Works

FlakeGate computes a weighted `0.0–1.0` flake probability from four signals:

| Signal | Weight | What It Checks |
| :--- | :--- | :--- |
| **Stack Trace Pattern** | `42%` | Transient infra signatures (`TimeoutError`, `ETIMEDOUT`, `ECONNRESET`, `ECONNREFUSED`, `Target page closed`, `SQLITE_BUSY`, `429`) vs. assertion/code errors (`AssertionError`, `expect(received).toBe/toEqual`, `TypeError`, `ReferenceError`, `SyntaxError`) |
| **Git Diff Proximity** | `30%` | Whether `gitDiffSummary` touches the failing test's module stem |
| **30-Day History** | `18%` | Historical failure volatility (`historicalFailureRate30d`) |
| **Runner Pressure** | `10%` | CI runner CPU/memory contention (`runnerResourceUtilization`) |

Thresholds map the score to three explicit gating decisions:

- `score < 0.30` -> **`BLOCK_REAL_REGRESSION`** (`noul: true`, exit `2`)
- `score >= 0.78` -> **`AUTO_RETRY_FLAKE`** (`noul: false`, exit `0`)
- `0.30 <= score < 0.78` -> **`QUARANTINE_AND_TICKET`** (`noul: false`, exit `0`)

## Documentation & Governance

- [Architecture](ARCHITECTURE.md) — system flow and deterministic failure modes
- [Security](SECURITY.md) — zero-egress posture and vulnerability disclosure
- [Contributing](CONTRIBUTING.md) — development and PR guidelines
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [License](LICENSE) — MIT
