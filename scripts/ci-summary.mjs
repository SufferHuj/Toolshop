import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const mode = process.argv[2] ?? 'summary';
const resultsDir = path.resolve(process.cwd(), process.argv[3] ?? 'allure-results');

function loadAllureResults(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => file.endsWith('-result.json'))
    .map((file) => {
      try {
        return JSON.parse(readFileSync(path.join(dir, file), 'utf-8'));
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function buildStepSummary(dir) {
  const results = loadAllureResults(dir);
  const byLayer = new Map();

  for (const item of results) {
    const layerLabel = (item.labels ?? []).find((l) => l.name === 'layer')?.value ?? 'unclassified';
    if (!byLayer.has(layerLabel)) {
      byLayer.set(layerLabel, { passed: 0, failed: 0, broken: 0, skipped: 0, total: 0 });
    }
    const bucket = byLayer.get(layerLabel);
    const status = item.status ?? 'broken';
    if (status === 'passed') bucket.passed += 1;
    else if (status === 'failed') bucket.failed += 1;
    else if (status === 'skipped') bucket.skipped += 1;
    else bucket.broken += 1;
    bucket.total += 1;
  }

  const totals = { passed: 0, failed: 0, broken: 0, skipped: 0, total: 0 };
  const rows = [];

  for (const [layer, counts] of [...byLayer.entries()].sort()) {
    totals.passed += counts.passed;
    totals.failed += counts.failed;
    totals.broken += counts.broken;
    totals.skipped += counts.skipped;
    totals.total += counts.total;
    rows.push(
      `| \`${layer}\` | ${counts.passed} | ${counts.failed} | ${counts.broken} | ${counts.skipped} | **${counts.total}** |`,
    );
  }

  const reportUrl = process.env.PAGES_REPORT_URL ?? 'https://sufferhuj.github.io/Toolshop/';
  const lines = [
    '## Toolshop QA Automation — Execution Summary',
    '',
    '| Layer | Passed | Failed | Broken | Skipped | Total |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
    ...rows,
    `| **Total** | **${totals.passed}** | **${totals.failed}** | **${totals.broken}** | **${totals.skipped}** | **${totals.total}** |`,
    '',
    `- Live Allure Report (GitHub Pages): ${reportUrl}`,
    '',
  ];

  const markdown = lines.join('\n');
  console.log(markdown);

  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`, 'utf-8');
  }
}

function writeAllureMetadata(dir) {
  const runNum = Number(process.env.RUN_NUM ?? process.env.GITHUB_RUN_NUMBER ?? 1);
  const refName = process.env.GITHUB_REF_NAME ?? 'main';
  const runUrl = process.env.RUN_URL ?? 'https://github.com/SufferHuj/Toolshop/actions';
  const reportUrl = process.env.PAGES_BASE_URL ?? 'https://sufferhuj.github.io/Toolshop/';

  const executor = {
    name: 'GitHub Actions',
    type: 'github',
    buildOrder: runNum,
    buildName: `GitHub Actions Run #${runNum} (${refName})`,
    buildUrl: runUrl,
    reportUrl,
  };

  const categories = [
    {
      name: 'Contract & Assertion Mismatches',
      matchedStatuses: ['failed'],
    },
    {
      name: 'Infrastructure & Runtime Errors',
      matchedStatuses: ['broken'],
    },
  ];

  writeFileSync(path.join(dir, 'executor.json'), JSON.stringify(executor, null, 2), 'utf-8');
  writeFileSync(path.join(dir, 'categories.json'), JSON.stringify(categories, null, 2), 'utf-8');
  console.log(`[OK] Wrote executor.json and categories.json into ${dir}`);
}

if (mode === 'allure-meta') {
  writeAllureMetadata(resultsDir);
} else {
  buildStepSummary(resultsDir);
}
