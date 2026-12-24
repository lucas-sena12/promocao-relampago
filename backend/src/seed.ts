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

// Ofertas 37–76 — mais 40 de tudo (11/12/2026 à noite, COM foto).
// Preços conferidos nas páginas/listagens do Promobit e lojas (Centauro,
// Ri Happy) na noite de 11/12/2026; a maioria dos links é a oferta
// individual do Promobit, que leva à loja indicada. Preços mudam rápido
// na loja — reconferir antes de divulgar como atuais. As 36 anteriores
// foram reconferidas na mesma noite: nenhuma evidência clara de promoção
// encerrada/link quebrado (Amazon bloqueia conferência direta), então
// nenhuma foi removida; total esperado: 36 + 40 = 76 ofertas ativas.
const NEW_40 = [
  // Eletrônicos / games (12)
  { title: 'Teclado Sem Fio Mecânico Gamer Husky Nomadic, RGB, Switch Gateron G Pro Brown, Bluetooth, ABNT2, Preto', store: 'KaBuM!', oldPriceCents: 44443, priceCents: 22800, coupon: '', url: 'https://www.promobit.com.br/oferta/teclado-sem-fio-mecanico-gamer-husky-nomadic-rgb-switch-gateron-g-pro-brown-bluetooth-abnt2-preto-3316962/', imageUrl: 'https://i.promobit.com.br/168/875363613017970367957823764856.png', active: true, featured: false },
  { title: 'Mouse Gamer Fortrek Vickers New Edition RGB 8000 DPI 6 Botões Preto - 77246', store: 'KaBuM!', oldPriceCents: 9090, priceCents: 4751, coupon: '', url: 'https://www.promobit.com.br/oferta/mouse-gamer-fortrek-vickers-new-edition-rgb-8000-dpi-6-botoes-preto-77246-3316899/', imageUrl: 'https://i.promobit.com.br/168/970426970717970355937800267602.png', active: true, featured: false },
  { title: 'Headset Gamer Havit H2038U RGB 7.1 Driver 50mm USB Branco', store: 'KaBuM!', oldPriceCents: 35293, priceCents: 11263, coupon: '', url: 'https://www.promobit.com.br/oferta/headset-gamer-havit-h2038u-rgb-71-driver-50mm-usb-branco-3316877/', imageUrl: 'https://i.promobit.com.br/168/743688487217970350759785316085.jpg', active: true, featured: false },
  { title: 'Headset Gamer Razer BlackShark V2 X Drivers 50mm Microfone Cardioide Surround 7.1 3.5 mm Preto - RZ04-03240100', store: 'KaBuM!', oldPriceCents: 52631, priceCents: 24639, coupon: '', url: 'https://www.promobit.com.br/oferta/headset-gamer-razer-blackshark-v2-x-drivers-50mm-microfone-cardioide-surround-71-35-mm-preto-rz04-03240100-3316868/', imageUrl: 'https://i.promobit.com.br/168/491160152917970350694570365916.png', active: true, featured: false },
  { title: 'Streaming Player Amazon Fire TV Stick 4K Wi-Fi 6 Dolby Vision HDR10+ Controle por Voz com Alexa Preto - B0GSGYB632', store: 'KaBuM!', oldPriceCents: 73322, priceCents: 34231, coupon: '', url: 'https://www.promobit.com.br/oferta/streaming-player-amazon-fire-tv-stick-4k-wi-fi-6-dolby-vision-hdr10-controle-por-voz-com-alexa-preto-b0gsgyb632-3316267/', imageUrl: 'https://i.promobit.com.br/168/874443240417970220452111955275.png', active: true, featured: false },
  { title: 'Processador AMD Ryzen 7 5700X 3.4GHz (4.6GHz Max Turbo) Cache 36MB 8 Núcleos 16 Threads', store: 'KaBuM!', oldPriceCents: 234614, priceCents: 103900, coupon: '', url: 'https://www.promobit.com.br/oferta/processador-amd-ryzen-7-5700x-34ghz-46ghz-max-turbo-cache-36mb-8-nucleos-16-thr-3315689/', imageUrl: 'https://i.promobit.com.br/168/126235207917970139978733296599.jpg', active: true, featured: false },
  { title: 'Microfone Gamer Fifine A6V Ampligame RGB, USB Condensador, com Suporte Tripé, PC PS4 PS5, Preto', store: 'KaBuM!', oldPriceCents: 28234, priceCents: 10200, coupon: '', url: 'https://www.promobit.com.br/oferta/microfone-gamer-fifine-a6v-ampligame-rgb-usb-condensador-com-suporte-tripe-pc-ps4-ps5-preto-3315882/', imageUrl: 'https://i.promobit.com.br/168/825015703317970203107516701051.png', active: true, featured: false },
  { title: 'Roku Streaming Stick HD 2025 - Dispositivo de streaming para TV com controle', store: 'Amazon', oldPriceCents: 39990, priceCents: 18990, coupon: '', url: 'https://www.promobit.com.br/oferta/roku-streaming-stick-hd-2025-dispositivo-de-streaming-para-tv-hdfhd-com-controle-3316873/', imageUrl: 'https://i.promobit.com.br/168/545623581117970402934620885863.png', active: true, featured: false },
  { title: 'Bundle Nintendo Switch + Super Mario Bros Wonder + 3 Meses de Assinatura Nintendo Switch Online', store: 'Amazon', oldPriceCents: 229900, priceCents: 159900, coupon: '', url: 'https://www.promobit.com.br/oferta/bundle-nintendo-switch-super-mario-bros-wonder-3-meses-de-assinatura-nintendo-switch-online-3317046/', imageUrl: 'https://i.promobit.com.br/168/829203629217970395501685066192.jpg', active: true, featured: true },
  { title: 'Headset Sem Fio Logitech Zone 300 com Microfone Flip-to-mute e Cancelamento de Ruído, Bluetooth', store: 'Amazon', oldPriceCents: 47990, priceCents: 29990, coupon: '', url: 'https://www.promobit.com.br/oferta/headset-sem-fio-logitech-zone-300-com-microfone-flip-to-mute-com-cancelamento-de-ruido-conexao-bluetooth-bateria-recar-3317039/', imageUrl: 'https://i.promobit.com.br/168/356262913117970393161177971840.jpg', active: true, featured: false },
  { title: 'Death Stranding Versão do Diretor - Playstation 5', store: 'Amazon', oldPriceCents: 18900, priceCents: 9800, coupon: '', url: 'https://www.promobit.com.br/oferta/death-stranding-versao-do-diretor-playstation-5-3317020/', imageUrl: 'https://i.promobit.com.br/168/475089918717970387173226788843.jpg', active: true, featured: false },
  { title: 'Monitor Gamer AOC AGON G4S 25 polegadas 310Hz 0.3ms HDR10 IPS Base Ajustável 25G4SP', store: 'Amazon', oldPriceCents: 149900, priceCents: 105900, coupon: '', url: 'https://www.promobit.com.br/oferta/monitor-gamer-aoc-agon-g4s-25-310hz-03ms-hdr10-ips-base-ajustavel-25g4sp-3316969/', imageUrl: 'https://i.promobit.com.br/168/785875516617970370948343568101.jpg', active: true, featured: false },
  // Perfume / beleza (6)
  { title: 'Conjunto 1 Million Gold Masculino Perfume Eau de Parfum Intense 100ml + Shower Gel 100ml', store: 'Beleza na Web', oldPriceCents: 81890, priceCents: 44190, coupon: '', url: 'https://www.promobit.com.br/oferta/conjunto-1-million-gold-masculino-perfume-eau-de-parfum-intense-100ml-shower-gel-100ml-3308957/', imageUrl: 'https://i.promobit.com.br/168/352649847917968435918472055218.png', active: true, featured: false },
  { title: 'Oil Reflections Light Óleo Capilar 100ml', store: 'Beleza na Web', oldPriceCents: 29590, priceCents: 11490, coupon: '', url: 'https://www.promobit.com.br/oferta/oil-reflections-light-oleo-capilar-100ml-3310995/', imageUrl: 'https://i.promobit.com.br/168/518402286417964837184233816813.png', active: true, featured: false },
  { title: 'Fusion Máscara Reparadora Capilar 500ml', store: 'Beleza na Web', oldPriceCents: 42190, priceCents: 17990, coupon: '', url: 'https://www.promobit.com.br/oferta/fusion-mascara-reparadora-500ml-3310994/', imageUrl: 'https://i.promobit.com.br/168/878984786217969095464236719341.png', active: true, featured: false },
  { title: 'Essentials Neutrals Paleta de Sombras 3g', store: 'Beleza na Web', oldPriceCents: 4590, priceCents: 1790, coupon: '', url: 'https://www.promobit.com.br/oferta/essentials-neutrals-paleta-de-sombras-3g-3311014/', imageUrl: 'https://i.promobit.com.br/168/261618073517969097248087771782.png', active: true, featured: false },
  { title: 'Kit Malbec Cuidados (2 Produtos)', store: 'Beleza na Web', oldPriceCents: 8480, priceCents: 4990, coupon: '', url: 'https://www.promobit.com.br/oferta/kit-malbec-cuidados-2-produtos-3310947/', imageUrl: 'https://i.promobit.com.br/168/903164158417969090596450519008.png', active: true, featured: false },
  { title: 'Kit Cuide-se Bem Deleite Presente de Natal (4 Produtos)', store: 'Beleza na Web', oldPriceCents: 18460, priceCents: 13990, coupon: '', url: 'https://www.promobit.com.br/oferta/kit-cuide-se-bem-deleite-presente-de-natal-4-produtos-3310940/', imageUrl: 'https://i.promobit.com.br/168/430725690717969089339369508333.png', active: true, featured: false },
  // Cozinha / casa (6)
  { title: 'Fritadeira Air Fryer Forno Oven 12L Mondial Vermelho Inox 2000W AFON12LRI', store: 'Magazine Luiza', oldPriceCents: 86990, priceCents: 38472, coupon: '', url: 'https://www.promobit.com.br/oferta/fritadeira-air-fryer-forno-oven-12l-mondial-vermelho-inox-2000w-afon12lri-3316965/', imageUrl: 'https://i.promobit.com.br/168/163249785517970369135839487804.png', active: true, featured: true },
  { title: 'Purificador de Água Consul CPB34ASVNA Refrigeração Eletrônica Água Fria e Natural', store: 'Magazine Luiza', oldPriceCents: 59999, priceCents: 44486, coupon: '', url: 'https://www.promobit.com.br/oferta/purificador-de-agua-consul-cpb34asvna-refrigeracao-eletronica-agua-fria-e-natural-3316930/', imageUrl: 'https://i.promobit.com.br/168/213339280417970361371702356017.png', active: true, featured: false },
  { title: 'Conjunto Sala de Jantar Mesa Tampo de Madeira 4 Cadeiras Talita Madesa', store: 'Magazine Luiza', oldPriceCents: 64999, priceCents: 41899, coupon: '', url: 'https://www.promobit.com.br/oferta/conjunto-sala-de-jantar-mesa-tampo-de-madeira-4-cadeiras-talita-madesa-3316939/', imageUrl: 'https://i.promobit.com.br/168/920772497817970363736000177081.png', active: true, featured: false },
  { title: 'Guarda-Roupa Casal Harvard 3 Portas 2 Gavetas com Espelho 100% Mdf Off White Nogueira - Panorama Móveis', store: 'Magazine Luiza', oldPriceCents: 120898, priceCents: 87468, coupon: '', url: 'https://www.promobit.com.br/oferta/guarda-roupa-casal-harvard-3-portas-2-gavetas-com-espelho-100-mdf-off-whitenogueira-panorama-moveis-3316949/', imageUrl: 'https://i.promobit.com.br/168/329632162917970366149649659709.png', active: true, featured: false },
  { title: 'Lavadora de Roupas Electrolux 9kg 10 Programas de Lavagem Branco Efficient Care LED09', store: 'Magazine Luiza', oldPriceCents: 165900, priceCents: 144287, coupon: '', url: 'https://www.promobit.com.br/oferta/lavadora-de-roupas-electrolux-9kg-10-programas-de-lavagem-branco-efficient-care-led09-3316947/', imageUrl: 'https://i.promobit.com.br/168/833730002517970365548884591795.png', active: true, featured: false },
  { title: 'Freezer Horizontal Electrolux 400L Smart Bivolt (HI440T)', store: 'Magazine Luiza', oldPriceCents: 314990, priceCents: 279900, coupon: '', url: 'https://www.promobit.com.br/oferta/freezer-horizontal-electrolux-400l-smartbivolt-hi440t-3316931/', imageUrl: 'https://i.promobit.com.br/168/507487146017970361375773622207.png', active: true, featured: false },
  // Pet / brinquedos / bebê / decoração (11)
  { title: 'Ração para Cães Adultos Alpo, Carne Grelhada com Vegetais, 18kg', store: 'Amazon', oldPriceCents: 20999, priceCents: 14290, coupon: '', url: 'https://www.amazon.com.br/dp/B07ZSD3YZ7/ref=as_li_ss_tl', imageUrl: 'https://i.promobit.com.br/96/199240497317969324143536115389.jpg', active: true, featured: false },
  { title: 'Areia Sanitária para Gato, Grãos Grossos, Alta Absorção e Controle de Odor, 4kg', store: 'Mercado Livre', oldPriceCents: 5999, priceCents: 2999, coupon: '', url: 'https://www.promobit.com.br/oferta/areia-sanitaria-para-gato-de-graos-grossos-com-alta-absorcao-e-controle-de-odor-4kg-3309701/', imageUrl: 'https://i.promobit.com.br/96/756870499017968595539335015582.png', active: true, featured: false },
  { title: 'LEGO Capacete Ayrton Senna 43024', store: 'Amazon', oldPriceCents: 79999, priceCents: 49588, coupon: '', url: 'https://www.promobit.com.br/oferta/lego-capacete-ayrton-senna-43024-3301016/', imageUrl: 'https://i.promobit.com.br/168/272630022717966595947631760467.png', active: true, featured: false },
  { title: 'Jogo de Tabuleiro Banco Imobiliário - Estrela', store: 'Ri Happy', oldPriceCents: 19999, priceCents: 9599, coupon: '', url: 'https://www.rihappy.com.br/jogo-de-tabuleiro-banco-imobiliario-estrela/p', imageUrl: 'https://imgs.pontofrio.com.br/1563365200/1xg.jpg', active: true, featured: false },
  { title: 'Jogo de Tabuleiro Devir Catan', store: 'Amazon', oldPriceCents: 35400, priceCents: 28990, coupon: '', url: 'https://www.promobit.com.br/oferta/jogo-de-tabuleiro-devir-catan-3277233/', imageUrl: 'https://i.promobit.com.br/168/453388119017959819312983542145.jpg', active: true, featured: false },
  { title: 'Fralda Pampers Premium Care Pants Calça Tam XG', store: 'Magazine Luiza', oldPriceCents: 15839, priceCents: 7999, coupon: '', url: 'https://www.promobit.com.br/oferta/fralda-pampers-premium-care-pants-calca-tam-xg-3273920/', imageUrl: 'https://i.promobit.com.br/168/270417542117958853407472497972.png', active: true, featured: false },
  { title: 'Cadeira Auto Chicco Kaily de 0 a 13kg - Preto', store: 'Ri Happy', oldPriceCents: 199900, priceCents: 49991, coupon: '', url: 'https://www.rihappy.com.br/cadeira-auto-chicco-kaily-de-0-a-13kg-preto/p', imageUrl: 'https://rihappy.vteximg.com.br/arquivos/ids/3056120-880-880/Cadeira-Auto---Chicco---Kaily---De-0-a-13kg---Preto-1.jpg?v=637864929006400000', active: true, featured: false },
  { title: 'Lenço Umedecido Babysec Pacote Econômico 192 Folhas', store: 'Amazon', oldPriceCents: 2909, priceCents: 1999, coupon: '', url: 'https://www.promobit.com.br/oferta/lenco-umedecido-babysec-pacote-economico-192-folhas-3276673/', imageUrl: 'https://i.promobit.com.br/168/614551569717959697555046875901.jpg', active: true, featured: false },
  { title: 'Espelho Lopazzi Grande Corpo Inteiro Decorativo Polido Moderno 90x40cm Quarto Sala Banheiro', store: 'Mercado Livre', oldPriceCents: 19997, priceCents: 7999, coupon: '', url: 'https://www.promobit.com.br/oferta/espelho-lopazzi-grande-corpo-inteiro-decorativo-polido-moderno-90x40cm-quarto-sala-banheiro-3285558/', imageUrl: 'https://i.promobit.com.br/168/944712776017961580989296466875.jpg', active: true, featured: false },
  { title: 'Kit 5 Quadros Decorativos Mdf Minimalista Boho Sala Hall', store: 'Mercado Livre', oldPriceCents: 3699, priceCents: 2621, coupon: '', url: 'https://www.promobit.com.br/oferta/kit-5-quadros-decorativos-mdf-minimalista-boho-sala-hall-3221016/', imageUrl: 'https://i.promobit.com.br/168/989777191017948769284497559655.png', active: true, featured: false },
  { title: 'Lustre Pendente Moderna Led Luminária Dourado Redondo Sala 127/220v', store: 'Mercado Livre', oldPriceCents: 16999, priceCents: 7819, coupon: '', url: 'https://www.promobit.com.br/oferta/lustre-pendente-moderna-ledluminaria-dourado-redondo-sala-127220v-dourado-3294862/', imageUrl: 'https://i.promobit.com.br/168/440921786217964086217247779114.png', active: true, featured: false },
  // Roupas / esporte / outros (5)
  { title: 'Tênis Fila Racer Comet 2', store: 'Centauro', oldPriceCents: 39999, priceCents: 17900, coupon: '', url: 'https://www.promobit.com.br/promocoes/loja/centauro/', imageUrl: 'https://imgcentauro-a.akamaihd.net/1024x1024/M17QZF06A1.jpg', active: true, featured: false },
  { title: 'Camiseta Feminina Nike Manga Curta Sportswear Club', store: 'Centauro', oldPriceCents: 12999, priceCents: 5200, coupon: '', url: 'https://www.centauro.com.br/camiseta-feminina-nike-manga-curta-sportswear-club-979337.html', imageUrl: 'https://imgcentauro-a.akamaihd.net/1300x1300/97933762A2.jpg', active: true, featured: false },
  { title: 'Tênis Masculino Nike Run Defy', store: 'Centauro', oldPriceCents: 34999, priceCents: 22999, coupon: '', url: 'https://www.centauro.com.br/tenis-nike-run-defy-masculino-995995.html', imageUrl: 'https://imgcentauro-a.akamaihd.net/1300x1300/9959953CA2.jpg', active: true, featured: false },
  { title: 'Mala Oxer Same Is New 2 - 20L', store: 'Centauro', oldPriceCents: 19999, priceCents: 8359, coupon: '', url: 'https://www.centauro.com.br/mala-oxer-same-is-new-2-981243.html?cor=05', imageUrl: 'https://imgcentauro-a.akamaihd.net/1300x1300/98124305A6.jpg', active: true, featured: false },
  { title: 'Mochila Puma Phase Backpack', store: 'Mercado Livre', oldPriceCents: 19999, priceCents: 11300, coupon: '', url: 'https://www.promobit.com.br/oferta/mochila-puma-phase-backpack-3299025/', imageUrl: 'https://catalog.livelo.com.br/GRM%2FPRD5326654%2FSKU6750697%2FLARGE%2F1629586207%2FMochila-Puma-Phase-Backpack-Unissex--Preto-nico-Preto.jpeg', active: true, featured: false },
];

// Ofertas diárias 12/12/2026 — 8 novas de tudo, COM foto, verificadas nas
// páginas de oferta do Promobit indicadas em cada url na manhã de
// 12/12/2026. Total esperado: 76 + 8 = 84 ofertas ativas.
const NEW_DAILY_DEC12 = [
  { title: 'Notebook Dell Inspiron I15-I1300-A30P 15.6" Full HD, 13ª Gen Intel Core i5, 8GB, 512GB SSD, Win 11, Preto Carbono', store: 'Amazon', oldPriceCents: 450000, priceCents: 379900, coupon: '', url: 'https://www.promobit.com.br/oferta/notebook-dell-inspiron-i15-i1300-a30p-156-full-hd-13-gen-intel-core-i5-8gb-512gb-ssd-win-11-preto-carbono-3318670/', imageUrl: 'https://i.promobit.com.br/168/594509128817970795242319081435.jpg', active: true, featured: false },
  { title: 'Perfume Armani Sì Passione EDP 50ml Feminino', store: 'Mercado Livre', oldPriceCents: 90900, priceCents: 41500, coupon: 'BOASFESTAS', url: 'https://www.promobit.com.br/oferta/perfume-armani-si-passione-edp-50ml-feminino-3318707/', imageUrl: 'https://i.promobit.com.br/168/683067319317970798892921566468.png', active: true, featured: false },
  { title: 'Airfryer Wap Prosdócimo Af01 4,5 Litros Visor E Luz Interna', store: 'Mercado Livre', oldPriceCents: 38100, priceCents: 23800, coupon: '', url: 'https://www.promobit.com.br/oferta/airfryer-wap-prosdocimo-af01-45-litros-visor-e-luz-interna-3318688/', imageUrl: 'https://i.promobit.com.br/168/247678051817970797136989600872.png', active: true, featured: false },
  { title: 'Tenis Kappa Pulse RX Corrida Conforto', store: 'Mercado Livre', oldPriceCents: 28999, priceCents: 9200, coupon: '', url: 'https://www.promobit.com.br/oferta/tenis-kappa-pulse-rx-corrida-conforto-3318689/', imageUrl: 'https://i.promobit.com.br/168/390423461917970797077189300794.png', active: true, featured: false },
  { title: 'Ração pra Cães Adultos Special sabor Frango e Carne 15kg Golden', store: 'Shopee', oldPriceCents: 19490, priceCents: 9900, coupon: 'resgate em https://promoby.me/8wx4y1omai', url: 'https://www.promobit.com.br/oferta/racao-pra-caes-adultos-special-sabor-frango-e-carne-15kg-golden-3317628/', imageUrl: 'https://i.promobit.com.br/168/480154507317970465478434284399.jpg', active: true, featured: false },
  { title: 'Jogo De Detetive Estrela Com Aplicativo', store: 'Amazon', oldPriceCents: 11999, priceCents: 5715, coupon: '', url: 'https://www.promobit.com.br/oferta/jogo-de-detetive-estrela-com-aplicativo-3318081/', imageUrl: 'https://i.promobit.com.br/168/246360426417970748535298057697.png', active: true, featured: false },
  { title: 'Aspirador Britania 2 Em1 Bas14a 12.5 L 1500w', store: 'Mercado Livre', oldPriceCents: 35479, priceCents: 14300, coupon: '', url: 'https://www.promobit.com.br/oferta/aspirador-britania-2-em1-bas14a-125-l-1500w-3318680/', imageUrl: 'https://i.promobit.com.br/168/792962872117970798898864427909.png', active: true, featured: false },
  { title: 'iCLAMPER Energia 5 Tomadas Lcf Preto Filtro De Linha E Protetor Elétrico Dps Bivolt', store: 'Shopee', oldPriceCents: 7300, priceCents: 4900, coupon: 'resgate em https://promoby.me/twxirfuef3', url: 'https://www.promobit.com.br/oferta/iclamper-energia-5-tomadas-lcf-preto-filtro-de-linha-e-protetor-eletrico-dps-bivolt-3318708/', imageUrl: 'https://i.promobit.com.br/168/618588739417970798907513838297.jpg', active: true, featured: false },
];

// Ofertas diárias 13/12/2026 — 8 novas de tudo, COM foto, verificadas nas
// páginas de oferta do Promobit indicadas em cada url na manhã de
// 13/12/2026 (Pantene, ducha, café e piscina postadas minutos antes;
// perfume há 1 d; shorts há 3 d; fone há 4 d; Simparic com oferta
// relacionada há 1 h a R$ 95,66 — preço da página linkada: R$ 92,46).
// Total esperado: 84 + 8 = 92 ofertas ativas.
const NEW_DAILY_DEC13 = [
  { title: 'Pantene Pro-v Óleo Capilar Queratina Milagroso Finalizador Leave-in 95 Ml', store: 'Amazon', oldPriceCents: 3895, priceCents: 2470, coupon: '', url: 'https://www.promobit.com.br/oferta/pantene-pro-v-oleo-capilar-queratina-milagroso-finalizador-leave-in-95-ml-3322937/', imageUrl: 'https://i.promobit.com.br/168/983804720317971640653007379048.jpg', active: true, featured: false },
  { title: 'Ducha Elétrica Tramontina 3 Temp 4400W 220V', store: 'Amazon', oldPriceCents: 7988, priceCents: 4300, coupon: '', url: 'https://www.promobit.com.br/oferta/ducha-eletrica-tramontina-3-temp-4400w-220v-3322932/', imageUrl: 'https://i.promobit.com.br/168/687319607117971638293850930437.jpg', active: true, featured: false },
  { title: 'Café 3 Corações Moído Premium Estrada Real 500G', store: 'Amazon', oldPriceCents: 6157, priceCents: 2598, coupon: '', url: 'https://www.promobit.com.br/oferta/cafe-3-coracoes-moido-premium-estrada-real-500g-3322911/', imageUrl: 'https://i.promobit.com.br/168/114301704917971632935467695775.jpg', active: true, featured: false },
  { title: 'Piscina Inflável Mor, 4.600 Litros', store: 'Amazon', oldPriceCents: 48915, priceCents: 22800, coupon: '', url: 'https://www.promobit.com.br/oferta/piscina-inflavel-mor-4600-litros-3322908/', imageUrl: 'https://i.promobit.com.br/168/600220131717971630473177829014.jpg', active: true, featured: true },
  { title: 'Fone de Ouvido Bluetooth 5.3 Sem Fio Anker Soundcore P20i', store: 'Amazon', oldPriceCents: 24900, priceCents: 9600, coupon: '', url: 'https://www.promobit.com.br/oferta/fone-de-ouvido-bluetooth-53-sem-fio-anker-soundcore-p20i-3306677/', imageUrl: 'https://i.promobit.com.br/168/980073444217967780743897683585.jpg', active: true, featured: false },
  { title: 'Perfume Árabe Lattafa Fakhar Black EDP 100ml', store: 'Amazon', oldPriceCents: 34999, priceCents: 16800, coupon: '', url: 'https://www.promobit.com.br/oferta/perfume-lattafa-fakhar-black-masculino-edp-100ml/', imageUrl: 'https://i.promobit.com.br/168/562171700117970470753036865143.jpg', active: true, featured: false },
  { title: 'Shorts Nike Club Flow', store: 'Centauro', oldPriceCents: 29999, priceCents: 14900, coupon: '', url: 'https://www.promobit.com.br/oferta/shorts-nike-club-flow-3313095/', imageUrl: 'https://i.promobit.com.br/168/180049032417969465283818420790.png', active: true, featured: false },
  { title: 'Zoetis Simparic 10mg Para Cães De 2,6 A 5kg Com 3 Comprimidos', store: 'Amazon', oldPriceCents: 21599, priceCents: 9246, coupon: '', url: 'https://www.promobit.com.br/oferta/zoetis-simparic-10mg-para-caes-de-2-6-a-5kg-com-3-comprimidos-3141116/', imageUrl: 'https://i.promobit.com.br/168/169954711417929338101372410639.jpg', active: true, featured: false },
];

// Ofertas diárias 14/12/2026 — 8 novas de tudo, COM foto, verificadas nas
// páginas de oferta do Promobit indicadas em cada url na manhã de
// 14/12/2026 (postadas minutos antes). Total esperado: 92 + 8 = 100.
const NEW_DAILY_DEC14 = [
  { title: 'Perfume Burberry Goddess EDP 50ml Feminino', store: 'Mercado Livre', oldPriceCents: 80885, priceCents: 46800, coupon: '', url: 'https://www.promobit.com.br/oferta/perfume-burberry-goddess-edp-50ml-feminino-3324933/', imageUrl: 'https://i.promobit.com.br/168/162490663717972525138767558499.png', active: true, featured: false },
  { title: 'Mario Kart 8 Deluxe - Nintendo Switch', store: 'Amazon', oldPriceCents: 34900, priceCents: 28900, coupon: '', url: 'https://www.promobit.com.br/oferta/mario-kart-8-deluxe-nintendo-switch-3324931/', imageUrl: 'https://i.promobit.com.br/168/880913649217972525142633465350.jpg', active: true, featured: false },
  { title: 'Fralda-Calça MamyPoko Superproteção XG 24 Unidades', store: 'Amazon', oldPriceCents: 4290, priceCents: 2601, coupon: '', url: 'https://www.promobit.com.br/oferta/fralda-calca-mamypoko-superprotecao-xg-24-unidades-3324913/', imageUrl: 'https://i.promobit.com.br/168/685326833117972522659955101964.jpg', active: true, featured: false },
  { title: 'KitKat Creme Chocolate com Pedaços Crocantes 330g', store: 'Amazon', oldPriceCents: 2799, priceCents: 1874, coupon: '', url: 'https://www.promobit.com.br/oferta/kitkat-creme-chocolate-pedacos-crocantes-330g-3324893/', imageUrl: 'https://i.promobit.com.br/168/152961454617972519756802179339.jpg', active: true, featured: false },
  { title: 'Kit Camisa Bahia I e II 2526 Torcedor Puma Masculina', store: 'Netshoes', oldPriceCents: 65998, priceCents: 17099, coupon: '', url: 'https://www.promobit.com.br/oferta/kit-camisa-bahia-i-e-ii-2526-torcedor-puma-masculina-3324887/', imageUrl: 'https://i.promobit.com.br/168/667720261117972518956238065214.png', active: true, featured: true },
  { title: 'Micro-ondas Electrolux Prata 23L Efficient 127V', store: 'Mercado Livre', oldPriceCents: 69900, priceCents: 49300, coupon: '', url: 'https://www.promobit.com.br/oferta/micro-ondas-electrolux-prata-23l-efficient-127v-3324871/', imageUrl: 'https://i.promobit.com.br/168/320799355817972517241535303437.png', active: true, featured: false },
  { title: 'Tablet Lenovo Idea Tab 11 Polegadas 90Hz Octa-core 4GB RAM 128GB Wi-Fi 5 Android 15 Caneta e Capa', store: 'Amazon', oldPriceCents: 179900, priceCents: 159900, coupon: '', url: 'https://www.promobit.com.br/oferta/tablet-lenovo-idea-tab-11-128gb-8gb-wi-fi-caneta-3324914/', imageUrl: 'https://i.promobit.com.br/168/726573342017972522685071074855.jpg', active: true, featured: false },
  { title: 'Buba Chocalho Com Mordedor Coelhinho', store: 'Amazon', oldPriceCents: 3090, priceCents: 2000, coupon: '', url: 'https://www.promobit.com.br/oferta/buba-chocalho-girafinha-3324890/', imageUrl: 'https://i.promobit.com.br/168/515480773017972518944356643925.jpg', active: true, featured: false },
];

// Ofertas diárias 15/12/2026 — 8 novas de tudo, COM foto, verificadas nas
// páginas de oferta do Promobit indicadas em cada url na manhã de
// 15/12/2026. Total esperado: 100 + 8 = 108 ofertas ativas.
const NEW_DAILY_DEC15 = [
  { title: 'Mouse Gamer Sem Fio Havit Houyi M4 Pro X Sensor Paw3311 22000 Dpi Com Dock De Carregamento Branco', store: 'KaBuM!', oldPriceCents: 33332, priceCents: 8900, coupon: 'PERI10', url: 'https://www.promobit.com.br/oferta/mouse-gamer-sem-fio-havit-houyi-m4-pro-x-sensor-paw3311-22000-dpi-com-dock-de-carregamento-branco-3328184/', imageUrl: 'https://i.promobit.com.br/168/420605066817973375269270887728.png', active: true, featured: false },
  { title: 'Perfume Ralph Lauren Polo Blue EDT 125ml', store: 'Mercado Livre', oldPriceCents: 82900, priceCents: 43900, coupon: 'BOASFESTAS', url: 'https://www.promobit.com.br/oferta/perfume-ralph-lauren-polo-blue-edt-125ml-3328176/', imageUrl: 'https://i.promobit.com.br/168/244786652517973374631553487617.png', active: true, featured: false },
  { title: 'Wolff - Xícara De Chá De Porcelana Dubai Preto E Dourado 200ml', store: 'Amazon', oldPriceCents: 13540, priceCents: 6330, coupon: '', url: 'https://www.promobit.com.br/oferta/wolff-xicara-de-cha-de-porcelana-dubai-preto-e-dourado-200ml-3327921/', imageUrl: 'https://i.promobit.com.br/168/645737179017973325359870690359.jpg', active: true, featured: false },
  { title: 'Tênis Nike P-6000 Masculino', store: 'Nike', oldPriceCents: 89999, priceCents: 46548, coupon: 'PRIMEIRACOMPRA', url: 'https://www.promobit.com.br/oferta/tenis-nike-p-6000-masculino-3324919/', imageUrl: 'https://i.promobit.com.br/168/647806788317972523129080741705.jpg', active: true, featured: true },
  { title: 'Scalibor Coleira Antiparasitaria Caes Porte Medio 19g 48cm', store: 'Amazon', oldPriceCents: 11950, priceCents: 4389, coupon: '', url: 'https://www.promobit.com.br/oferta/scalibor-coleira-antiparasitaria-caes-porte-medio-19g-48cm-3327562/', imageUrl: 'https://i.promobit.com.br/168/661069487817972975529694976440.jpg', active: true, featured: false },
  { title: 'LEGO Super Mario Game Boy 72046 (421 Peças)', store: 'Amazon', oldPriceCents: 55999, priceCents: 33248, coupon: '', url: 'https://www.promobit.com.br/oferta/lego-super-mario-game-boy-72046-421-pecas-3327963/', imageUrl: 'https://i.promobit.com.br/168/635361236417973336192531783802.jpg', active: true, featured: false },
  { title: 'Oreo Biscoito Recheado Mini Original Display Com 10 Unidades De 35G', store: 'Amazon', oldPriceCents: 3690, priceCents: 2159, coupon: '', url: 'https://www.promobit.com.br/oferta/oreo-biscoito-recheado-mini-original-display-com-10-unidades-de-35g-3328235/', imageUrl: 'https://i.promobit.com.br/168/590736148917973382391304109475.jpg', active: true, featured: false },
  { title: 'Azeite De Oliva Gallo 400ml, 400ml', store: 'Magazine Luiza', oldPriceCents: 3899, priceCents: 2050, coupon: '', url: 'https://www.promobit.com.br/oferta/azeite-de-oliva-gallo-400ml-400ml-3326520/', imageUrl: 'https://i.promobit.com.br/168/710884425617972756018904730516.png', active: true, featured: false },
];

// Ofertas diárias 16/12/2026 — 8 novas de tudo, COM foto, verificadas nas
// páginas de oferta do Promobit indicadas em cada url na manhã de
// 16/12/2026 (postadas minutos antes). Total esperado: 108 + 8 = 116.
const NEW_DAILY_DEC16 = [
  { title: 'Kit 21 Potes Plásticos Com Tampa Tamanhos Variados Livre Bpa', store: 'Mercado Livre', oldPriceCents: 6500, priceCents: 3429, coupon: '', url: 'https://www.promobit.com.br/oferta/kit-21-potes-plasticos-com-tampa-tamanhos-variados-livre-bpa-3331552/', imageUrl: 'https://i.promobit.com.br/168/903049434017974252334271533712.png', active: true, featured: false },
  { title: 'Camiseta do Flamengo Masculina Braziline Wit', store: 'Centauro', oldPriceCents: 9490, priceCents: 6490, coupon: '', url: 'https://www.promobit.com.br/oferta/camiseta-do-flamengo-masculina-braziline-wit-3331546/', imageUrl: 'https://i.promobit.com.br/168/625778859217974251125775841483.png', active: true, featured: false },
  { title: 'Perfume Tommy Girl New York Tommy Hilfiger Feminino Eau de Toilette 30ml', store: 'Amazon', oldPriceCents: 15394, priceCents: 13892, coupon: '', url: 'https://www.promobit.com.br/oferta/perfume-tommy-girl-new-york-tommy-hilfiger-feminino-eau-de-toilette-30ml-3331545/', imageUrl: 'https://i.promobit.com.br/168/253400837917974250649121315867.jpg', active: true, featured: false },
  { title: 'Tenis New Balance Fuelcell Rebel V5', store: 'Mercado Livre', oldPriceCents: 109990, priceCents: 64200, coupon: 'M26ELI', url: 'https://www.promobit.com.br/oferta/tenis-new-balance-fuelcell-rebel-v5-3331538/', imageUrl: 'https://i.promobit.com.br/168/679343288117974249389000781076.png', active: true, featured: true },
  { title: 'Monitor Gamer Samsung Com Tela De 27 165hz E Resolução Qhd+', store: 'Mercado Livre', oldPriceCents: 199900, priceCents: 89700, coupon: 'M26ELI', url: 'https://www.promobit.com.br/oferta/monitor-gamer-samsung-com-tela-de-27-165hz-e-resolucao-qhd-3331523/', imageUrl: 'https://i.promobit.com.br/168/666025403417974247099077175725.png', active: true, featured: true },
  { title: 'Boneco Potato Head Mr Clássico Playskool', store: 'Amazon', oldPriceCents: 6999, priceCents: 4049, coupon: '', url: 'https://www.promobit.com.br/oferta/boneco-potato-head-mr-classico-playskool-3331478/', imageUrl: 'https://i.promobit.com.br/168/482012997417974249515897329874.png', active: true, featured: false },
  { title: 'Jogo Metroid Prime 4 Beyond Switch Fisico', store: 'Mercado Livre', oldPriceCents: 37971, priceCents: 17744, coupon: 'JMELIL18', url: 'https://www.promobit.com.br/oferta/jogo-metroid-prime-4-beyond-switch-fisico-3331482/', imageUrl: 'https://i.promobit.com.br/168/715707566717974242869147470938.png', active: true, featured: false },
  { title: 'Tira Manchas Em Pó Vanish Oxi Action Pink Refil 1kg Para Roupas Coloridas', store: 'Amazon', oldPriceCents: 7945, priceCents: 3490, coupon: '', url: 'https://www.promobit.com.br/oferta/tira-manchas-em-po-vanish-oxi-action-pink-refil-1kg-para-roupas-coloridas-sem-cloro-com-percarbonato-remove-manchas-dificeis-preserva-as-cores-e-3331451/', imageUrl: 'https://i.promobit.com.br/168/785309267317974240416389657043.jpg', active: true, featured: false },
];

// Ofertas diárias 17/12/2026 — 8 novas de tudo, COM foto, verificadas nas
// páginas de oferta do Promobit indicadas em cada url na manhã de
// 17/12/2026 (postadas minutos/horas antes). Total esperado: 116 + 8 = 124.
const NEW_DAILY_DEC17 = [
  { title: 'Kit Presente Malbec O Boticario 3 Itens', store: 'Mercado Livre', oldPriceCents: 29670, priceCents: 20400, coupon: 'KITSDEPRESENTE', url: 'https://www.promobit.com.br/oferta/kit-o-boticario-malbec-desodorante-colonia-100ml-body-spray-100ml-3335006/', imageUrl: 'https://i.promobit.com.br/168/450109869117975110181760100.jpg', active: true, featured: false },
  { title: 'Jogo Dragon Ball Fighter Z Ps4 Midia Fisica', store: 'Mercado Livre', oldPriceCents: 15186, priceCents: 8999, coupon: 'MELI12', url: 'https://www.promobit.com.br/oferta/jogo-dragon-ball-fighter-z-ps4-midia-fisica-3334973/', imageUrl: 'https://i.promobit.com.br/168/450109865417975109815395599198.png', active: true, featured: false },
  { title: 'Fralda Huggies Proteção Máxima Tamanho G 160un', store: 'Amazon', oldPriceCents: 22990, priceCents: 10500, coupon: '', url: 'https://www.promobit.com.br/oferta/fralda-huggies-protecao-maxima-tamanho-g-160un-3334977/', imageUrl: 'https://i.promobit.com.br/168/789845070417975109823914374478.jpg', active: true, featured: false },
  { title: 'Smart TV LG 65" PRO UHD 4K AI', store: 'Mercado Livre', oldPriceCents: 629900, priceCents: 359900, coupon: 'TECHMELIMAIS', url: 'https://www.promobit.com.br/oferta/smart-tv-lg-65-pro-uhd-4k-65ut8050-processador-8-ai-3334941/', imageUrl: 'https://i.promobit.com.br/168/795842780117975106268986972216.png', active: true, featured: true },
  { title: 'Tenis Tide Osklen Masculino', store: 'Amazon', oldPriceCents: 39700, priceCents: 14114, coupon: 'MODAPRIME20', url: 'https://www.promobit.com.br/oferta/tenis-tide-osklen-3334595/', imageUrl: 'https://i.promobit.com.br/168/667845190517975054126616521863.png', active: true, featured: false },
  { title: 'Geladeira Consul Frost Free 333 Litros Duplex Inox CRM40MK', store: 'Mercado Livre', oldPriceCents: 316113, priceCents: 212900, coupon: 'TECHMELIMAIS', url: 'https://www.promobit.com.br/oferta/geladeira-consul-frost-free-duplex-333l-branca-crm39ab-3334953/', imageUrl: 'https://i.promobit.com.br/168/955900559717975108051671120795.png', active: true, featured: false },
  { title: 'Moto Elétrica Infantil 6V Dobrável Som Luz - Brinquedo Branco', store: 'Mercado Livre', oldPriceCents: 129000, priceCents: 47591, coupon: 'MELI12', url: 'https://www.promobit.com.br/oferta/moto-eletrica-infantil-6v-dobravel-som-luz-3334983/', imageUrl: 'https://i.promobit.com.br/168/281749010717975111045223606572.png', active: true, featured: false },
  { title: 'Cápsulas Compatíveis Nespresso Nescafé Brazil', store: 'Amazon', oldPriceCents: 2339, priceCents: 1199, coupon: '', url: 'https://www.promobit.com.br/oferta/capsulas-nescafe-dolce-gusto-chococino-3334992/', imageUrl: 'https://i.promobit.com.br/168/152132487517975112256843881197.jpg', active: true, featured: false },
];

// Ofertas diárias 18/12/2026 — 8 novas de tudo, COM foto, verificadas nas
// páginas de oferta do Promobit indicadas em cada url na manhã de
// 18/12/2026 (postadas minutos/horas antes). Total esperado: 124 + 8 = 132.
const NEW_DAILY_DEC18 = [
  { title: 'Samsung Galaxy S24 256GB - Preto, 8GB RAM', store: 'Mercado Livre', oldPriceCents: 499900, priceCents: 383900, coupon: '', url: 'https://www.promobit.com.br/oferta/samsung-galaxy-s24-256gb-preto-8gb-ram-3338306/', imageUrl: 'https://i.promobit.com.br/168/597665514217975978079545149502.png', active: true, featured: true },
  { title: 'Kit Giorgio Armani Limited Edition Perfume EDT 100ml + Shower Gel 75ml', store: 'Mercado Livre', oldPriceCents: 101900, priceCents: 46300, coupon: '', url: 'https://www.promobit.com.br/oferta/kit-giorgio-armani-limited-edition-perfume-edt-100ml-shower-gel-75ml-3338304/', imageUrl: 'https://i.promobit.com.br/168/441460444117975977375582973276.png', active: true, featured: false },
  { title: 'Panela de Arroz Elétrica 5 Xícaras Função Manter Aquecido 400W PA-100 - Kian', store: 'Shopee', oldPriceCents: 17896, priceCents: 9112, coupon: '', url: 'https://www.promobit.com.br/oferta/panela-de-arroz-eletrica-5-xicaras-funcao-manter-aquecido-400w-pa-100-kian-3338281/', imageUrl: 'https://i.promobit.com.br/168/131123634317975974417621142765.jpg', active: true, featured: false },
  { title: 'Tênis Casual Feminino Karmen Bdp Puma', store: 'Mercado Livre', oldPriceCents: 49999, priceCents: 16800, coupon: 'DESCONTAÇO', url: 'https://www.promobit.com.br/oferta/tenis-casual-feminino-karmen-bdp-puma-3338286/', imageUrl: 'https://i.promobit.com.br/168/784564204717975977506809458164.png', active: true, featured: false },
  { title: 'Shampoo Sono Tranquilo Baruel Baby 400ml', store: 'Amazon', oldPriceCents: 1839, priceCents: 1124, coupon: '', url: 'https://www.promobit.com.br/oferta/shampoo-sono-tranquilo-baruel-baby-400ml-3338308/', imageUrl: 'https://i.promobit.com.br/168/667416112117975978037768356270.jpg', active: true, featured: false },
  { title: 'Amaciante de Roupa Concentrado Downy Frescor da Primavera, 3l', store: 'Amazon', oldPriceCents: 7182, priceCents: 3400, coupon: 'TAVALENDO20', url: 'https://www.promobit.com.br/oferta/amaciante-de-roupa-concentrado-downy-frescor-da-primavera-3l-3338324/', imageUrl: 'https://i.promobit.com.br/168/230811261517975980389870441386.jpg', active: true, featured: false },
  { title: 'Kit 4 Beyblade Metal Led + Lançador + Arena Promoção Tornado Brinquedo Lança Blay Blade Luz', store: 'Shopee', oldPriceCents: 4519, priceCents: 3299, coupon: '', url: 'https://www.promobit.com.br/oferta/kit-4-beyblade-metal-led-lancador-arena-promocao-tornado-brinquedo-lanca-blay-blade-luz-3338087/', imageUrl: 'https://i.promobit.com.br/168/804453691217975953981466826995.jpg', active: true, featured: false },
  { title: 'Chocolate M&M\'S Amendoim 132g', store: 'Amazon', oldPriceCents: 1599, priceCents: 1099, coupon: '', url: 'https://www.promobit.com.br/oferta/chocolate-mms-amendoim-132g-3338105/', imageUrl: 'https://i.promobit.com.br/168/641191533117975955802586174422.jpg', active: true, featured: false },
];

// Ofertas diárias 19/12/2026 — 8 novas de tudo, COM foto, verificadas nas
// páginas de oferta do Promobit indicadas em cada url na manhã de
// 19/12/2026 (postadas minutos/horas antes). Total esperado: 132 + 8 = 140.
const NEW_DAILY_DEC19 = [
  { title: 'Controlador com fio Advantage - Interruptor de controle com fio 2 cores preto', store: 'Mercado Livre', oldPriceCents: 24900, priceCents: 11900, coupon: 'DHIEBAK', url: 'https://www.promobit.com.br/oferta/controlador-com-fio-advantage-interruptor-de-controle-com-fio-2-cores-preto-3341229/', imageUrl: 'https://i.promobit.com.br/168/667334449317976843717584727448.png', active: true, featured: true },
  { title: 'O Boticario Nativa Spa Jasmim Sambac Kit 2 Itens', store: 'Mercado Livre', oldPriceCents: 19980, priceCents: 13900, coupon: 'DHIEBAK', url: 'https://www.promobit.com.br/oferta/kit-o-boticario-nativa-spa-quinoa-creme-hidratante-corporal-3341223/', imageUrl: 'https://i.promobit.com.br/168/225639264517976843235831937251.png', active: true, featured: false },
  { title: 'Kit Chimarrão Cuia Mate Porongo Gaúcha + Bomba Tradicional Ouro Velho', store: 'Mercado Livre', oldPriceCents: 10900, priceCents: 6839, coupon: '', url: 'https://www.promobit.com.br/oferta/kit-chimarrao-cuia-inox-termica-parede-dupla-bomba-inox-3341206/', imageUrl: 'https://i.promobit.com.br/168/279155194517976838549257526938.png', active: true, featured: false },
  { title: 'Tênis de Treino Masculino Under Armour Commit TR 5', store: 'Centauro', oldPriceCents: 59999, priceCents: 34199, coupon: '', url: 'https://www.promobit.com.br/oferta/tenis-under-armour-commit-tr5-3341228/', imageUrl: 'https://i.promobit.com.br/168/198081699517976843717890816978.png', active: true, featured: false },
  { title: 'Thunderease Recarga De Difusor De Feromônio Calmante Para Cães', store: 'Amazon', oldPriceCents: 55857, priceCents: 17993, coupon: '', url: 'https://www.promobit.com.br/oferta/thunderease-difusor-de-feromonio-calmante-para-caes-kit-3341073/', imageUrl: 'https://i.promobit.com.br/168/912971913917976811375436688246.jpg', active: true, featured: false },
  { title: 'Sunny, Squishmallows, Pelúcia Tito Tucano - 30cm', store: 'Amazon', oldPriceCents: 16999, priceCents: 6404, coupon: '', url: 'https://www.promobit.com.br/oferta/pelucia-squishmallows-sunny-a-abelha-original-tamanho-3341044/', imageUrl: 'https://i.promobit.com.br/168/611453920117976804972573241902.jpg', active: true, featured: false },
  { title: 'Coffee Mais Café Super Especial ARARA em Grãos 100% Arábica Torra Média 250g', store: 'Amazon', oldPriceCents: 2890, priceCents: 2241, coupon: '', url: 'https://www.promobit.com.br/oferta/coffee-mais-cafe-especial-super-blend-250g-grao-3341231/', imageUrl: 'https://i.promobit.com.br/168/396538391217976844352821366753.jpg', active: true, featured: false },
  { title: 'Bicicleta Aro 29 KGT Shift Aço Carbono Freios a Disco Suspensão 21 Marchas', store: 'Netshoes', oldPriceCents: 99800, priceCents: 63640, coupon: 'GANHE30', url: 'https://www.promobit.com.br/oferta/bicicleta-urbana-cross-foxbike-1-velocidade-feminina-3341217/', imageUrl: 'https://i.promobit.com.br/168/933625644717976841999996463597.jpg', active: true, featured: true },
];
const NEW_DAILY_DEC20 = [
  { title: 'Resident Evil 2 Remake PS5', store: 'Amazon', oldPriceCents: 14990, priceCents: 11990, coupon: '', url: 'https://www.promobit.com.br/oferta/resident-evil-2-remake-ps5-3343112/', imageUrl: 'https://i.promobit.com.br/168/370579033117977699563351507346.jpg', active: true, featured: true },
  { title: 'Lata Mini Personalizada Bee Deo Cologne, Ciclo, 100 Ml | Praticidade No Dia A Dia – 100ml', store: 'Amazon', oldPriceCents: 6990, priceCents: 5382, coupon: '', url: 'https://www.promobit.com.br/oferta/lata-mini-personalizada-bee-deo-cologne-ciclo-100-ml-praticidade-no-dia-a-dia-100ml-3342992/', imageUrl: 'https://i.promobit.com.br/168/627750044417977666331840661527.jpg', active: true, featured: false },
  { title: 'Forno e Fryer Oster Oven Fryer 13l, Tela Touch, 9 Funções', store: 'Mercado Livre', oldPriceCents: 49900, priceCents: 42210, coupon: '', url: 'https://www.promobit.com.br/oferta/forno-e-fryer-oster-oven-fryer-42l-3343131/', imageUrl: 'https://i.promobit.com.br/168/467709996917977704328667078501.png', active: true, featured: false },
  { title: 'Aspirador Vertical 2 em 1 220v Gaabor', store: 'Amazon', oldPriceCents: 31900, priceCents: 9900, coupon: '', url: 'https://www.promobit.com.br/oferta/aspirador-de-po-ultra-rapido-2000w-110v-3343096/', imageUrl: 'https://i.promobit.com.br/168/941013407417977691542302175058.jpg', active: true, featured: true },
  { title: 'Tênis Everlast Trace Masculino Diversas Cores', store: 'Mercado Livre', oldPriceCents: 15999, priceCents: 12949, coupon: '', url: 'https://www.promobit.com.br/oferta/tenis-everlast-evolution-masculino-3343099/', imageUrl: 'https://i.promobit.com.br/168/809482190517977693942068619621.png', active: true, featured: false },
  { title: 'Cadeira Dobrável Camping Pesca Praia Preta 120kg com Porta Copos e Bolsa Ômega', store: 'Magazine Luiza', oldPriceCents: 13721, priceCents: 6068, coupon: 'IGLU20FF', url: 'https://www.promobit.com.br/oferta/cadeira-dobravel-camping-pesca-praia-preta-120kg-com-porta-copos-e-bolsa-omega-3343134/', imageUrl: 'https://i.promobit.com.br/168/491825532317977706523918511827.png', active: true, featured: false },
  { title: 'Focinheira Para Cães Pitbull Preto', store: 'Mercado Livre', oldPriceCents: 9900, priceCents: 3839, coupon: '', url: 'https://www.promobit.com.br/oferta/focinheira-para-cachorro-pequeno-porte-pug-bulldog-frances-3343116/', imageUrl: 'https://i.promobit.com.br/168/192705197117977701436307095962.png', active: true, featured: false },
  { title: 'Blocos Magnéticos de Construção Brinquedo Educativo', store: 'Mercado Livre', oldPriceCents: 17800, priceCents: 8399, coupon: '', url: 'https://www.promobit.com.br/oferta/blocos-magneticos-criativos-para-criancas-3343115/', imageUrl: 'https://i.promobit.com.br/168/606200727617977701339108963632.png', active: true, featured: false },
];

const NEW_DAILY_DEC21 = [
  { title: 'JBL Bar 500 MK2 Barra de Som Soundbar 5.1 Canais Dolby Atmos 375W RMS Preta | Subwoofer Sem Fio de 10" MultiBeam 3.0', store: 'Amazon', oldPriceCents: 399900, priceCents: 279900, coupon: '', url: 'https://www.promobit.com.br/oferta/jbl-bar-500-mk2-barra-de-som-soundbar-51-canais-dolby-atmos-375w-rms-preta-subwoofer-sem-fio-de-10-multibeam-30-p-3344812/', imageUrl: 'https://i.promobit.com.br/168/917060993917978535829504327651.jpg', active: true, featured: true },
  { title: 'Jogo de 6 Xícaras Dumiat de Vidro Bohemia 200ml', store: 'Mercado Livre', oldPriceCents: 3492, priceCents: 2400, coupon: '', url: 'https://www.promobit.com.br/oferta/jogo-de-6-xicaras-dumiat-de-vidro-bohemia-200ml-3344979/', imageUrl: 'https://i.promobit.com.br/168/119979688817978564672988668903.png', active: true, featured: false },
  { title: 'Moletom Masculino Essentials Big Logo Adidas', store: 'Mercado Livre', oldPriceCents: 29999, priceCents: 15100, coupon: '', url: 'https://www.promobit.com.br/oferta/moletom-masculino-essentials-big-logo-adidas-3345045/', imageUrl: 'https://i.promobit.com.br/168/596468362317978574803157321220.png', active: true, featured: false },
  { title: 'Protetor Solar em Bastão L\'Oréal Paris Solar Expertise Cloud Skin FPS 50 Invisível', store: 'Mercado Livre', oldPriceCents: 11215, priceCents: 6300, coupon: 'MELILOREAL', url: 'https://www.promobit.com.br/oferta/protetor-solar-em-bastao-loreal-paris-solar-expertise-cloud-skin-fps-50-invisivel-3345050/', imageUrl: 'https://i.promobit.com.br/168/990656993917978575387394465045.png', active: true, featured: false },
  { title: 'Perfume Carolina Herrera 212 VIP Black Elixir Eau de Parfum Masculino 100 mL', store: 'Mercado Livre', oldPriceCents: 84900, priceCents: 59314, coupon: 'KITSDEPRESENTE', url: 'https://www.promobit.com.br/oferta/perfume-carolina-herrera-212-vip-black-elixir-eau-de-parfum-masculino-100-ml-3345055/', imageUrl: 'https://i.promobit.com.br/168/882535680017978575933189910249.png', active: true, featured: false },
  { title: 'Tênis Nike Air Zoom Pegasus 42 Masculino', store: 'Nike', oldPriceCents: 99999, priceCents: 69900, coupon: '', url: 'https://www.promobit.com.br/oferta/tenis-nike-air-zoom-pegasus-42-masculino-3345056/', imageUrl: 'https://i.promobit.com.br/168/776420436117978575925557602573.png', active: true, featured: false },
  { title: 'Little People Estábulo de Animais Fisher-Price Mattel', store: 'Mercado Livre', oldPriceCents: 38999, priceCents: 24500, coupon: '', url: 'https://www.promobit.com.br/oferta/little-people-estabulo-de-animais-fisher-price-mattel-3345011/', imageUrl: 'https://i.promobit.com.br/168/804720886117978570038695499165.png', active: true, featured: false },
  { title: 'Nexgard Spectra Antipulgas e Vermífugo para Cães de 30,1 a 60kg 1 Tablete', store: 'Amazon', oldPriceCents: 19000, priceCents: 9200, coupon: '', url: 'https://www.promobit.com.br/oferta/nexgard-spectra-antipulgas-e-vermifugo-para-caes-de-301-a-60kg-1-tablete-3344938/', imageUrl: 'https://i.promobit.com.br/168/354973992717978569526674162749.png', active: true, featured: true },
];


const NEW_DAILY_DEC22 = [
  { title: 'GameSir Nova Lite com Hall Effect', store: 'Amazon', oldPriceCents: 26900, priceCents: 14769, coupon: '', url: 'https://www.promobit.com.br/oferta/gamesir-nova-lite-com-hall-effect-3348326/', imageUrl: 'https://i.promobit.com.br/168/509404619417979440196193846801.jpg', active: true, featured: true },
  { title: 'Perfume Lancôme La Vie Est Belle EDP 30ml Feminino', store: 'Mercado Livre', oldPriceCents: 59900, priceCents: 28600, coupon: '', url: 'https://www.promobit.com.br/oferta/perfume-lancome-la-vie-est-belle-edp-30ml-feminino-3348303/', imageUrl: 'https://i.promobit.com.br/168/514706452617979436315451638999.png', active: true, featured: false },
  { title: "Tênis Nike Air Force 1 '07 SE Feminino", store: 'Nike', oldPriceCents: 89999, priceCents: 59999, coupon: '', url: 'https://www.promobit.com.br/oferta/tenis-nike-air-force-1-07-feminino-3348292/', imageUrl: 'https://i.promobit.com.br/168/193252113317979434494602735537.png', active: true, featured: false },
  { title: 'Mondial Cafeteira Elétrica Pretoinox C-43-20x-si', store: 'Amazon', oldPriceCents: 22990, priceCents: 11814, coupon: '', url: 'https://www.promobit.com.br/oferta/cafeteira-eletrica-mondial-c-32-15x-preta-26-xicaras-3348274/', imageUrl: 'https://i.promobit.com.br/168/800412697317979430981577753875.jpg', active: true, featured: false },
  { title: 'Pack Bonecos Marvel Articulados: Homem Aranha, Homem De Ferro E Capitão América Da Hasbro', store: 'Mercado Livre', oldPriceCents: 11999, priceCents: 4600, coupon: '', url: 'https://www.promobit.com.br/oferta/pack-com-5-bonecos-marvel-3348267/', imageUrl: 'https://i.promobit.com.br/168/572747007817979430422960644158.png', active: true, featured: false },
  { title: 'Feandrea Cama Ortopédica Para Cães De Médio Porte, Sofá Impermeável | Com Capa De Pelúcia Removível, 106 x 76 x 16 cm', store: 'Amazon', oldPriceCents: 35347, priceCents: 20819, coupon: '', url: 'https://www.promobit.com.br/oferta/feandrea-cama-ortopedica-para-caes-de-medio-porte-sofa-impermeavel-com-capa-de-pelucia-removivel-106-x-76-x-16-cm-c-3344737/', imageUrl: 'https://i.promobit.com.br/168/762471807117978511162990312508.jpg', active: true, featured: true },
  { title: 'Conjunto Infantil Brandili Estampa Floral Off White', store: 'Dafiti', oldPriceCents: 17990, priceCents: 7999, coupon: '', url: 'https://www.promobit.com.br/oferta/conjunto-infantil-brandili-estampa-floral-off-white-3348328/', imageUrl: 'https://i.promobit.com.br/168/457435806417979440736841009966.png', active: true, featured: false },
  { title: 'Cadeira Gamer Heron Vermelho TGT-HRTC3-BLRD', store: 'Shopee', oldPriceCents: 59209, priceCents: 39900, coupon: '', url: 'https://www.promobit.com.br/oferta/cadeira-gamer-tgt-heron-tc3-preto-e-vermelho-tgt-hrtc3-blrd-3347898/', imageUrl: 'https://i.promobit.com.br/168/883167343817979361989226500255.jpg', active: true, featured: false },
];

const NEW_DAILY_DEC23 = [
  { title: 'Shorts Feminino Poliéster Com Elastano Academia Praia Laser Preto Liso GG', store: 'Mercado Livre', oldPriceCents: 6554, priceCents: 3199, coupon: '', url: 'https://www.promobit.com.br/oferta/shorts-feminino-poliester-com-elastano-academia-praia-laser-preto-liso-gg-3351562/', imageUrl: 'https://i.promobit.com.br/168/395540239717980299795233767832.png', active: true, featured: false },
  { title: 'Smart TV Samsung 43 Pol Full HD F6000F', store: 'Mercado Livre', oldPriceCents: 245900, priceCents: 179900, coupon: '', url: 'https://www.promobit.com.br/oferta/smart-tv-samsung-43-pol-full-hd-f6000f-3351563/', imageUrl: 'https://i.promobit.com.br/168/267212994717980299784838647563.png', active: true, featured: true },
  { title: 'Sanduicheira Elétrica Cadence Achegue Verde', store: 'Shopee', oldPriceCents: 14047, priceCents: 8541, coupon: '', url: 'https://www.promobit.com.br/oferta/sanduicheira-eletrica-cadence-achegue-verde-3351556/', imageUrl: 'https://i.promobit.com.br/168/356425490517980298542644201605.jpg', active: true, featured: false },
  { title: 'Tenis Masculino Spry Fila Castanho Claro/Preto/Laranja Liso 43 BR', store: 'Mercado Livre', oldPriceCents: 32999, priceCents: 17700, coupon: 'MELILI', url: 'https://www.promobit.com.br/oferta/tenis-masculino-spry-fila-castanho-claropretolaranja-liso-43-br-3351553/', imageUrl: 'https://i.promobit.com.br/168/792915799217980298011595322425.png', active: true, featured: false },
  { title: 'Kit 2 Body Splash Goat By Matheus Ueta 200ml Barbours', store: 'Mercado Livre', oldPriceCents: 13790, priceCents: 9900, coupon: 'MELILI', url: 'https://www.promobit.com.br/oferta/kit-2-body-splash-goat-by-matheus-ueta-200ml-barbours-3351554/', imageUrl: 'https://i.promobit.com.br/168/285761719817980298003237695217.png', active: true, featured: false },
  { title: 'Hada Labo Gokujyun Oil Cleansing Óleo De Limpeza Facial Demaquilante Com Ácido Hialurônico 200ml', store: 'Amazon', oldPriceCents: 9400, priceCents: 6101, coupon: '', url: 'https://www.promobit.com.br/oferta/hada-labo-gokujyun-oil-cleansing-oleo-de-limpeza-facial-demaquilante-com-acido-hialuronico-200ml-3351538/', imageUrl: 'https://i.promobit.com.br/168/393390359117980297045234100220.jpg', active: true, featured: false },
  { title: 'Bicicleta Infantil Aro 12 Rodinhas', store: 'Shopee', oldPriceCents: 32623, priceCents: 17000, coupon: '', url: 'https://www.promobit.com.br/oferta/bicicleta-infantil-aro-12-rodinhas-3351483/', imageUrl: 'https://i.promobit.com.br/168/287662789417980294723209606806.png', active: true, featured: true },
  { title: 'Patinete Infantil 3 Rodas com Led Luzes Dobrável Ajustável', store: 'Shopee', oldPriceCents: 13921, priceCents: 3900, coupon: '', url: 'https://www.promobit.com.br/oferta/patinete-infantil-3-rodas-com-led-luzes-dobravel-ajustavel-3351436/', imageUrl: 'https://i.promobit.com.br/168/711571786017980281978293907416.jpg', active: true, featured: false },
];


const NEW_DAILY_DEC24 = [
  { title: 'Notebook Lenovo IdeaPad Slim 3 AMD Ryzen 7 8840HS 8GB RAM SSD 512GB 15,3 FHD Windows 11 Cinza', store: 'KaBuM!', oldPriceCents: 823412, priceCents: 395910, coupon: 'NATALNOTE10', url: 'https://www.promobit.com.br/oferta/notebook-lenovo-ideapad-slim-3-amd-ryzen-7-8840hs-8gb-ram-amd-radeon-780m-ssd-512gb-15-3-fhd-windows-11-82x2000jbr-cinza-3354392/', imageUrl: 'https://i.promobit.com.br/168/320995567717981157146520174845.png', active: true, featured: true },
  { title: 'Perfume Masculino Emporio Armani Stronger With You Edt 100ml', store: 'Mercado Livre', oldPriceCents: 78900, priceCents: 39400, coupon: 'BOASFESTAS', url: 'https://www.promobit.com.br/oferta/perfume-emporio-armani-stronger-with-you-eau-de-toilette-100ml-3354400/', imageUrl: 'https://i.promobit.com.br/168/737812957317981158626549309814.png', active: true, featured: true },
  { title: 'Hidratante Corporal Acerola Tododía 400ml Natura', store: 'Mercado Livre', oldPriceCents: 7890, priceCents: 4690, coupon: '', url: 'https://www.promobit.com.br/oferta/creme-desodorante-nutritivo-para-o-corpo-tododia-natura-macadamia-400ml-3354428/', imageUrl: 'https://i.promobit.com.br/168/873137401717981164362561905190.png', active: true, featured: false },
  { title: 'Fritadeira Sem Óleo 4,2l Cadence Delicook Fryer Cor Preto', store: 'Mercado Livre', oldPriceCents: 39900, priceCents: 18599, coupon: '', url: 'https://www.promobit.com.br/oferta/fritadeira-eletrica-sem-oleo-air-fryer-cadence-3l-frt515-3354364/', imageUrl: 'https://i.promobit.com.br/168/285111069117981151769013853513.png', active: true, featured: false },
  { title: 'Tênis Casual Kappa Zenit Conforto', store: 'Mercado Livre', oldPriceCents: 22999, priceCents: 9400, coupon: '', url: 'https://www.promobit.com.br/oferta/tenis-kappa-run-200-masculino-3354380/', imageUrl: 'https://i.promobit.com.br/168/674394904017981154237975194666.png', active: true, featured: false },
  { title: 'Camiseta Dri-FIT Nike Flex Masculina', store: 'Nike', oldPriceCents: 12999, priceCents: 5999, coupon: '', url: 'https://www.promobit.com.br/oferta/camiseta-nike-dri-fit-park-vii-masculina-3354346/', imageUrl: 'https://i.promobit.com.br/168/240250632017981150099194885192.png', active: true, featured: false },
  { title: 'Miniatura McLaren F1 MCL38 2024 escala 1:43 Bburago', store: 'Amazon', oldPriceCents: 7300, priceCents: 5090, coupon: '', url: 'https://www.promobit.com.br/oferta/miniatura-mclaren-f1-mcl38-2024-escala-143-bburago-3354389/', imageUrl: 'https://i.promobit.com.br/168/355379957717981155939164972400.jpg', active: true, featured: false },
  { title: 'Magnus Ração Todo Dia Para Cães Adultos Médios E Grandes 10,1 Kg', store: 'Amazon', oldPriceCents: 8090, priceCents: 5902, coupon: '', url: 'https://www.promobit.com.br/oferta/magnus-racao-todo-dia-para-caes-adultos-medios-e-grandes-10-1-kg-3354278/', imageUrl: 'https://i.promobit.com.br/168/742715264317981139836354121223.jpg', active: true, featured: false },
];


// Títulos removidos nesta rodada (promoção encerrada/link quebrado com
// evidência clara). Vazio em 11/12/2026: nenhuma das 36 anteriores tinha
// evidência clara de encerramento, então nada é desativado. Se um dia
// houver títulos aqui, o seed desativa só esses títulos exatos, sem
// apagar assinantes, planos ou outras ofertas.
const REMOVED_TITLES: string[] = [];

// Foto por título exato — usada no backfill abaixo e na inserção inicial.
const PHOTO_BY_TITLE: Record<string, string> = Object.fromEntries(
  [...FIRST_TEN, ...WITH_PHOTO, ...NEW_VARIETY, ...NEW_40, ...NEW_DAILY_DEC12, ...NEW_DAILY_DEC13, ...NEW_DAILY_DEC14, ...NEW_DAILY_DEC15, ...NEW_DAILY_DEC16, ...NEW_DAILY_DEC17, ...NEW_DAILY_DEC18, ...NEW_DAILY_DEC19, ...NEW_DAILY_DEC20, ...NEW_DAILY_DEC21, ...NEW_DAILY_DEC22, ...NEW_DAILY_DEC23, ...NEW_DAILY_DEC24].map((d) => [d.title, d.imageUrl]),
);

const existingDeals = await db.select().from(deals).limit(1);
if (existingDeals.length === 0) {
  await db.insert(deals).values([...FIRST_TEN, ...WITH_PHOTO, ...NEW_VARIETY, ...NEW_40, ...NEW_DAILY_DEC12, ...NEW_DAILY_DEC13, ...NEW_DAILY_DEC14, ...NEW_DAILY_DEC15, ...NEW_DAILY_DEC16, ...NEW_DAILY_DEC17, ...NEW_DAILY_DEC18, ...NEW_DAILY_DEC19, ...NEW_DAILY_DEC20, ...NEW_DAILY_DEC21, ...NEW_DAILY_DEC22, ...NEW_DAILY_DEC23, ...NEW_DAILY_DEC24]);
  console.log('Seed aplicado: 3 planos + links de produção + 180 ofertas (todas com foto).');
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
  for (const d of [...NEW_VARIETY, ...NEW_40, ...NEW_DAILY_DEC12, ...NEW_DAILY_DEC13, ...NEW_DAILY_DEC14, ...NEW_DAILY_DEC15, ...NEW_DAILY_DEC16, ...NEW_DAILY_DEC17, ...NEW_DAILY_DEC18, ...NEW_DAILY_DEC19, ...NEW_DAILY_DEC20, ...NEW_DAILY_DEC21, ...NEW_DAILY_DEC22, ...NEW_DAILY_DEC23, ...NEW_DAILY_DEC24]) {
    if (existingTitles.has(d.title)) continue;
    await db.insert(deals).values([d]);
    existingTitles.add(d.title);
    inserted += 1;
  }
  // Desativa só os títulos exatos removidos (idempotente, sem apagar nada).
  let deactivated = 0;
  for (const title of REMOVED_TITLES) {
    const rows = await db
      .update(deals)
      .set({ active: false })
      .where(and(eq(deals.title, title), eq(deals.active, true)))
      .returning({ id: deals.id });
    deactivated += rows.length;
  }
  console.log(`Seed aplicado: 3 planos + links de produção. Ofertas já existiam — nada duplicado; fotos preenchidas em ${updated} oferta(s); ofertas novas inseridas: ${inserted}; ofertas removidas desativadas: ${deactivated}.`);
}
process.exit(0);
