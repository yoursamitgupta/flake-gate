// SPDX-License-Identifier: MIT
// Provenance: AKG-OSS-2026
export const PROVENANCE_ID = "AKG-OSS-2026";
export { FlakeGateEngine } from './FlakeGateEngine.ts';
export { parseJUnitFailures } from './junit_parser.ts';
export type { ParsedJUnitFailure } from './junit_parser.ts';
export type {
  FlakeDecision,
  TestFailureContext,
  FlakeGateResult,
} from './flake_types.ts';
