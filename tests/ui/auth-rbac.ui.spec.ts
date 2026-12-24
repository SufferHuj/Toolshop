import { randomUUID } from 'node:crypto';
import { expect, test } from '@fixtures/index';
import { AUTH_FILES } from '@config/auth-paths';

test.describe('Authentication & RBAC UI', { tag: ['@ui', '@auth', '@rbac'] }, () => {
  test('shows error alert for invalid login credentials without locking seeded accounts', async ({
    loginPage,
  }) => {
    await loginPage.open();
    await loginPage.submitCredentials(
      `unknown.${randomUUID().slice(0, 8)}@example.com`,
      'InvalidPass!123',
    );

    await expect(loginPage.errorAlert).toBeVisible();
    await expect(loginPage.errorAlert).toHaveText(/Invalid email or password/i);
  });

  test.describe('Authenticated Customer Session (storageState)', () => {
    test.use({ storageState: AUTH_FILES.customer });

    test('opens customer account directly and blocks access to admin dashboard', async ({
      accountOverviewPage,
      adminDashboardPage,
    }) => {
      await accountOverviewPage.open();
      await expect(accountOverviewPage.pageTitle).toHaveText('My account');
      await expect(accountOverviewPage.header.userMenuButton).toContainText('Jane Doe');
      await expect(accountOverviewPage.header.adminUsersLink).toHaveCount(0);

      await adminDashboardPage.open();
      await expect(adminDashboardPage.page).toHaveURL(/\/auth\/login/);
      await expect(adminDashboardPage.header.adminUsersLink).toHaveCount(0);
    });
  });

  test.describe('Authenticated Admin Session (storageState)', () => {
    test.use({ storageState: AUTH_FILES.admin });

    test('grants access to admin sales dashboard and management menu', async ({
      adminDashboardPage,
    }) => {
      await adminDashboardPage.open();

      await expect(adminDashboardPage.header.userMenuButton).toContainText('John Doe');
      await expect(adminDashboardPage.pageTitle).toHaveText(/Sales over the years/i);

      await adminDashboardPage.header.openUserMenu();
      await expect(adminDashboardPage.header.adminUsersLink).toBeVisible();
    });
  });
});
