import { test as base } from '@playwright/test';
import { epic, feature, layer, severity, Severity } from 'allure-js-commons';

interface AllureAutoFixtures {
  allureMetadata: void;
}

function resolveAllureLayer(projectName: string): string {
  if (projectName === 'api') return 'api';
  if (projectName === 'mocked') return 'mocked-ui';
  if (projectName === 'setup') return 'setup';
  return 'e2e-ui';
}

function resolveAllureFeature(tags: readonly string[], projectName: string): string {
  if (tags.includes('@checkout')) return 'Checkout & Invoicing';
  if (tags.includes('@rbac') || tags.includes('@auth')) return 'Authentication & RBAC';
  if (tags.includes('@db')) return 'MariaDB Persistence & Integrity';
  if (tags.includes('@mock')) return 'Frontend Network Resilience';
  if (tags.includes('@catalog')) return 'Product Catalog & Filtering';
  if (projectName === 'setup') return 'Session Bootstrap';
  return 'Platform Infrastructure';
}

export const allureTest = base.extend<AllureAutoFixtures>({
  allureMetadata: [
    async ({}, use, testInfo) => {
      const tags = testInfo.tags;
      const projectName = testInfo.project.name;

      await epic('Toolshop E-Commerce Quality Engineering');
      await layer(resolveAllureLayer(projectName));
      await feature(resolveAllureFeature(tags, projectName));
      await severity(
        tags.includes('@smoke') || tags.includes('@rbac') ? Severity.CRITICAL : Severity.NORMAL,
      );

      await use();
    },
    { auto: true },
  ],
});
