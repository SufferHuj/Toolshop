import { type Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { FilterSidebarComponent } from '@ui/components/FilterSidebarComponent';
import { ProductCardComponent } from '@ui/components/ProductCardComponent';

export class HomePage extends BasePage {
  protected override readonly pagePath = '/';
  public readonly filters: FilterSidebarComponent;
  public readonly catalog: ProductCardComponent;

  constructor(page: Page) {
    super(page);
    this.filters = new FilterSidebarComponent(page);
    this.catalog = new ProductCardComponent(page);
  }
}
