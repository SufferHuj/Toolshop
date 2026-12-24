import { type APIResponse } from '@playwright/test';
import { BaseApiClient } from './BaseApiClient';
import {
  loginResponseSchema,
  paginatedUsersSchema,
  userResponseSchema,
  type LoginRequest,
  type LoginResponse,
  type PaginatedUsers,
  type RegisterUserRequest,
  type UserResponse,
} from '@api/schemas/auth.schema';

export class AuthApiClient extends BaseApiClient {
  public withToken(accessToken: string): AuthApiClient {
    return new AuthApiClient(this.request, accessToken, this.baseUrl);
  }

  public async registerRaw(payload: unknown): Promise<APIResponse> {
    return this.postRaw('/users/register', { data: payload });
  }

  public async register(payload: RegisterUserRequest): Promise<UserResponse> {
    return this.executeAndParse(
      'POST /users/register',
      () => this.registerRaw(payload),
      201,
      userResponseSchema,
    );
  }

  public async loginRaw(credentials: unknown): Promise<APIResponse> {
    return this.postRaw('/users/login', { data: credentials });
  }

  public async login(credentials: LoginRequest): Promise<LoginResponse> {
    return this.executeAndParse(
      'POST /users/login',
      () => this.loginRaw(credentials),
      200,
      loginResponseSchema,
    );
  }

  public async getMeRaw(): Promise<APIResponse> {
    return this.getRaw('/users/me');
  }

  public async getMe(): Promise<UserResponse> {
    return this.executeAndParse('GET /users/me', () => this.getMeRaw(), 200, userResponseSchema);
  }

  public async listUsersRaw(page?: number): Promise<APIResponse> {
    return this.getRaw('/users', { params: { page } });
  }

  public async listUsers(page?: number): Promise<PaginatedUsers> {
    return this.executeAndParse(
      'GET /users',
      () => this.listUsersRaw(page),
      200,
      paginatedUsersSchema,
    );
  }
}
