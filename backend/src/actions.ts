import { eq, desc, and } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './db.js';
import { plans, subscribers, deals, settings } from './schema.js';
import { hashPassword, checkPassword, hashAdminCode, checkAdminCode, signSubscriberToken } from './auth.js';

/**
 * Réplica das 17 ações do site original (server/src/actions.ts).
 * Contrato: POST /actions  { action: string, ...args }
 * Resposta: { ok: true, data } ou { ok: false, error }.
 *
 * Pagamento: NÃO há token do Mercado Pago aqui. Os botões usam os links
 * de checkout pré-gerados em produção, definidos como padrão abaixo e
 * guardados em settings. Ativação continua MANUAL pelo admin.
 * O link de teste de R$ 0,01 NÃO está neste arquivo — ele só existe no
 * painel do admin, via settings, e nunca é devolvido por getState.
 */

export const PRODUCTION_PAYMENTS = {
  mensal: 'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=2079015297-5685a55a-440d-47e0-b90f-fefc23082e39',
  trimestral: 'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=2079015297-51ef706f-d1b5-4e01-b129-c94864b41abc',
  vitalicio: 'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=2079015297-001070ae-2953-4ffc-8a19-c1f67b9f61ef',
} as const;

const emailSchema = z.string().email();
const planSlugSchema = z.enum(['mensal', 'trimestral', 'vitalicio']);

async function getSetting(key: string): Promise<string> {
  const rows = await db.select().from(settings).where(eq(settings.key, key));
  return rows[0]?.value ?? '';
}
async function setSetting(key: string, value: string) {
  await db.insert(settings).values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
}
async function requireAdmin(adminCode: string) {
  const hash = await getSetting('admin_code_hash');
  if (!hash) throw new Error('Código de administrador ainda não configurado. Use setupAdmin primeiro.');
  const ok = await checkAdminCode(adminCode, hash);
  if (!ok) throw new Error('Código de administrador incorreto.');
}
function publicPlan(p: typeof plans.$inferSelect) {
  return { id: p.id, slug: p.slug, name: p.name, priceCents: p.priceCents, durationMonths: p.durationMonths, description: p.description, available: p.available, paymentUrl: p.paymentUrl };
}
function publicDeal(d: typeof deals.$inferSelect) {
  const discount = d.oldPriceCents && d.oldPriceCents > d.priceCents
    ? Math.round((1 - d.priceCents / d.oldPriceCents) * 100) : 0;
  return { ...d, discountPercent: discount };
}

export const actions = {
  async getState() {
    // Estado PÚBLICO: nunca devolve título, preço, link ou foto de oferta.
    // Ofertas só aparecem para o assinante ATIVO, via loginSubscriber.
    // A página pública mostra apenas a contagem, como chamariz.
    const allPlans = await db.select().from(plans).orderBy(plans.id);
    const activeDeals = await db.select({ id: deals.id }).from(deals).where(eq(deals.active, true));
    return {
      plans: allPlans.map(publicPlan),
      dealCount: activeDeals.length,
      pixKey: await getSetting('pix_key'),
      hasAdminCode: (await getSetting('admin_code_hash')) !== '',
    };
  },

  async setupAdmin({ adminCode }: { adminCode: string }) {
    if (!adminCode || adminCode.length < 4) throw new Error('Escolha um código com ao menos 4 caracteres.');
    if ((await getSetting('admin_code_hash')) !== '') throw new Error('Código de administrador já existe. Use changeAdminCode.');
    await setSetting('admin_code_hash', await hashAdminCode(adminCode));
    return { ok: true };
  },

  async changeAdminCode({ currentCode, newCode }: { currentCode: string; newCode: string }) {
    await requireAdmin(currentCode);
    if (!newCode || newCode.length < 4) throw new Error('Novo código deve ter ao menos 4 caracteres.');
    await setSetting('admin_code_hash', await hashAdminCode(newCode));
    return { ok: true };
  },

  async listAdmin({ adminCode }: { adminCode: string }) {
    await requireAdmin(adminCode);
    const allPlans = await db.select().from(plans).orderBy(plans.id);
    const allDeals = await db.select().from(deals).orderBy(desc(deals.createdAt));
    const allSubs = await db.select().from(subscribers).orderBy(desc(subscribers.createdAt));
    const payment = {
      pixKey: await getSetting('pix_key'),
      mensalUrl: await getSetting('mensal_url'),
      trimestralUrl: await getSetting('trimestral_url'),
      vitalicioUrl: await getSetting('vitalicio_url'),
      // testUrl só é devolvido aqui, para o admin logado. Nunca em getState.
      testUrl: await getSetting('test_url'),
    };
    return { plans: allPlans, deals: allDeals, subscribers: allSubs.map(s => ({ ...s, passwordHash: undefined })), payment };
  },

  async applyProductionPayments({ adminCode }: { adminCode: string }) {
    await requireAdmin(adminCode);
    await setSetting('mensal_url', PRODUCTION_PAYMENTS.mensal);
    await setSetting('trimestral_url', PRODUCTION_PAYMENTS.trimestral);
    await setSetting('vitalicio_url', PRODUCTION_PAYMENTS.vitalicio);
    await db.update(plans).set({ paymentUrl: PRODUCTION_PAYMENTS.mensal }).where(eq(plans.slug, 'mensal'));
    await db.update(plans).set({ paymentUrl: PRODUCTION_PAYMENTS.trimestral }).where(eq(plans.slug, 'trimestral'));
    await db.update(plans).set({ paymentUrl: PRODUCTION_PAYMENTS.vitalicio }).where(eq(plans.slug, 'vitalicio'));
    return { ok: true };
  },

  async updatePaymentConfig({ adminCode, pixKey, mensalUrl, trimestralUrl, vitalicioUrl }: any) {
    await requireAdmin(adminCode);
    if (pixKey !== undefined) await setSetting('pix_key', String(pixKey));
    if (mensalUrl !== undefined) { await setSetting('mensal_url', String(mensalUrl)); await db.update(plans).set({ paymentUrl: String(mensalUrl) }).where(eq(plans.slug, 'mensal')); }
    if (trimestralUrl !== undefined) { await setSetting('trimestral_url', String(trimestralUrl)); await db.update(plans).set({ paymentUrl: String(trimestralUrl) }).where(eq(plans.slug, 'trimestral')); }
    if (vitalicioUrl !== undefined) { await setSetting('vitalicio_url', String(vitalicioUrl)); await db.update(plans).set({ paymentUrl: String(vitalicioUrl) }).where(eq(plans.slug, 'vitalicio')); }
    return { ok: true };
  },

  async createDeal({ adminCode, ...d }: any) {
    await requireAdmin(adminCode);
    // imageUrl é o campo de foto no cadastro de ofertas (URL pública da foto).
    const [row] = await db.insert(deals).values({ title: d.title, store: d.store ?? '', oldPriceCents: d.oldPriceCents ?? null, priceCents: d.priceCents, coupon: d.coupon ?? '', url: d.url, imageUrl: d.imageUrl ?? '', active: d.active ?? true, featured: d.featured ?? false }).returning();
    return row;
  },
  async updateDeal({ adminCode, id, ...d }: any) {
    await requireAdmin(adminCode);
    const [row] = await db.update(deals).set(d).where(eq(deals.id, Number(id))).returning();
    return row;
  },
  async setDealActive({ adminCode, id, active }: any) {
    await requireAdmin(adminCode);
    await db.update(deals).set({ active: !!active }).where(eq(deals.id, Number(id)));
    return { ok: true };
  },
  async deleteDeal({ adminCode, id }: any) {
    await requireAdmin(adminCode);
    await db.delete(deals).where(eq(deals.id, Number(id)));
    return { ok: true };
  },

  async updatePlan({ adminCode, slug, ...d }: any) {
    await requireAdmin(adminCode);
    const [row] = await db.update(plans).set(d).where(eq(plans.slug, String(slug))).returning();
    return row;
  },

  async createSubscriber({ adminCode, ...s }: any) {
    await requireAdmin(adminCode);
    const email = emailSchema.parse(String(s.email).toLowerCase().trim());
    const [row] = await db.insert(subscribers).values({
      name: s.name, email, passwordHash: await hashPassword(String(s.password ?? Math.random().toString(36).slice(2))),
      whatsapp: s.whatsapp ?? '', planSlug: s.planSlug ?? 'mensal', status: s.status ?? 'inativo', notes: s.notes ?? '',
    }).returning();
    return { ...row, passwordHash: undefined };
  },
  async updateSubscriber({ adminCode, id, ...s }: any) {
    await requireAdmin(adminCode);
    const patch: any = { ...s }; delete patch.passwordHash;
    if (s.password) patch.passwordHash = await hashPassword(String(s.password));
    const [row] = await db.update(subscribers).set(patch).where(eq(subscribers.id, Number(id))).returning();
    return { ...row, passwordHash: undefined };
  },
  async deleteSubscriber({ adminCode, id }: any) {
    await requireAdmin(adminCode);
    await db.delete(subscribers).where(eq(subscribers.id, Number(id)));
    return { ok: true };
  },

  async registerSubscriber(input: any) {
    const parsed = z.object({
      name: z.string().min(2), email: emailSchema, password: z.string().min(6),
      whatsapp: z.string().optional(), planSlug: planSlugSchema,
    }).parse({ ...input, email: String(input.email).toLowerCase().trim() });
    const plan = (await db.select().from(plans).where(eq(plans.slug, parsed.planSlug)))[0];
    if (!plan || !plan.available) throw new Error('Plano indisponível no momento.');
    const existing = await db.select().from(subscribers).where(eq(subscribers.email, parsed.email));
    if (existing.length) throw new Error('Este e-mail já está cadastrado. Use Entrar.');
    const [row] = await db.insert(subscribers).values({
      name: parsed.name, email: parsed.email, passwordHash: await hashPassword(parsed.password),
      whatsapp: parsed.whatsapp ?? '', planSlug: parsed.planSlug, status: 'inativo', notes: 'Aguardando liberação / Aguardando confirmação do pagamento',
    }).returning();
    return { id: row.id, name: row.name, email: row.email, planSlug: row.planSlug, status: 'inativo', paymentUrl: plan.paymentUrl };
  },

  async loginSubscriber({ email, password }: { email: string; password: string }) {
    const rows = await db.select().from(subscribers).where(eq(subscribers.email, String(email).toLowerCase().trim()));
    const sub = rows[0];
    if (!sub) throw new Error('E-mail ou senha incorretos.');
    if (String(sub.passwordHash).startsWith('LEGACY-SHA256-NEEDS-RESET:')) throw new Error('Sua conta foi migrada do site antigo. Redefina sua senha para entrar.');
    if (!(await checkPassword(String(password), sub.passwordHash))) throw new Error('E-mail ou senha incorretos.');
    const token = signSubscriberToken(sub.id, sub.email);
    const active = sub.status === 'ativo';
    const allDeals = active ? await db.select().from(deals).where(and(eq(deals.active, true))).orderBy(desc(deals.createdAt)) : [];
    return { token, subscriber: { id: sub.id, name: sub.name, email: sub.email, planSlug: sub.planSlug, status: sub.status, activatedAt: sub.activatedAt }, deals: allDeals.map(publicDeal) };
  },

  async setSubscriberStatus({ adminCode, id, status }: any) {
    await requireAdmin(adminCode);
    const st = String(status) === 'ativo' ? 'ativo' : 'inativo';
    const [row] = await db.update(subscribers).set({ status: st, activatedAt: st === 'ativo' ? new Date() : null }).where(eq(subscribers.id, Number(id))).returning();
    return { ...row, passwordHash: undefined };
  },
};

export type ActionName = keyof typeof actions;
