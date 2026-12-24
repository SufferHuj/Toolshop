import { rmSync } from 'node:fs';
import path from 'node:path';

const DIRS_TO_CLEAN = ['allure-results', 'playwright-report', 'test-results'];

for (const dir of DIRS_TO_CLEAN) {
  const fullPath = path.resolve(process.cwd(), dir);
  rmSync(fullPath, { recursive: true, force: true });
}
