import { FlakeGateEngine } from '../src/index.ts';
import type { TestFailureContext } from '../src/index.ts';

const SAMPLES: Array<{ label: string; expectedNoul: boolean; ctx: TestFailureContext }> = [
  {
    label: 'Transient timeout on untouched module',
    expectedNoul: false,
    ctx: {
      testIdentifier: 'checkout.spec.ts#renders_cart',
      stackTrace: 'TimeoutError: page.click: Timeout 30000ms exceeded',
      gitDiffSummary: 'src/docs/changelog.md',
      historicalFailureRate30d: 0.25,
      executionDurationMs: 30120,
      runnerResourceUtilization: 0.92,
    },
  },
  {
    label: 'Assertion failure in modified auth module',
    expectedNoul: true,
    ctx: {
      testIdentifier: 'auth.spec.ts#rejects_expired_jwt',
      stackTrace: 'AssertionError: expect(received).toBe(401) Received: 200',
      gitDiffSummary: 'src/auth/jwt.ts',
      historicalFailureRate30d: 0.01,
      executionDurationMs: 140,
      runnerResourceUtilization: 0.25,
    },
  },
];

const engine = new FlakeGateEngine();
const latencies: number[] = [];
let correct = 0;
const iterations = 1000;

for (let i = 0; i < iterations; i++) {
  for (const s of SAMPLES) {
    const res = engine.evaluateFailure(s.ctx);
    latencies.push(res.latencyMs);
    if (res.noul === s.expectedNoul) correct++;
  }
}

latencies.sort((a, b) => a - b);
console.log('=== flake-gate Benchmark ===');
console.log(`Total Evaluations : ${latencies.length}`);
console.log(`p50 Latency       : ${latencies[Math.floor(latencies.length * 0.5)].toFixed(3)} ms`);
console.log(`p95 Latency       : ${latencies[Math.floor(latencies.length * 0.95)].toFixed(3)} ms`);
console.log(`Accuracy          : ${((correct / latencies.length) * 100).toFixed(2)}%`);
