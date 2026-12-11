/**
 * Importa os dados do SQLite original (app.db) para o Postgres hospedado.
 * Estado esperado do original em 11/12/2026: plans 3, subscribers 1 inativo,
 * deals 18 ativas (8 com foto, 10 sem foto ainda), settings de pagamento.
 * PASSOS (não apague o original até validar):
 *  1. Exporte o app.db do Muse (peça o arquivo ao assistente / faça backup).
 *  2. Rode: bun scripts/import-original.ts /caminho/para/app.db
 *  3. O script lê plans, subscribers, settings e deals do SQLite e insere
 *     no Postgres (DATABASE_URL). Senhas: o hash antigo era SHA-256 sem sal.
 *     Por segurança, assinantes importados com hash antigo devem REDEFINIR
 *     a senha no primeiro login — o back-end rejeita hash SHA-256 antigo
 *     e pede redefinição. Não copie o código de admin em texto: crie um
 *     novo via setupAdmin depois do deploy.
 *  4. FOTO: no original a foto fica em image_blob_key (blob interno do Muse,
 *     sem uso fora dele). Este script importa image_url SÓ se essa coluna
 *     existir no app.db; caso contrário a oferta entra sem foto (image_url
 *     vazio) e a foto pode ser cadastrada depois via updateDeal. As 8 fotos
 *     das ofertas mais recentes já estão no seed (backend/src/seed.ts) com
 *     as URLs públicas da Amazon — se o seed já rodou, o import não duplica
 *     ofertas com o mesmo título+URL.
 *  5. Confira as contagens no final e só então desligue o original.
 */
import Database from 'bun:sqlite';
import { db } from '../backend/src/db.js';
import { plans, subscribers, deals, settings } from '../backend/src/schema.js';

const path = process.argv[2];
if (!path) { console.error('Uso: bun scripts/import-original.ts /caminho/para/app.db'); process.exit(1); }
const sqlite = new Database(path, { readonly: true });
const q = (sql: string) => sqlite.query(sql).all() as any[];

const dealCols = new Set(q('PRAGMA table_info(deals)').map((c: any) => String(c.name)));
const hasImageUrl = dealCols.has('image_url');

const p = q('SELECT * FROM plans');
for (const r of p) await db.insert(plans).values({ slug: r.slug, name: r.name, priceCents: r.price_cents, durationMonths: r.duration_months ?? null, description: r.description ?? '', available: !!r.available, paymentUrl: r.payment_url ?? '' }).onConflictDoNothing();
console.log(`plans importados: ${p.length} (esperado 3)`);

const s = q('SELECT * FROM subscribers');
for (const r of s) {
  // Marca hash legado para forçar redefinição — não reutiliza SHA-256 sem sal.
  await db.insert(subscribers).values({ name: r.name, email: String(r.email).toLowerCase(), passwordHash: `LEGACY-SHA256-NEEDS-RESET:${r.password_hash ?? ''}`, whatsapp: r.whatsapp ?? '', planSlug: r.plan_slug ?? 'mensal', status: r.status ?? 'inativo', notes: r.notes ?? '' }).onConflictDoNothing();
}
console.log(`subscribers importados: ${s.length} (esperado 1 inativo)`);

const d = q('SELECT * FROM deals');
// Títulos que o seed já inseriu — evita duplicar (mesmo título + URL).
const existingTitles = new Set((await db.select({ title: deals.title }).from(deals)).map((r: any) => r.title));
let imported = 0;
for (const r of d) {
  if (existingTitles.has(r.title)) continue;
  await db.insert(deals).values({ title: r.title, store: r.store ?? '', oldPriceCents: r.old_price_cents ?? null, priceCents: r.price_cents, coupon: r.coupon ?? '', url: r.url, imageUrl: hasImageUrl ? (r.image_url ?? '') : '', active: !!r.active, featured: !!r.featured });
  imported++;
}
console.log(`deals no app.db: ${d.length} (esperado 18 ativas) — importadas agora: ${imported} (o resto já estava no seed)`);
if (!hasImageUrl) console.log('Aviso: app.db não tem coluna image_url (a foto no original é image_blob_key, interna do Muse). Ofertas importadas ficam sem foto; as 8 fotos das ofertas recentes já estão no seed.');

const st = q("SELECT * FROM settings WHERE key IN ('pix_key','mensal_url','trimestral_url','vitalicio_url')");
for (const r of st) await db.insert(settings).values({ key: r.key, value: r.value }).onConflictDoNothing();
console.log('settings de pagamento importadas (sem admin_code e sem test_url).');
console.log('IMPORTAÇÃO CONCLUÍDA — confira no painel antes de desligar o original.');
process.exit(0);
