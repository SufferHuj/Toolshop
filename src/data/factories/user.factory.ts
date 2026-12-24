import { randomUUID } from 'node:crypto';
import { faker } from '@faker-js/faker';
import { type RegisterUserRequest } from '@api/schemas/auth.schema';
import { type PostcodeLookup } from '@api/schemas/common.schema';
import { type CreateInvoiceRequest } from '@api/schemas/invoice.schema';

export type RegisterUserOverrides = Omit<Partial<RegisterUserRequest>, 'address'> & {
  address?: Partial<RegisterUserRequest['address']>;
};

export function buildRegisterUserPayload(
  overrides: RegisterUserOverrides = {},
): RegisterUserRequest {
  const uniqueSuffix = randomUUID().slice(0, 8);
  const firstName =
    faker.person
      .firstName()
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 20) || 'Alex';
  const lastName =
    faker.person
      .lastName()
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 18) || 'Tester';

  const birthYear = faker.number.int({ min: 1975, max: 2001 });
  const birthMonth = String(faker.number.int({ min: 1, max: 12 })).padStart(2, '0');
  const birthDay = String(faker.number.int({ min: 1, max: 28 })).padStart(2, '0');

  const defaultAddress: RegisterUserRequest['address'] = {
    street: faker.location.street().slice(0, 50),
    house_number: String(faker.number.int({ min: 1, max: 250 })),
    city: faker.location.city().slice(0, 35),
    state: faker.location.state().slice(0, 35),
    country: 'Austria',
    postal_code: faker.string.numeric(4),
  };

  const { address: addressOverrides, ...restOverrides } = overrides;

  return {
    first_name: firstName,
    last_name: lastName,
    email: `qa.${uniqueSuffix}@example.com`,
    // Guarantees uppercase + lowercase + digit + special symbol + minLength >= 8
    password: `QaAuto!${faker.string.alphanumeric(6)}9`,
    phone: faker.string.numeric(11),
    dob: `${birthYear}-${birthMonth}-${birthDay}`,
    ...restOverrides,
    address: {
      ...defaultAddress,
      ...addressOverrides,
    },
  };
}

export function buildInvoicePayloadFromLookup(
  cartId: string,
  lookup: PostcodeLookup,
  overrides: Partial<CreateInvoiceRequest> = {},
): CreateInvoiceRequest {
  return {
    billing_street: `${lookup.street} ${lookup.house_number}`,
    billing_city: lookup.city,
    billing_state: lookup.state,
    billing_country: lookup.country,
    billing_postal_code: lookup.postcode,
    payment_method: 'cash-on-delivery',
    payment_details: {},
    cart_id: cartId,
    ...overrides,
  };
}
