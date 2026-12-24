import { expect, test } from '@fixtures/index';
import { buildRegisterUserPayload } from '@data/factories/user.factory';

test.describe('Auth & RBAC API', { tag: ['@api', '@auth'] }, () => {
  test(
    'registers a new customer, logs in, and retrieves /users/me profile',
    { tag: ['@smoke'] },
    async ({ authApi }) => {
      const payload = buildRegisterUserPayload({
        address: { country: 'Germany' },
      });

      const createdUser = await authApi.register(payload);
      expect(createdUser.email).toBe(payload.email);
      expect(createdUser.first_name).toBe(payload.first_name);
      expect(createdUser.last_name).toBe(payload.last_name);
      expect(createdUser.address.country).toBe('Germany');

      const loginData = await authApi.login({
        email: payload.email,
        password: payload.password,
      });
      expect(loginData.token_type).toBe('bearer');
      expect(loginData.expires_in).toBeGreaterThan(0);

      const authedClient = authApi.withToken(loginData.access_token);
      const profile = await authedClient.getMe();
      expect(profile.id).toBe(createdUser.id);
      expect(profile.email).toBe(payload.email);
      expect(profile.address.city).toBe(payload.address.city);
    },
  );

  test('rejects duplicate email registration with HTTP 409 and duplicate error payload', async ({
    authApi,
    registeredCustomer,
  }) => {
    const duplicatePayload = buildRegisterUserPayload({
      email: registeredCustomer.user.email,
    });

    const response = await authApi.registerRaw(duplicatePayload);
    expect(response.status()).toBe(409);

    const errorText = await response.text();
    expect(errorText).toMatch(/duplicate|already|exists|email/i);
  });

  test('rejects weak password on registration with HTTP 422 on password field', async ({
    authApi,
  }) => {
    const weakPayload = buildRegisterUserPayload({
      password: 'weakpassword',
    });

    const response = await authApi.registerRaw(weakPayload);
    expect(response.status()).toBe(422);

    const errorBody = (await response.json()) as Record<string, unknown>;
    expect(errorBody).toHaveProperty('password');
  });

  test('rejects wrong password and unauthenticated /users/me with HTTP 401 and error message', async ({
    authApi,
    registeredCustomer,
  }) => {
    const badLoginResponse = await authApi.loginRaw({
      email: registeredCustomer.credentials.email,
      password: 'WrongPassword!999',
    });
    expect(badLoginResponse.status()).toBe(401);
    const badLoginText = await badLoginResponse.text();
    expect(badLoginText).toMatch(/unauthorized|invalid/i);

    const unauthMeResponse = await authApi.getMeRaw();
    expect(unauthMeResponse.status()).toBe(401);
    const unauthMeText = await unauthMeResponse.text();
    expect(unauthMeText).toMatch(/unauthorized|unauthenticated/i);
  });

  test(
    'enforces RBAC on GET /users: customer gets 403 while admin gets 200',
    { tag: ['@rbac'] },
    async ({ registeredCustomer, adminAuthApi }) => {
      const customerAttempt = await registeredCustomer.authApi.listUsersRaw();
      expect(customerAttempt.status()).toBe(403);
      const forbiddenText = await customerAttempt.text();
      expect(forbiddenText).toMatch(/forbidden|not allowed|permission|unauthorized/i);

      const adminUsersList = await adminAuthApi.listUsers(1);
      expect(adminUsersList.current_page).toBe(1);
      expect(adminUsersList.data.length).toBeGreaterThan(0);
    },
  );
});
