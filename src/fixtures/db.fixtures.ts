import { test as base } from '@playwright/test';
import { ToolshopDbClient } from '@db/ToolshopDbClient';

export interface DbFixtures {
  db: ToolshopDbClient;
}

interface DbWorkerFixtures {
  dbPool: ToolshopDbClient;
}

export const dbTest = base.extend<DbFixtures, DbWorkerFixtures>({
  dbPool: [
    async ({}, use) => {
      const client = new ToolshopDbClient();
      try {
        await use(client);
      } finally {
        await client.close();
      }
    },
    { scope: 'worker' },
  ],

  db: async ({ dbPool }, use) => {
    await use(dbPool);
  },
});
