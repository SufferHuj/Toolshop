import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import { test } from '@playwright/test';
import { type z } from 'zod';
import { env } from '@config/env';
import {
  dbInvoiceItemRowSchema,
  dbInvoiceRowSchema,
  dbPaymentRowSchema,
  dbUserRowSchema,
  type DbInvoiceItemRow,
  type DbInvoiceRow,
  type DbPaymentRow,
  type DbUserRow,
} from './db.schemas';

export class ToolshopDbClient {
  private readonly pool: Pool;

  constructor() {
    this.pool = mysql.createPool({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      connectionLimit: 5,
      waitForConnections: true,
      connectTimeout: 10_000,
      multipleStatements: false,
    });
  }

  private assertReadOnlyQuery(sql: string): void {
    const trimmed = sql.trim();
    if (!/^SELECT\s/i.test(trimmed) || trimmed.includes(';')) {
      throw new Error(
        `ToolshopDbClient is strictly read-only. Attempted disallowed query: "${sql}"`,
      );
    }
  }

  private async selectMany<TSchema extends z.ZodTypeAny>(
    stepTitle: string,
    sql: string,
    params: ReadonlyArray<string | number>,
    rowSchema: TSchema,
  ): Promise<Array<z.infer<TSchema>>> {
    this.assertReadOnlyQuery(sql);

    return test.step(stepTitle, async () => {
      const [rows] = await this.pool.execute<RowDataPacket[]>(sql, [...params]);
      return rows.map((row, idx) => {
        const parsed = rowSchema.safeParse(row);
        if (!parsed.success) {
          throw new Error(
            `DB row validation failed in "${stepTitle}" (row ${idx}):\n` +
              `${JSON.stringify(parsed.error.issues, null, 2)}\n` +
              `Raw row: ${JSON.stringify(row)}`,
          );
        }
        return parsed.data as z.infer<TSchema>;
      });
    });
  }

  public async findUserById(userId: string): Promise<DbUserRow | null> {
    const rows = await this.selectMany(
      `DB: SELECT user by id (${userId})`,
      `SELECT id, first_name, last_name, email, password, role, enabled, failed_login_attempts,
              street, house_number, city, state, country, postal_code
         FROM users
        WHERE id = ?
        LIMIT 1`,
      [userId],
      dbUserRowSchema,
    );
    return rows[0] ?? null;
  }

  public async getUserById(userId: string): Promise<DbUserRow> {
    const user = await this.findUserById(userId);
    if (!user) {
      throw new Error(`Expected user row in MariaDB for id="${userId}", but none was found.`);
    }
    return user;
  }

  public async findUserByEmail(email: string): Promise<DbUserRow | null> {
    const rows = await this.selectMany(
      `DB: SELECT user by email (${email})`,
      `SELECT id, first_name, last_name, email, password, role, enabled, failed_login_attempts,
              street, house_number, city, state, country, postal_code
         FROM users
        WHERE email = ?
        LIMIT 1`,
      [email],
      dbUserRowSchema,
    );
    return rows[0] ?? null;
  }

  public async findInvoiceByNumber(invoiceNumber: string): Promise<DbInvoiceRow | null> {
    const rows = await this.selectMany(
      `DB: SELECT invoice by number (${invoiceNumber})`,
      `SELECT id, user_id, invoice_number, billing_street, billing_city, billing_state,
              billing_country, billing_postal_code, subtotal, total,
              eco_discount_amount, additional_discount_amount, status
         FROM invoices
        WHERE invoice_number = ?
        LIMIT 1`,
      [invoiceNumber],
      dbInvoiceRowSchema,
    );
    return rows[0] ?? null;
  }

  public async getInvoiceByNumber(invoiceNumber: string): Promise<DbInvoiceRow> {
    const invoice = await this.findInvoiceByNumber(invoiceNumber);
    if (!invoice) {
      throw new Error(
        `Expected invoice row in MariaDB for invoice_number="${invoiceNumber}", but none was found.`,
      );
    }
    return invoice;
  }

  public async findInvoiceItems(invoiceId: string): Promise<DbInvoiceItemRow[]> {
    return this.selectMany(
      `DB: SELECT invoice_items for invoice (${invoiceId})`,
      `SELECT id, invoice_id, product_id, unit_price, quantity, discount_percentage, discounted_price
         FROM invoice_items
        WHERE invoice_id = ?
        ORDER BY id ASC`,
      [invoiceId],
      dbInvoiceItemRowSchema,
    );
  }

  public async findPaymentByInvoiceId(invoiceId: string): Promise<DbPaymentRow | null> {
    const rows = await this.selectMany(
      `DB: SELECT payment for invoice (${invoiceId})`,
      `SELECT id, invoice_id, payment_method, payment_details_type
         FROM payments
        WHERE invoice_id = ?
        LIMIT 1`,
      [invoiceId],
      dbPaymentRowSchema,
    );
    return rows[0] ?? null;
  }

  public async getPaymentByInvoiceId(invoiceId: string): Promise<DbPaymentRow> {
    const payment = await this.findPaymentByInvoiceId(invoiceId);
    if (!payment) {
      throw new Error(
        `Expected payment row in MariaDB for invoice_id="${invoiceId}", but none was found.`,
      );
    }
    return payment;
  }

  public async close(): Promise<void> {
    await this.pool.end();
  }
}
