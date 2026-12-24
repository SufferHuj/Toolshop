import { expect, mergeTests } from '@playwright/test';
import { apiTest } from './api.fixtures';
import { uiTest } from './ui.fixtures';
import { dbTest } from './db.fixtures';
import { allureTest } from './allure.fixtures';

export const test = mergeTests(apiTest, uiTest, dbTest, allureTest);
export { expect };
