import { type Locator } from '@playwright/test';
import { escapeRegExp } from '@data/helpers';
import { BasePage } from './BasePage';

export class AccountInvoicesPage extends BasePage {
  protected override readonly pagePath = '/account/invoices';

  public invoiceRow(invoiceNumber: string): Locator {
    return this.page.getByRole('row', { name: new RegExp(escapeRegExp(invoiceNumber)) });
  }
}
