export type FlakeDecision =
  | 'AUTO_RETRY_FLAKE'
  | 'BLOCK_REAL_REGRESSION'
  | 'QUARANTINE_AND_TICKET';

export interface TestFailureContext {
  testIdentifier: string;
  stackTrace: string;
  gitDiffSummary: string;
  historicalFailureRate30d: number;
  executionDurationMs: number;
  /** CPU/Memory pressure index from 0.0 to 1.0 */
  runnerResourceUtilization: number;
}

export interface FlakeGateResult {
  /** True if execution must be halted (Real Regression). */
  noul: boolean;
  /** Calibrated probability of being a FLAKE (1.0 = highly flaky). */
  score: number;
  choice: FlakeDecision;
  explanation: string;
  latencyMs: number;
}
