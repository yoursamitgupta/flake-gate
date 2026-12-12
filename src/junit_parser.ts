export interface ParsedJUnitFailure {
  testIdentifier: string;
  stackTrace: string;
  executionDurationMs: number;
}

/**
 * Lightweight zero-dependency parser for JUnit / Playwright XML failure entries.
 */
export function parseJUnitFailures(xml: string): ParsedJUnitFailure[] {
  const failures: ParsedJUnitFailure[] = [];
  const testcaseRe = /<testcase\b([^>]*)>([\s\S]*?)<\/testcase>/gi;

  let match: RegExpExecArray | null;
  while ((match = testcaseRe.exec(xml)) !== null) {
    const attrs = match[1];
    const body = match[2];
    const failureMatch = /<(?:failure|error)\b[^>]*>([\s\S]*?)<\/(?:failure|error)>/i.exec(body);
    if (!failureMatch) continue;

    const classname = /\bclassname="([^"]*)"/i.exec(attrs)?.[1] ?? 'unknown';
    const name = /\bname="([^"]*)"/i.exec(attrs)?.[1] ?? 'unnamed';
    const timeSec = parseFloat(/\btime="([^"]*)"/i.exec(attrs)?.[1] ?? '0');

    failures.push({
      testIdentifier: `${classname}#${name}`,
      stackTrace: failureMatch[1].trim(),
      executionDurationMs: Number.isFinite(timeSec) ? Math.round(timeSec * 1000) : 0,
    });
  }

  return failures;
}
