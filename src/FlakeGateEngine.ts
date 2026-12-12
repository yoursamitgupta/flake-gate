import type { FlakeDecision, FlakeGateResult, TestFailureContext } from './flake_types.ts';

const TRANSIENT_TRACE_RE =
  /TimeoutError|ETIMEDOUT|ECONNRESET|ECONNREFUSED|Target page, context or browser has been closed|Target page closed|SQLITE_BUSY|429 Too Many Requests/i;

const ASSERTION_TRACE_RE =
  /Expected value to be|AssertionError|expect\(received\)\.toBe|expect\(received\)\.toEqual|TypeError:|ReferenceError:|SyntaxError:/i;

/**
 * Sub-100ms System-1 CI/CD Flaky Test vs. Real Regression Classifier.
 * Fuses stack trace heuristics, git diff proximity, 30-day historical volatility,
 * and CI runner resource pressure into a deterministic gating decision.
 */
export class FlakeGateEngine {
  private readonly regressionThreshold = 0.30;
  private readonly highConfidenceFlakeThreshold = 0.78;

  public evaluateFailure(context: TestFailureContext): FlakeGateResult {
    const startTime = performance.now();
    const flakeProbability = this.calculateFlakeScore(context);
    const isRegression = flakeProbability < this.regressionThreshold;

    let choice: FlakeDecision;
    if (isRegression) {
      choice = 'BLOCK_REAL_REGRESSION';
    } else if (flakeProbability >= this.highConfidenceFlakeThreshold) {
      choice = 'AUTO_RETRY_FLAKE';
    } else {
      choice = 'QUARANTINE_AND_TICKET';
    }

    const latencyMs = parseFloat((performance.now() - startTime).toFixed(2));

    return {
      noul: isRegression,
      score: parseFloat(flakeProbability.toFixed(4)),
      choice,
      explanation: this.generateExplanation(choice, flakeProbability),
      latencyMs,
    };
  }

  private calculateFlakeScore(ctx: TestFailureContext): number {
    // Signal 1: Stack trace pattern heuristics (Async/infra timeouts vs Assertion/code errors)
    let stackTraceSignal = 0.5;
    if (TRANSIENT_TRACE_RE.test(ctx.stackTrace)) {
      stackTraceSignal = 0.92;
    } else if (ASSERTION_TRACE_RE.test(ctx.stackTrace)) {
      stackTraceSignal = 0.12;
    }

    // Signal 2: Git Diff proximity (Did code near this test or module change?)
    const fileStem = ctx.testIdentifier.split('#')[0].split('/').pop()?.replace(/\.(spec|test)\.[jt]sx?$/, '') ?? '';
    const diffTouchesTestArea = fileStem.length > 0 && ctx.gitDiffSummary.toLowerCase().includes(fileStem.toLowerCase());
    const diffDistanceSignal = diffTouchesTestArea ? 0.10 : 0.85;

    // Signal 3: Historical 30-day volatility weighting
    const historySignal = Math.min(Math.max(ctx.historicalFailureRate30d, 0.0), 1.0);

    // Signal 4: Runner CPU/memory contention pressure
    const pressureSignal = Math.min(Math.max(ctx.runnerResourceUtilization, 0.0), 1.0);

    const rawScore =
      stackTraceSignal * 0.42 +
      diffDistanceSignal * 0.30 +
      historySignal * 0.18 +
      pressureSignal * 0.10;

    return Math.min(Math.max(rawScore, 0.0), 1.0);
  }

  private generateExplanation(choice: FlakeDecision, score: number): string {
    switch (choice) {
      case 'BLOCK_REAL_REGRESSION':
        return `High likelihood of genuine regression (${((1 - score) * 100).toFixed(1)}% confidence). Stack trace indicates direct assertion/code failure in modified code path.`;
      case 'AUTO_RETRY_FLAKE':
        return `Transient infrastructure pattern detected (${(score * 100).toFixed(1)}% flake probability). Auto-retry authorized.`;
      case 'QUARANTINE_AND_TICKET':
        return `Ambiguous failure mode (${(score * 100).toFixed(1)}% flake probability). Test isolated from build gate; Jira/GitHub Issue generated.`;
    }
  }
}
