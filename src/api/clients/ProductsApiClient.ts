import { type APIResponse } from '@playwright/test';
import { BaseApiClient } from './BaseApiClient';
import { statusResponseSchema, type StatusResponse } from '@api/schemas/common.schema';
import {
  brandsListSchema,
  categoriesListSchema,
  paginatedProductsSchema,
  productDetailSchema,
  type Brand,
  type Category,
  type PaginatedProducts,
  type ProductDetail,
  type ProductQueryParams,
  type ProductSummary,
} from '@api/schemas/product.schema';

export class ProductsApiClient extends BaseApiClient {
  public async getStatus(): Promise<StatusResponse> {
    return this.executeAndParse(
      'GET /status',
      () => this.getRaw('/status'),
      200,
      statusResponseSchema,
    );
  }

  public async listProductsRaw(params: ProductQueryParams = {}): Promise<APIResponse> {
    return this.getRaw('/products', { params: { ...params } });
  }

  public async listProducts(params: ProductQueryParams = {}): Promise<PaginatedProducts> {
    return this.executeAndParse(
      'GET /products',
      () => this.listProductsRaw(params),
      200,
      paginatedProductsSchema,
    );
  }

  public async searchProducts(query: string, page?: number): Promise<PaginatedProducts> {
    return this.executeAndParse(
      'GET /products/search',
      () => this.getRaw('/products/search', { params: { q: query, page } }),
      200,
      paginatedProductsSchema,
    );
  }

  public async getProductByIdRaw(productId: string): Promise<APIResponse> {
    return this.getRaw(`/products/${productId}`);
  }

  public async getProductById(productId: string): Promise<ProductDetail> {
    return this.executeAndParse(
      `GET /products/${productId}`,
      () => this.getProductByIdRaw(productId),
      200,
      productDetailSchema,
    );
  }

  public async listCategories(): Promise<Category[]> {
    return this.executeAndParse(
      'GET /categories',
      () => this.getRaw('/categories'),
      200,
      categoriesListSchema,
    );
  }

  public async listBrands(): Promise<Brand[]> {
    return this.executeAndParse('GET /brands', () => this.getRaw('/brands'), 200, brandsListSchema);
  }

  public async findFirstInStockProduct(): Promise<ProductSummary> {
    const catalog = await this.listProducts({ is_rental: false });
    const match = catalog.data.find((item) => item.in_stock && !item.is_rental);
    if (!match) {
      throw new Error('No in-stock purchasable product found in seeded catalog.');
    }
    return match;
  }
}
