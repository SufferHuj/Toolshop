import { test as base } from '@playwright/test';
import { env } from '@config/env';
import { AuthApiClient } from '@api/clients/AuthApiClient';
import { ProductsApiClient } from '@api/clients/ProductsApiClient';
import { CartApiClient } from '@api/clients/CartApiClient';
import { InvoicesApiClient } from '@api/clients/InvoicesApiClient';
import { type LoginRequest, type UserResponse } from '@api/schemas/auth.schema';
import { buildRegisterUserPayload } from '@data/factories/user.factory';

export interface RegisteredCustomerContext {
  user: UserResponse;
  credentials: LoginRequest;
  token: string;
  authApi: AuthApiClient;
  invoicesApi: InvoicesApiClient;
}

export interface ApiFixtures {
  authApi: AuthApiClient;
  productsApi: ProductsApiClient;
  cartApi: CartApiClient;
  invoicesApi: InvoicesApiClient;
  registeredCustomer: RegisteredCustomerContext;
  adminAuthApi: AuthApiClient;
}

export const apiTest = base.extend<ApiFixtures>({
  authApi: async ({ request }, use) => {
    await use(new AuthApiClient(request));
  },

  productsApi: async ({ request }, use) => {
    await use(new ProductsApiClient(request));
  },

  cartApi: async ({ request }, use) => {
    await use(new CartApiClient(request));
  },

  invoicesApi: async ({ request }, use) => {
    await use(new InvoicesApiClient(request));
  },

  registeredCustomer: async ({ request }, use) => {
    const guestAuth = new AuthApiClient(request);
    const payload = buildRegisterUserPayload();
    const user = await guestAuth.register(payload);
    const credentials: LoginRequest = {
      email: payload.email,
      password: payload.password,
    };
    const loginRes = await guestAuth.login(credentials);

    await use({
      user,
      credentials,
      token: loginRes.access_token,
      authApi: guestAuth.withToken(loginRes.access_token),
      invoicesApi: new InvoicesApiClient(request, loginRes.access_token),
    });
  },

  adminAuthApi: async ({ request }, use) => {
    const guestAuth = new AuthApiClient(request);
    const loginRes = await guestAuth.login({
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
    });
    await use(guestAuth.withToken(loginRes.access_token));
  },
});
