import { mkdir, writeFile } from 'node:fs/promises';
import { expect, test as setup } from '@fixtures/index';
import { env } from '@config/env';
import { AUTH_DIR, AUTH_FILES, buildLocalStorageAuthState } from '@config/auth-paths';

setup.describe('API-Driven UI Auth Storage Setup', () => {
  setup('persists customer storageState via fast API login', async ({ authApi }) => {
    await mkdir(AUTH_DIR, { recursive: true });

    const loginResponse = await authApi.login({
      email: env.CUSTOMER_EMAIL,
      password: env.CUSTOMER_PASSWORD,
    });
    expect(loginResponse.access_token.length).toBeGreaterThan(20);

    const state = buildLocalStorageAuthState(env.UI_URL, loginResponse.access_token);
    await writeFile(AUTH_FILES.customer, JSON.stringify(state, null, 2), 'utf-8');
  });

  setup('persists admin storageState via fast API login', async ({ authApi }) => {
    await mkdir(AUTH_DIR, { recursive: true });

    const loginResponse = await authApi.login({
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
    });
    expect(loginResponse.access_token.length).toBeGreaterThan(20);

    const state = buildLocalStorageAuthState(env.UI_URL, loginResponse.access_token);
    await writeFile(AUTH_FILES.admin, JSON.stringify(state, null, 2), 'utf-8');
  });
});
