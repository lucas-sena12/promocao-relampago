import express from 'express';
import cors from 'cors';
import { actions, type ActionName } from './actions.js';
import { verifySubscriberToken } from './auth.js';

const app = express();
app.use(express.json({ limit: '1mb' }));

const allowedOrigins = (process.env.CORS_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error('Origem não permitida pelo CORS.'));
  },
  credentials: true,
}));

app.get('/health', (_req, res) => res.json({ ok: true, service: 'promocao-relampago-backend' }));

// Compatível com o cliente original: POST ./actions { action, ...args }
app.post('/actions', async (req, res) => {
  const { action, ...args } = req.body ?? {};
  const fn = (actions as any)[action as ActionName];
  if (typeof fn !== 'function') return res.status(400).json({ ok: false, error: `Ação desconhecida: ${String(action)}` });
  try {
    const data = await fn(args);
    res.json({ ok: true, data });
  } catch (e: any) {
    const msg = e?.message ?? 'Erro interno.';
    // Erro de unicidade do Postgres (e-mail duplicado) vira mensagem amigável.
    if (String(e?.code) === '23505' || /duplicate key/i.test(msg)) {
      return res.status(409).json({ ok: false, error: 'Este e-mail já está cadastrado. Use Entrar.' });
    }
    res.status(400).json({ ok: false, error: msg });
  }
});

// Atalhos REST (opcionais, mesmos comportamentos)
app.post('/api/register', async (req, res) => {
  try { res.json({ ok: true, data: await actions.registerSubscriber(req.body) }); }
  catch (e: any) { res.status(400).json({ ok: false, error: e.message }); }
});
app.post('/api/login', async (req, res) => {
  try {
    const data = await actions.loginSubscriber(req.body);
    res.cookie('pr_token', data.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' });
    res.json({ ok: true, data });
  } catch (e: any) { res.status(400).json({ ok: false, error: e.message }); }
});
app.get('/api/me', async (req, res) => {
  const cookieHeader = String(req.headers.cookie ?? '');
  const cookieToken = cookieHeader.split(';').map(s => s.trim()).find(s => s.startsWith('pr_token='))?.slice('pr_token='.length) ?? '';
  const token = cookieToken || req.headers.authorization?.replace('Bearer ', '') || '';
  const decoded = token ? verifySubscriberToken(token) : null;
  if (!decoded) return res.status(401).json({ ok: false, error: 'Não autenticado.' });
  const data = await actions.getState();
  res.json({ ok: true, data: { ...decoded, plans: data.plans } });
});
app.get('/api/state', async (_req, res) => {
  const data = await actions.getState();
  res.json({ ok: true, data });
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`Promoção Relâmpago backend na porta ${port}`));
