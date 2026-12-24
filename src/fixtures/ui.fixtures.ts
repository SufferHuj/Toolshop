import { test as base } from '@playwright/test';
import { HomePage } from '@ui/pages/HomePage';
import { LoginPage } from '@ui/pages/LoginPage';
import { ProductDetailsPage } from '@ui/pages/ProductDetailsPage';
import { CheckoutPage } from '@ui/pages/CheckoutPage';
import { AccountInvoicesPage } from '@ui/pages/AccountInvoicesPage';
import { AccountOverviewPage } from '@ui/pages/AccountOverviewPage';
import { AdminDashboardPage } from '@ui/pages/AdminDashboardPage';

export interface UiFixtures {
  homePage: HomePage;
  loginPage: LoginPage;
  productDetailsPage: ProductDetailsPage;
  checkoutPage: CheckoutPage;
  accountInvoicesPage: AccountInvoicesPage;
  accountOverviewPage: AccountOverviewPage;
  adminDashboardPage: AdminDashboardPage;
}

export const uiTest = base.extend<UiFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  productDetailsPage: async ({ page }, use) => {
    await use(new ProductDetailsPage(page));
  },

  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },

  accountInvoicesPage: async ({ page }, use) => {
    await use(new AccountInvoicesPage(page));
  },

  accountOverviewPage: async ({ page }, use) => {
    await use(new AccountOverviewPage(page));
  },

  adminDashboardPage: async ({ page }, use) => {
    await use(new AdminDashboardPage(page));
  },
});
