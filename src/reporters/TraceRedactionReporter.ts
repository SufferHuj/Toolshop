import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { redactTrace } from './redactTrace';

export default class TraceRedactionReporter implements Reporter {
  private failed = false;

  onTestEnd(_test: TestCase, result: TestResult): void {
    // Playwright does not await onTestEnd. Remove unsafe attachments before
    // handing control to the next reporter, including on invalid archives.
    result.attachments = result.attachments.filter((attachment) => {
      if (attachment.name !== 'trace') return true;
      try {
        if (attachment.path) {
          if (basename(attachment.path) !== 'trace.zip') throw new Error('Unexpected trace path');
          delete attachment.body;
          const raw = readFileSync(attachment.path);
          unlinkSync(attachment.path);
          writeFileSync(attachment.path, redactTrace(raw), { flag: 'wx' });
        } else if (attachment.body) {
          attachment.body = Buffer.from(redactTrace(attachment.body));
        } else {
          throw new Error('Missing trace data');
        }
        return true;
      } catch {
        this.failed = true;
        console.error('Trace redaction failed. Trace excluded from reports.');
        return false;
      }
    });
  }

  onEnd() {
    if (this.failed) return Promise.resolve({ status: 'failed' as const });
  }
}
