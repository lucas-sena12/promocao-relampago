import { eq, and, or, isNull } from 'drizzle-orm';
import { db } from './db.js';
import { plans, settings, deals } from './schema.js';
import { PRODUCTION_PAYMENTS } from './actions.js';
/**
 * Seed dos dados públicos já verificados no original (estado em 11/12/2026).
 * - 3 planos com os preços exatos.
 * - settings com os links de produção do Mercado Pago.
 * - 18 ofertas ativas, todas da Amazon, com preços conferidos em 11/12/2026
 *   (preços mudam na loja — reconferir antes de divulgar como atuais).
 *   FOTO: as 18 ofertas têm imageUrl com a imagem pública da Amazon
 *   (m.media-amazon.com, formato _AC_SL400_, conferida em 11/12/2026
 *   por busca de imagem + verificação visual das 3 mais arriscadas).
 *   O seed também faz BACKFILL: se o banco já tiver as ofertas (caso do
 *   Render, onde as 10 primeiras estavam sem foto), ele preenche o
 *   imageUrl das que estão com imageUrl vazio, buscando por título exato,
 *   sem duplicar nada e sem tocar em preço, link, plano ou assinante.
 * - NÃO cria assinante nem código de admin aqui. O assinante inativo
 *   existente (1) deve vir pela migração em scripts/import-original.ts,
 *   e o código de admin deve ser criado via POST /actions setupAdmin
 *   DEPOIS do deploy, nunca versionado aqui.
 * - Idempotente: só insere as ofertas se a tabela deals estiver vazia,
 *   para não duplicar ao rodar o seed de novo (o Render roda seed a cada start).
 */
await db.insert(plans).values([
  { slug: 'mensal', name: 'Mensal', priceCents: 1390, durationMonths: 1, description: 'Acesso por 1 mês', available: true, paymentUrl: PRODUCTION_PAYMENTS.mensal },
  { slug: 'trimestral', name: 'Trimestral', priceCents: 2790, durationMonths: 3, description: 'Acesso por 3 meses', available: true, paymentUrl: PRODUCTION_PAYMENTS.trimestral },
  { slug: 'vitalicio', name: 'Vitalício', priceCents: 12785, durationMonths: null, description: 'Acesso vitalício — venda por tempo limitado, controlada pelo administrador', available: true, paymentUrl: PRODUCTION_PAYMENTS.vitalicio },
]).onConflictDoNothing();

await db.insert(settings).values([
  { key: 'mensal_url', value: PRODUCTION_PAYMENTS.mensal },
  { key: 'trimestral_url', value: PRODUCTION_PAYMENTS.trimestral },
  { key: 'vitalicio_url', value: PRODUCTION_PAYMENTS.vitalicio },
  { key: 'pix_key', value: '' },
]).onConflictDoNothing();

// Ofertas 1–10 (11/12/2026, COM foto — imagem pública da Amazon, conferida em 11/12/2026)
const FIRST_TEN = [
  { title: 'Fone Bluetooth soundcore P30i Anker com ANC, 45h de bateria', store: 'Amazon', oldPriceCents: 36900, priceCents: 17955, coupon: '', url: 'https://www.amazon.com.br/dp/B0CRTYZG5C?th=1', imageUrl: 'https://m.media-amazon.com/images/I/51o-AcAQWgL._AC_SL400_.jpg', active: true, featured: true },
  { title: 'Headset Gamer Logitech G432 7.1 Dolby Surround', store: 'Amazon', oldPriceCents: 69990, priceCents: 37080, coupon: '', url: 'https://www.amazon.com.br/dp/B07MRMHML9', imageUrl: 'https://m.media-amazon.com/images/I/617JUeoI2LL._AC_SL400_.jpg', active: true, featured: true },
  { title: 'Teclado Mecânico Gamer Redragon Valheim RGB Switch Brown', store: 'Amazon', oldPriceCents: 24955, priceCents: 18990, coupon: '', url: 'https://www.amazon.com.br/dp/B0DG6HGF93', imageUrl: 'https://m.media-amazon.com/images/I/61fq5PhqPQL._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Mouse Gamer Logitech G203 LIGHTSYNC RGB 8.000 DPI', store: 'Amazon', oldPriceCents: 16990, priceCents: 11176, coupon: '', url: 'https://www.amazon.com.br/dp/B087CT8PWY', imageUrl: 'https://m.media-amazon.com/images/I/61oE1NouXuL._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Smartwatch Samsung Galaxy Fit3 Tela 1.6 Grafite', store: 'Amazon', oldPriceCents: 54900, priceCents: 19665, coupon: '', url: 'https://www.amazon.com.br/dp/B0CVCLGV1W?th=1', imageUrl: 'https://m.media-amazon.com/images/I/61o3-pf41tL._AC_SL400_.jpg', active: true, featured: true },
  { title: 'Caixa de Som Portátil JBL Go Essential 2 Azul', store: 'Amazon', oldPriceCents: 21900, priceCents: 14783, coupon: '', url: 'https://www.amazon.com.br/dp/B0FPNTYB2L', imageUrl: 'https://m.media-amazon.com/images/I/71QsbFJDVNL._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Power Bank i2GO 10.000mAh Carga Rápida PD 20W', store: 'Amazon', oldPriceCents: null, priceCents: 8991, coupon: '', url: 'https://www.amazon.com.br/dp/B094YV31R9', imageUrl: 'https://m.media-amazon.com/images/I/51EmwxBV6VL._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Controle Sem Fio DualSense PS5 Midnight Black', store: 'Amazon', oldPriceCents: null, priceCents: 38195, coupon: '', url: 'https://www.amazon.com.br/dp/B0CQKKHT5J', imageUrl: 'https://m.media-amazon.com/images/I/61ziFuGd5HS._AC_SL400_.jpg', active: true, featured: false },
  { title: 'SSD Kingston NV3 1TB M.2 NVMe Gen4', store: 'Amazon', oldPriceCents: 102999, priceCents: 95900, coupon: '', url: 'https://www.amazon.com.br/dp/B0DBR3DZWG', imageUrl: 'https://m.media-amazon.com/images/I/311o0dNoxML._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Webcam eMeet NOVA 4K com Autofoco e Microfone', store: 'Amazon', oldPriceCents: 19583, priceCents: 17673, coupon: '', url: 'https://www.amazon.com.br/dp/B0CY2C7H6S', imageUrl: 'https://m.media-amazon.com/images/I/61Jhu8--tWL._AC_SL400_.jpg', active: true, featured: false },
];

// Ofertas 11–18 (11/12/2026, COM foto — imagem pública da Amazon)
const WITH_PHOTO = [
  { title: 'Fone de Ouvido Sem Fio JBL Wave Buds 2 Bluetooth Branco', store: 'Amazon', oldPriceCents: 22900, priceCents: 19900, coupon: '', url: 'https://www.amazon.com.br/dp/B0DHLBLFXQ?tag=jornalbits-20', imageUrl: 'https://m.media-amazon.com/images/I/31AilnfwkbL._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Samsung Galaxy Buds3 FE Preto com ANC', store: 'Amazon', oldPriceCents: 109900, priceCents: 55711, coupon: '', url: 'https://www.amazon.com.br/dp/B0FSGL8YCN?tag=appsandroid20-20', imageUrl: 'https://m.media-amazon.com/images/I/41H9MaEFcTL._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Monitor Gamer LG UltraGear 24GS60F-B 24 polegadas 180Hz', store: 'Amazon', oldPriceCents: 79900, priceCents: 71155, coupon: '', url: 'https://www.amazon.com.br/dp/B0D8DPT7ZY?tag=jornalbits-20', imageUrl: 'https://m.media-amazon.com/images/I/61aIuJu0M0L._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Notebook Samsung Galaxy Book Go Snapdragon 7c, 4 GB RAM, 128 GB, 14 polegadas Full HD', store: 'Amazon', oldPriceCents: 309900, priceCents: 218405, coupon: '', url: 'https://www.amazon.com.br/dp/B0HD7RD8F1?tag=jornalbits-20', imageUrl: 'https://m.media-amazon.com/images/I/71mg-93pBzL._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Caixa de Som JBL Flip 7 Branca 25 W RMS IP68', store: 'Amazon', oldPriceCents: 62900, priceCents: 61900, coupon: '', url: 'https://www.amazon.com.br/dp/B0F7TCD2JQ/ref=cm_sw_r_as_gl_api_gl_i_TGTJZ4MXTRQCH8EDD3FF', imageUrl: 'https://m.media-amazon.com/images/I/61-TXy6sRTL._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Mouse Gamer Logitech G403 HERO com fio, sensor HERO 25K', store: 'Amazon', oldPriceCents: 24990, priceCents: 18822, coupon: '', url: 'https://www.amazon.com.br/dp/B07W6PD7QJ/ref=as_li_ss_tl', imageUrl: 'https://m.media-amazon.com/images/I/61CF3xAQtEL._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Headset JBL Quantum 650 Preto sem fio, Bluetooth + dongle 2,4 GHz', store: 'Amazon', oldPriceCents: 79900, priceCents: 55900, coupon: '', url: 'https://www.amazon.com.br/dp/B0FSGH4DJD/ref=sspa_dk_detail_2', imageUrl: 'https://m.media-amazon.com/images/I/61BiRo3RhEL._AC_SL400_.jpg', active: true, featured: false },
  { title: 'Tablet Samsung Galaxy Tab A11 64 GB, 8,7 polegadas, 4 GB RAM, Wi-Fi, Android 15', store: 'Amazon', oldPriceCents: 139900, priceCents: 108900, coupon: '', url: 'https://www.amazon.com.br/dp/B0FV11G92G', imageUrl: 'https://m.media-amazon.com/images/I/5151q3WfOvL._AC_SL400_.jpg', active: true, featured: false },
];

// Foto por título exato — usada no backfill abaixo e na inserção inicial.
const PHOTO_BY_TITLE: Record<string, string> = Object.fromEntries(
  [...FIRST_TEN, ...WITH_PHOTO].map((d) => [d.title, d.imageUrl]),
);

const existingDeals = await db.select().from(deals).limit(1);
if (existingDeals.length === 0) {
  await db.insert(deals).values([...FIRST_TEN, ...WITH_PHOTO]);
  console.log('Seed aplicado: 3 planos + links de produção + 18 ofertas (todas com foto).');
} else {
  // BACKFILL: o banco do Render já tinha as 18 ofertas, mas as 10 primeiras
  // estavam com imageUrl vazio. Preenche a foto por título exato, só onde
  // imageUrl está vazio ou nulo — sem duplicar, sem tocar em preço, link,
  // plano ou assinante. Roda a cada start da API (Docker CMD), então na
  // próxima inicialização no Render as fotos aparecem.
  let updated = 0;
  for (const [title, imageUrl] of Object.entries(PHOTO_BY_TITLE)) {
    if (!imageUrl) continue;
    const rows = await db
      .update(deals)
      .set({ imageUrl })
      .where(and(eq(deals.title, title), or(eq(deals.imageUrl, ''), isNull(deals.imageUrl))))
      .returning({ id: deals.id });
    updated += rows.length;
  }
  console.log(`Seed aplicado: 3 planos + links de produção. Ofertas já existiam — nada duplicado; fotos preenchidas em ${updated} oferta(s).`);
}
process.exit(0);
