import { test, type Locator, type Page } from '@playwright/test';
import { HeaderComponent } from '@ui/components/HeaderComponent';

export interface InjectedSessionOptions {
  token: string;
  cartId?: string;
  cartQuantity?: number;
}

export abstract class BasePage {
  public readonly page: Page;
  public readonly header: HeaderComponent;
  public readonly pageTitle: Locator;
  protected abstract readonly pagePath: string;

  constructor(page: Page) {
    this.page = page;
    this.header = new HeaderComponent(page);
    this.pageTitle = page.getByTestId('page-title');
  }

  public async open(pathOverride?: string): Promise<void> {
    const target = pathOverride ?? this.pagePath;
    await test.step(`Navigate to ${target}`, async () => {
      await this.page.goto(target);
    });
  }

  public async injectSession(options: InjectedSessionOptions): Promise<void> {
    await test.step('Inject one-shot auth token and optional cart session into browser storage', async () => {
      await this.page.context().addInitScript(({ token, cartId, cartQuantity }) => {
        const sentinelKey = '__qa_session_injected__';
        if (window.sessionStorage.getItem(sentinelKey) === '1') {
          return;
        }
        window.sessionStorage.setItem(sentinelKey, '1');
        window.localStorage.setItem('auth-token', token);
        if (cartId) {
          window.sessionStorage.setItem('cart_id', cartId);
        }
        if (cartQuantity !== undefined) {
          window.sessionStorage.setItem('cart_quantity', String(cartQuantity));
        }
      }, options);
    });
  }
}
