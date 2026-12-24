import path from 'node:path';

export const AUTH_DIR = path.resolve(process.cwd(), '.auth');

export const AUTH_FILES = {
  customer: path.join(AUTH_DIR, 'customer.json'),
  admin: path.join(AUTH_DIR, 'admin.json'),
} as const;

export interface BrowserStorageState {
  cookies: [];
  origins: Array<{
    origin: string;
    localStorage: Array<{
      name: string;
      value: string;
    }>;
  }>;
}

export function buildLocalStorageAuthState(originUrl: string, token: string): BrowserStorageState {
  const origin = new URL(originUrl).origin;
  return {
    cookies: [],
    origins: [
      {
        origin,
        localStorage: [
          {
            name: 'auth-token',
            value: token,
          },
        ],
      },
    ],
  };
}
