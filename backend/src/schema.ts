import { pgTable, serial, text, integer, boolean, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

/**
 * Schema Postgres — espelha as tabelas do SQLite original (app.db).
 * Migrações em backend/drizzle/0001-0003.sql criam estas mesmas tabelas.
 * Unicidade de e-mail é imposta NO BANCO (uniqueIndex), não só no código.
 */

export const plans = pgTable('plans', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  priceCents: integer('price_cents').notNull(),
  durationMonths: integer('duration_months'),
  description: text('description').default(''),
  available: boolean('available').default(true).notNull(),
  paymentUrl: text('payment_url').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const subscribers = pgTable('subscribers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  whatsapp: text('whatsapp').default(''),
  planSlug: text('plan_slug').notNull().default('mensal'),
  status: text('status').notNull().default('inativo'),
  notes: text('notes').default(''),
  activatedAt: timestamp('activated_at'),
  createdAt: timestamp('created_at').defaultNow(),
}, (t) => [
  uniqueIndex('subscribers_email_unique').on(t.email),
]);

export const deals = pgTable('deals', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  store: text('store').notNull().default(''),
  oldPriceCents: integer('old_price_cents'),
  priceCents: integer('price_cents').notNull(),
  coupon: text('coupon').default(''),
  url: text('url').notNull().default(''),
  // URL pública da foto do produto (ex.: imagem da Amazon). Vazio = sem foto.
  // Criado pela migração 0004_add_deal_image_url.sql.
  imageUrl: text('image_url').default(''),
  active: boolean('active').default(true).notNull(),
  featured: boolean('featured').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const sessions = pgTable('sessions', {
  id: serial('id').primaryKey(),
  subscriberId: integer('subscriber_id').notNull(),
  tokenHash: text('token_hash').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
