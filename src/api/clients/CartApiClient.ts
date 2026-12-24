import { type APIResponse } from '@playwright/test';
import { BaseApiClient } from './BaseApiClient';
import {
  cartMutationResponseSchema,
  cartResponseSchema,
  createCartResponseSchema,
  type AddCartItemRequest,
  type CartMutationResponse,
  type CartResponse,
  type CreateCartResponse,
} from '@api/schemas/cart.schema';

export class CartApiClient extends BaseApiClient {
  public async createCart(): Promise<CreateCartResponse> {
    return this.executeAndParse(
      'POST /carts',
      () => this.postRaw('/carts'),
      201,
      createCartResponseSchema,
    );
  }

  public async addItemRaw(cartId: string, payload: unknown): Promise<APIResponse> {
    return this.postRaw(`/carts/${cartId}`, { data: payload });
  }

  public async addItem(cartId: string, payload: AddCartItemRequest): Promise<CartMutationResponse> {
    return this.executeAndParse(
      `POST /carts/${cartId} (add item)`,
      () => this.addItemRaw(cartId, payload),
      200,
      cartMutationResponseSchema,
    );
  }

  public async getCartRaw(cartId: string): Promise<APIResponse> {
    return this.getRaw(`/carts/${cartId}`);
  }

  public async getCart(cartId: string): Promise<CartResponse> {
    return this.executeAndParse(
      `GET /carts/${cartId}`,
      () => this.getCartRaw(cartId),
      200,
      cartResponseSchema,
    );
  }

  public async updateItemQuantity(
    cartId: string,
    productId: string,
    quantity: number,
  ): Promise<CartMutationResponse> {
    return this.executeAndParse(
      `PUT /carts/${cartId}/product/quantity`,
      () =>
        this.putRaw(`/carts/${cartId}/product/quantity`, {
          data: { product_id: productId, quantity },
        }),
      200,
      cartMutationResponseSchema,
    );
  }

  public async removeItem(cartId: string, productId: string): Promise<void> {
    await this.executeAndExpectStatus(
      `DELETE /carts/${cartId}/product/${productId}`,
      () => this.deleteRaw(`/carts/${cartId}/product/${productId}`),
      [200, 204],
    );
  }

  public async deleteCart(cartId: string): Promise<void> {
    await this.executeAndExpectStatus(
      `DELETE /carts/${cartId}`,
      () => this.deleteRaw(`/carts/${cartId}`),
      [200, 204],
    );
  }
}
