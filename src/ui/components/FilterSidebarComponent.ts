import { expect, test, type Locator, type Page, type Response } from '@playwright/test';
import { escapeRegExp } from '@data/helpers';

function isCatalogResponse(res: Response): boolean {
  return (
    res.url().includes('/products') && ['GET', 'QUERY'].includes(res.request().method()) && res.ok()
  );
}

export class FilterSidebarComponent {
  public readonly searchInput: Locator;
  public readonly searchSubmitButton: Locator;
  public readonly searchResetButton: Locator;
  public readonly sortSelect: Locator;
  public readonly ecoFriendlyCheckbox: Locator;

  constructor(private readonly page: Page) {
    this.searchInput = page.getByTestId('search-query');
    this.searchSubmitButton = page.getByTestId('search-submit');
    this.searchResetButton = page.getByTestId('search-reset');
    this.sortSelect = page.getByTestId('sort');
    this.ecoFriendlyCheckbox = page.getByTestId('eco-friendly-filter');
  }

  public categoryCheckbox(categoryId: string): Locator {
    return this.page.getByTestId(`category-${categoryId}`);
  }

  public brandCheckbox(brandId: string): Locator {
    return this.page.getByTestId(`brand-${brandId}`);
  }

  public searchCaptionHeading(keyword?: string): Locator {
    const pattern = keyword
      ? new RegExp(`Searched for:.*${escapeRegExp(keyword)}`, 'i')
      : /Searched for:/i;
    return this.page.getByRole('heading', { name: pattern });
  }

  public async searchByKeyword(keyword: string): Promise<void> {
    await test.step(`Filters: search catalog by "${keyword}"`, async () => {
      await this.searchInput.fill(keyword);
      await Promise.all([
        this.page.waitForResponse(
          (res) => isCatalogResponse(res) && res.url().includes('/products/search'),
        ),
        this.searchSubmitButton.click(),
      ]);
      await expect(this.searchCaptionHeading(keyword)).toBeVisible();
    });
  }

  public async resetSearch(): Promise<void> {
    await test.step('Filters: reset search query', async () => {
      await Promise.all([
        this.page.waitForResponse(isCatalogResponse),
        this.searchResetButton.click(),
      ]);
      await expect(this.searchCaptionHeading()).toHaveCount(0);
    });
  }

  public async filterByBrand(brandId: string): Promise<void> {
    await test.step(`Filters: check brand ${brandId}`, async () => {
      await Promise.all([
        this.page.waitForResponse(isCatalogResponse),
        this.brandCheckbox(brandId).check(),
      ]);
    });
  }

  public async sortBy(sortValue: string): Promise<void> {
    await test.step(`Filters: sort catalog by "${sortValue}"`, async () => {
      await Promise.all([
        this.page.waitForResponse(isCatalogResponse),
        this.sortSelect.selectOption(sortValue),
      ]);
    });
  }
}
