# Promoção Relâmpago — Pacote de publicação do site original

> **Em português simples:** este pacote prepara o site original para funcionar na internet, fora do Muse, para que o Chirita e outras pessoas consigam se cadastrar de fora. **Nada aqui foi publicado sozinho, nenhuma conta foi criada e nenhum dinheiro foi gasto.** O que falta (conta na hospedagem, banco, domínio e segredos) está listado no final — só o Lucas pode criar isso no nome dele.

## O que é cada coisa aqui

| Pasta / arquivo | Para que serve |
|---|---|
| `backend/` | O servidor novo, que faz o que o site original fazia dentro do Muse: cadastro, login, promoções, planos, painel do admin. São as **17 ações** replicadas. |
| `backend/src/actions.ts` | As 17 ações: `getState`, `setupAdmin`, `changeAdminCode`, `listAdmin`, `applyProductionPayments`, `updatePaymentConfig`, `createDeal`, `updateDeal`, `setDealActive`, `deleteDeal`, `updatePlan`, `createSubscriber`, `updateSubscriber`, `registerSubscriber`, `loginSubscriber`, `setSubscriberStatus`, `deleteSubscriber`. |
| `backend/src/schema.ts` + `backend/drizzle/0001-0004.sql` | As tabelas no banco novo: `plans`, `subscribers`, `deals`, `settings`, `sessions`. O e-mail do assinante é **único no banco**. A migração `0004` adiciona `image_url` em `deals` — o campo de foto da oferta. |
| `backend/src/auth.ts` | Segurança nova: senha com **bcrypt com sal** (nunca SHA-256 sem sal como era antes), código de admin só como **hash**, sessão com **JWT** em cookie httpOnly, 7 dias. |
| `backend/src/server.ts` | O servidor: `POST /actions` (igual ao original) + `GET /health`, `/api/register`, `/api/login`, `/api/me`, `/api/state`. |
| `backend/Dockerfile` | Para subir o back-end em qualquer lugar que rode Docker. |
| `frontend/` | O site que a pessoa vê: nome no topo, **Área do Assinante em cima** (Entrar / Criar conta), planos embaixo. **A página pública mostra só a contagem de ofertas ativas — nunca título, preço, link ou foto.** As ofertas com foto só aparecem para o assinante ativo logado. Chama o back-end por `VITE_API_URL`. |
| `render.yaml` | Configuração pronta para o Render (back-end + Postgres + site estático). |
| `vercel.json` | Configuração para a Vercel (veja a observação no final). |
| `.env.example` | Modelo das senhas e endereços — **sem nenhum valor real**. Copie para `.env` e preencha. |
| `scripts/import-original.ts` | Traz os dados do original: 3 planos, 1 assinante inativo, configurações de pagamento, **18 ofertas** (não duplica as que o seed já inseriu). Não apaga o original. |
| `scripts/gerar-hash-admin.ts` | Gera o hash do código de admin, sem guardar o código em texto. |
| `docs/alternativa-sqlite.md` | Se preferir Turso (SQLite na nuvem) em vez de Postgres. |

## O que o site já tem — e o que muda

- **Planos (já certos):** Mensal R$ 13,90, Trimestral R$ 27,90, Vitalício R$ 127,85.
- **Ofertas (atualizado em 11/12/2026):** **18 ofertas ativas**, todas da Amazon, com preços conferidos em 11/12/2026 (preços mudam na loja). **Só 8 têm foto** — as mais recentes: JBL Wave Buds 2, Galaxy Buds3 FE, monitor LG UltraGear 24", notebook Galaxy Book Go, JBL Flip 7, mouse Logitech G403 HERO, headset JBL Quantum 650 e tablet Galaxy Tab A11. As 10 primeiras (soundcore P30i, Logitech G432, Redragon Valheim, Logitech G203, Galaxy Fit3, JBL Go Essential 2, i2GO power bank, DualSense PS5, Kingston NV3 1TB, eMeet 4K) **ainda não têm foto** no original — entram no publicado sem foto e a foto pode ser cadastrada depois via `updateDeal`/`createDeal` com `imageUrl`.
- **Regra de visibilidade (corrigida em 11/12/2026):** as ofertas aparecem **SÓ dentro da área do assinante ativo**. A página pública mostra apenas a contagem (“18 ofertas ativas agora”) e o aviso de que as ofertas ficam na Área do Assinante. O `getState` público não devolve título, preço, link ou foto de nenhuma oferta. Assinante inativo vê só “Aguardando liberação”, sem ofertas.
- **Foto da oferta:** o cadastro de ofertas aceita `imageUrl` (URL pública da foto). No original a foto fica num blob interno do Muse e não pode ser transferida — por isso as 8 fotos do seed usam as imagens públicas da Amazon.
- **Pagamento:** continua pelos **links de checkout pré-gerados do Mercado Pago em produção** (Pix e cartão). Não há token do Mercado Pago no código, não há webhook e a **ativação continua manual** pelo administrador. O link de teste de R$ 0,01 **não está neste pacote** — ele fica só no painel do admin, via `test_url` em `settings`, e nunca é devolvido para o público.
- **Cadastro:** a pessoa se cadastra sozinha (nome, e-mail, senha, WhatsApp opcional, plano). Fica salvo como **inativo** em “Aguardando liberação”. Só vê as promoções depois que você ativar.
- **Admin:** você vê quem se cadastrou, confere o pagamento no Mercado Pago, toca em **Ativar**. Também pode liberar de graça, do mesmo jeito.
- **Atenção — site publicado é uma cópia separada:** a busca diária de ofertas alimenta o site original dentro do Muse. O site publicado **não** recebe essas ofertas sozinho. Depois de publicar, as ofertas novas do dia precisam ser colocadas também no site publicado, pelo painel do admin dele (`createDeal`, com `imageUrl` para a foto) — ou por uma nova importação. Não apague o original no Muse até a migração ser validada.

## O que você precisa criar (só você, no seu nome)

1. **Conta na hospedagem** — escolha uma:
   - **Render (recomendado para começar):** crie a conta em render.com. O `render.yaml` já cria o back-end, o Postgres e o site.
   - **Vercel + Neon/Supabase:** crie a conta na Vercel e um banco Postgres no Neon ou Supabase. O `vercel.json` aqui é um ponto de partida — o back-end em Bun precisa de adaptação para serverless (veja “Se der erro”).
2. **Banco de dados hospedado** — Postgres (Neon, Supabase ou Render Postgres, todos têm plano gratuito para começar). Anote o `DATABASE_URL`.
3. **Domínio (opcional no começo, recomendado depois)** — pode começar com o endereço grátis da hospedagem (ex.: `seu-site.onrender.com`) e depois comprar um domínio `.com.br` e apontar o DNS para a hospedagem. O HTTPS (cadeado) a hospedagem já dá de graça.
4. **Segredos** — só em **Variáveis de Ambiente** na hospedagem, nunca no código e nunca no WhatsApp:
   - `DATABASE_URL` — endereço do banco.
   - `JWT_SECRET` — uma frase longa e aleatória, com ao menos 32 caracteres. Gere uma nova.
   - `ADMIN_CODE_HASH` — gere com `bun scripts/gerar-hash-admin.ts "SEU-CODIGO-NOVO"` e cole só o hash. **Não guarde o código em texto no código.**
   - `CORS_ORIGINS` — o endereço do seu site (ex.: `https://seu-dominio.com.br`).
   - `VITE_API_URL` — o endereço do back-end (ex.: `https://api.seu-dominio.com.br`).

## Como subir — passo a passo (Render)

1. Crie a conta no Render e um banco Postgres (ou deixe o `render.yaml` criar).
2. Suba este pacote para um repositório Git (GitHub) — **sem o arquivo `.env`**.
3. No Render, clique em **New → Blueprint** e escolha o repositório. Ele vai ler o `render.yaml`.
4. Preencha as variáveis de ambiente: `JWT_SECRET` (o Render gera uma se você deixar `generateValue`), `CORS_ORIGINS` com o endereço do front-end.
5. Aguarde o deploy. O back-end roda `migrate` + `seed` sozinho no primeiro start.
6. Importe os dados do original: rode `bun scripts/import-original.ts /caminho/para/app.db` com o `DATABASE_URL` do Render. Confira: **plans 3, subscribers 1 inativo, deals 18** (o seed já insere as 18 ofertas no primeiro start; o import só completa o que faltar e não duplica).
   - O assinante importado vai precisar **redefinir a senha** no primeiro login, porque o hash antigo era fraco. Isso é de propósito, por segurança.
7. Crie o código de admin: chame `POST /actions` com `{"action":"setupAdmin","adminCode":"SEU-CODIGO-NOVO"}` — só uma vez.
8. Teste (veja abaixo) antes de mandar o link para o Chirita.

## Como subir — local (para testar antes)

```bash
cd backend && cp ../.env.example .env
# preencha DATABASE_URL com um Postgres local ou do Neon
bun install
bun src/migrate.ts
bun src/seed.ts
bun src/server.ts
# em outro terminal:
cd ../frontend && npm install && npm run dev
```

## Como testar de fora (faça isso antes de mandar para o Chirita)

1. Abra o link público do site (não o da vitrine).
2. Na **Área do Assinante, no topo**, clique em **Criar conta**. Coloque nome, e-mail **diferente do seu**, senha, plano **Mensal**.
3. Tem que aparecer **“Cadastro recebido — aguardando liberação”** e o botão **Pagar Mensal no Mercado Pago**.
4. Pague os **R$ 13,90** com Pix ou cartão (use outro e-mail/CPF, nunca pague para você mesmo com a mesma conta).
5. Abra o painel do admin, veja o cadastro novo como **inativo**, confira o pagamento no Mercado Pago e toque em **Ativar**.
6. Saia e entre de novo com esse e-mail e senha. Agora tem que aparecer as promoções. Se aparecer “Aguardando liberação”, a ativação não foi feita.
7. Teste também o login errado (senha errada tem que dar erro) e o e-mail duplicado (não pode criar duas contas com o mesmo e-mail).

## Se der erro

| Erro | O que fazer |
|---|---|
| `DATABASE_URL não definida` | O `.env` não foi copiado ou a variável não está na hospedagem. Confira em Variáveis de Ambiente. |
| `JWT_SECRET deve ter ao menos 32 caracteres` | Gere uma frase nova e longa e cole em `JWT_SECRET`. |
| `Código de administrador incorreto` | Você está usando o código antigo em texto. Crie um novo via `setupAdmin` ou gere o hash novo. |
| `Este e-mail já está cadastrado` | É o comportamento certo. Use **Entrar**, não **Criar conta**. |
| `Origem não permitida pelo CORS` | O `CORS_ORIGINS` não tem o endereço do front-end. Coloque o endereço exato, sem barra no final. |
| `Pix não gera código` para R$ 0,01 | Normal: Pix tem valor mínimo de R$ 1,00. Teste com R$ 1,00 ou com o plano de R$ 13,90. E não pague para você mesmo com a mesma conta. |
| Vercel diz que o back-end não roda | O back-end foi escrito para Bun/Node com servidor sempre ligado. Na Vercel serverless ele precisa de adaptação. Prefira o **Render** para a primeira publicação. |
| Cadastro da vitrine não aparece no painel | É esperado: a vitrine é só para mostrar e não salva nada. O cadastro tem que ser feito **no original publicado**, não na vitrine. |

## O que ficou pendente (não fizemos por você)

- [ ] **Conta no GitHub — ainda não sabemos se o Lucas já tem.** Se não tiver, criar em github.com (grátis, no nome dele).
- [ ] Subir este pacote para o GitHub (**sem o arquivo `.env`**) e conectar no Render via **New → Blueprint** (o `render.yaml` cria back-end + Postgres + site).
- [ ] Conta no Render: **já criada em 10/12/2026 com lucas.sena12.p@gmail.com e e-mail confirmado** — só falta conectar o repositório. Banco Postgres vem pelo Blueprint (plano gratuito).
- [ ] Preencher `DATABASE_URL`, `JWT_SECRET`, `ADMIN_CODE_HASH` e `CORS_ORIGINS` na hospedagem.
- [ ] Importar o `app.db` original com `scripts/import-original.ts` e conferir as contagens (**plans 3, subscribers 1 inativo, deals 18**).
- [ ] Criar o código de admin novo via `setupAdmin` (o antigo em texto não foi migrado).
- [ ] Comprar/configurar domínio + DNS + HTTPS, se quiser um endereço próprio (pode começar com o endereço grátis do Render).
- [ ] Testar de fora (cadastro → pagamento R$ 13,90 → ativação → login e ver as ofertas com foto) antes de mandar o link para o Chirita.
- [ ] Colocar foto nas 10 primeiras ofertas (soundcore P30i, G432, Valheim, G203, Fit3, JBL Go Essential 2, i2GO, DualSense, NV3, eMeet 4K) via `updateDeal` com `imageUrl` — opcional, pode ser depois de publicar.
- [ ] Decidir depois se quer webhook do Mercado Pago para ativação automática — por enquanto a ativação continua manual.

## Segurança — leia antes de abrir ao público

- Nunca coloque Access Token do Mercado Pago, código de admin ou hash de senha no código, no git ou no WhatsApp. Só em Variáveis de Ambiente.
- Senhas agora são **bcrypt com sal**. O hash antigo (SHA-256 sem sal) não é reutilizado — assinantes importados precisam redefinir a senha.
- E-mail é único no banco. Tentativa de duplicar retorna erro claro.
- O teste de R$ 0,01 é só do admin. Não coloque esse link na vitrine nem no site público.
- Não apague o original no Muse até a migração ser validada e o teste de fora passar.
