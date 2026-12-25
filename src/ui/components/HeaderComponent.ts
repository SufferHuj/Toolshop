import { test, type Locator, type Page } from '@playwright/test';

export class HeaderComponent {
  public readonly homeLink: Locator;
  public readonly signInLink: Locator;
  public readonly userMenuButton: Locator;
  public readonly myInvoicesLink: Locator;
  public readonly adminUsersLink: Locator;
  public readonly signOutLink: Locator;
  public readonly cartLink: Locator;
  public readonly cartQuantityBadge: Locator;

  constructor(page: Page) {
    this.homeLink = page.getByTestId('nav-home');
    this.signInLink = page.getByTestId('nav-sign-in');
    this.userMenuButton = page.getByTestId('nav-menu');
    this.myInvoicesLink = page.getByTestId('nav-my-invoices');
    this.adminUsersLink = page.getByTestId('nav-admin-users');
    this.signOutLink = page.getByTestId('nav-sign-out');
    this.cartLink = page.getByTestId('nav-cart');
    this.cartQuantityBadge = page.getByTestId('cart-quantity');
  }

  public async openUserMenu(): Promise<void> {
    await test.step('Header: expand user menu', async () => {
      await this.userMenuButton.click();
    });
  }
}
