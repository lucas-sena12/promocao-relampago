import { eq, and, or, isNull } from 'drizzle-orm';
import { db } from './db.js';
import { plans, settings, deals } from './schema.js';
import { PRODUCTION_PAYMENTS } from './actions.js';
/**
 * Seed dos dados públicos já verificados no original (estado em 11/12/2026).
 * - 3 planos com os preços exatos.
 * - settings com os links de produção do Mercado Pago.
 * - 36 ofertas ativas: as 18 eletrônicas iniciais + 18 novas de tudo
 *   (perfume, beleza, cozinha, casa, ferramentas, moda, esporte, pet,
 *   brinquedo, papelaria), com preços conferidos em 11/12/2026
 *   (preços mudam na loja — reconferir antes de divulgar como atuais).
 *   FOTO: as 36 ofertas têm imageUrl com a imagem pública do produto,
 *   conferida em 11/12/2026.
 *   O seed também faz BACKFILL: se o banco já tiver ofertas (caso do
 *   Render, onde as 10 primeiras estavam sem foto), ele preenche o
 *   imageUrl das que estão com imageUrl vazio, buscando por título exato,
 *   e INSERE as ofertas novas que faltam (por título exato), sem
 *   duplicar nada e sem tocar em preço, link, plano ou assinante.
 * - NÃO cria assinante nem código de admin aqui. O assinante inativo
 *   existente (1) deve vir pela migração em scripts/import-original.ts,
 *   e o código de admin deve ser criado via POST /actions setupAdmin
 *   DEPOIS do deploy, nunca versionado aqui.
 * - Idempotente: só insere as ofertas se a tabela deals estiver vazia,
 *   ou insere apenas as que faltam quando já houver ofertas, para não
 *   duplicar ao rodar o seed de novo (o Render roda seed a cada start).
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

// Ofertas 19–36 — de tudo, não só eletrônicos (11/12/2026, COM foto)
const NEW_VARIETY = [
  { title: 'Perfume Masculino Animale Eau de Toilette Original — 100 ml', store: 'Amazon', oldPriceCents: 50500, priceCents: 17499, coupon: '', url: 'https://www.promobit.com.br/oferta/perfume-animale-for-men-edt-masculino-100ml/', imageUrl: 'https://i.promobit.com.br/168/150931922017963048793794136575.jpg', active: true, featured: false },
  { title: 'David Beckham Perfume Classic Eau de Toilette Masculino — 50 ml', store: 'Amazon', oldPriceCents: 13900, priceCents: 8435, coupon: '', url: 'https://www.amazon.com.br/dp/B0BRN26CY7', imageUrl: 'https://i.zst.com.br/thumbs/12/e/35/-1449404737.jpg', active: true, featured: false },
  { title: 'Sérum Capilar Noturno Kérastase Nutritive 8H Magic Night — 90 ml', store: 'Amazon', oldPriceCents: 39900, priceCents: 29900, coupon: '', url: 'https://www.amazon.com.br/dp/B0BZZJWGPQ', imageUrl: 'https://static.thcdn.com/productimg/original/14510098-4455145740825631.jpg', active: true, featured: false },
  { title: 'Leave-In L\'Oréal Paris Elseve Reparação Total 5 Cicatri Renov — 100 ml', store: 'Amazon', oldPriceCents: 3590, priceCents: 2248, coupon: '', url: 'https://www.amazon.com.br/dp/B0CTTVR415', imageUrl: 'https://static.riachuelo.com.br/RCHLO/15453049001/portrait/ea75aa00d104a805c3df24ac28ccfb17626ecd66.jpg', active: true, featured: false },
  { title: 'Grill Elétrico Oster Burguer 2 em 1 com Estufa, 1200W, OGRL500 — 110V', store: 'Amazon', oldPriceCents: 32990, priceCents: 18990, coupon: '', url: 'https://www.amazon.com.br/dp/B00SIY3FW0', imageUrl: 'https://m.media-amazon.com/images/I/613pQ3UdxkL._AC_SL1000_.jpg', active: true, featured: false },
  { title: 'Sanduicheira Brunch Time 2 em 1 Elgin — Sanduicheira e Grill Antiaderente, Preta — 127V', store: 'Amazon', oldPriceCents: 9900, priceCents: 5444, coupon: '', url: 'https://www.amazon.com.br/dp/B0DCCFRMX8', imageUrl: 'https://http2.mlstatic.com/D_Q_NP_2X_716938-MLA99934815673_112025-V.jpeg', active: true, featured: false },
  { title: 'Kit de Ferramentas em Maleta Sparta, 165 Peças (modelo 1356355)', store: 'Amazon', oldPriceCents: 16500, priceCents: 6899, coupon: '', url: 'https://www.amazon.com.br/dp/B0BBJPCMQM', imageUrl: 'https://m.media-amazon.com/images/I/514+Orfu4WL._SL500_.jpg', active: true, featured: false },
  { title: 'Jogo de Chave Catraca Canhão Cachimbo com 40 Peças — Soquetes, Catraca Reversível, com Maleta', store: 'Mercado Livre', oldPriceCents: 7897, priceCents: 2961, coupon: '', url: 'https://www.promobit.com.br/oferta/jogo-de-chave-catraca-canhao-cachimbo-com-40-pecas-soquetes-kit-chaves-jogo-catraca-reversivel-soquetes-40-pecas-maleta-3316083/', imageUrl: 'https://i.promobit.com.br/168/511419637017970185778212862887.png', active: true, featured: false },
  { title: 'Camiseta Mizuno Run Spark Masculina', store: 'Amazon', oldPriceCents: 5690, priceCents: 4267, coupon: '', url: 'https://www.promobit.com.br/oferta/camiseta-mizuno-run-spark-masculina-1901980/', imageUrl: 'https://i.promobit.com.br/168/347093483917345386977205941880.jpg', active: true, featured: false },
  { title: 'Camiseta Puma Essentials No 1 Logo Masculina', store: 'Amazon', oldPriceCents: 10999, priceCents: 5990, coupon: '', url: 'https://www.promobit.com.br/oferta/camiseta-puma-essentials-no-1-logo-masculina-3126947/', imageUrl: 'https://i.promobit.com.br/168/207560196417924967709578105508.jpg', active: true, featured: false },
  { title: 'Kit 20 Itens Esportivos para Treino em Casa — Topsand Activewear', store: 'Mercado Livre', oldPriceCents: 5997, priceCents: 4897, coupon: '', url: 'https://www.promobit.com.br/oferta/kit-20-itens-esportivos-para-treino-em-casa-academia-fitness-funcional-com-elasticos-extensor-3208274/', imageUrl: 'https://i.promobit.com.br/168/627886728917945332477848480396.png', active: true, featured: false },
  { title: 'Kit Halteres Ajustável 6 em 1 15kg com Barra, Kettlebell e Suporte para Flexões', store: 'Amazon', oldPriceCents: 14990, priceCents: 13500, coupon: '', url: 'https://www.promobit.com.br/oferta/kit-halteres-ajustavel-6-em-1-15kg-com-barra-kettlebell-e-suporte-flexoes-3169285/', imageUrl: 'https://i.promobit.com.br/168/879616214517937481539674128451.jpg', active: true, featured: false },
  { title: 'Ração para Cães Adultos de Raças Pequenas Purina Dog Chow 15kg — Frango e Arroz', store: 'Amazon', oldPriceCents: 17479, priceCents: 12341, coupon: '', url: 'https://www.amazon.com.br/dp/B07Y2D83MY', imageUrl: 'https://m.media-amazon.com/images/I/41+s2JVcJbL._SS500__QL100_.jpg', active: true, featured: false },
  { title: 'Pack Ração Úmida Whiskas Sachê Frango ao Molho para Gatos Adultos — Leve 20 Pague 16', store: 'Amazon', oldPriceCents: 5420, priceCents: 3688, coupon: '', url: 'https://www.amazon.com.br/dp/B0DPXVPRGC', imageUrl: 'https://i.promobit.com.br/168/131146805117960379333653005010.jpg', active: true, featured: false },
  { title: 'Copag Marvel Comic Hunters — Jogo de Tabuleiro, 141 Cartas', store: 'Amazon', oldPriceCents: 19999, priceCents: 9799, coupon: '', url: 'https://www.amazon.com.br/Copag-Marvel-Comic-Hunters-Tabuleiro/dp/B0DQVB1MD7', imageUrl: 'https://i.promobit.com.br/168/306795407117966759146158881843.jpg', active: true, featured: false },
  { title: 'Papel Recicle A4 Multiuso 75g com 500 folhas 100% Reciclado — Jandaia', store: 'Amazon', oldPriceCents: 2990, priceCents: 2595, coupon: '', url: 'https://www.amazon.com.br/dp/B0CDC7NSFY', imageUrl: 'https://images.yampi.me/assets/stores/shop-3a/uploads/images/papel-sulfite-a4-75g-reciclado-jandaia-pacote-com-500-folhas-6678680654d67-large.png', active: true, featured: false },
  { title: 'Árvore de Natal Madeira Natalino Papai Noel Boneco de Neve Decoração Mesa — 18 cm, Abmidia', store: 'Leroy Merlin', oldPriceCents: 5590, priceCents: 4752, coupon: '', url: 'https://www.leroymerlin.com.br/arvore-de-natal-madeira-natalino-papai-noel-boneco-de-neve-decoracao-mesa-sala-casa-ornamentacao-advento-pinheiro_1572280734', imageUrl: 'https://cdn.leroymerlin.com.br/products/arvore_de_natal_madeira_natalino_papai_noel_boneco_de_neve_de_1572280734_38f0_600x600.jpg', active: true, featured: false },
  { title: 'Churrasqueira Elétrica Britânia 1500W Menos Fumaça BCQ10A — 220V', store: 'Amazon', oldPriceCents: 17400, priceCents: 10791, coupon: '', url: 'https://www.amazon.com.br/dp/B0DCKD3M48', imageUrl: 'https://a-static.mlcdn.com.br/1500x1500/churrasqueira-eletrica-de-mesa-britania-1500w-de-potencia-bcq10a/magazineluiza/240305900/22f93e0421daaf8fe690476696ac50cb.jpg', active: true, featured: false },
];

// Foto por título exato — usada no backfill abaixo e na inserção inicial.
const PHOTO_BY_TITLE: Record<string, string> = Object.fromEntries(
  [...FIRST_TEN, ...WITH_PHOTO, ...NEW_VARIETY].map((d) => [d.title, d.imageUrl]),
);

const existingDeals = await db.select().from(deals).limit(1);
if (existingDeals.length === 0) {
  await db.insert(deals).values([...FIRST_TEN, ...WITH_PHOTO, ...NEW_VARIETY]);
  console.log('Seed aplicado: 3 planos + links de produção + 36 ofertas (todas com foto).');
} else {
  // BACKFILL + SYNC: o banco do Render já tinha as 18 ofertas, mas as 10
  // primeiras estavam com imageUrl vazio, e as 18 novas de tudo ainda não
  // existiam lá. Preenche a foto por título exato, só onde imageUrl está
  // vazio ou nulo, e insere apenas as ofertas novas que faltam (por título
  // exato) — sem duplicar, sem tocar em preço, link, plano ou assinante.
  // Roda a cada start da API (Docker CMD), então na próxima inicialização
  // no Render o total vai para 36 ofertas.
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
  const existingTitles = new Set(
    (await db.select({ title: deals.title }).from(deals)).map((r) => r.title),
  );
  let inserted = 0;
  for (const d of NEW_VARIETY) {
    if (existingTitles.has(d.title)) continue;
    await db.insert(deals).values([d]);
    existingTitles.add(d.title);
    inserted += 1;
  }
  console.log(`Seed aplicado: 3 planos + links de produção. Ofertas já existiam — nada duplicado; fotos preenchidas em ${updated} oferta(s); ofertas novas inseridas: ${inserted}.`);
}
process.exit(0);
