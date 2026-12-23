import { useEffect, useState } from 'react';
import { api, brl, callAction } from './api';

function Bolt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={`bolt ${className}`}>
      <path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2z" />
    </svg>
  );
}

// Textos dos planos iguais aos do site original.
const PLAN_BLURB: Record<string, string> = {
  mensal: 'Para experimentar o grupo',
  trimestral: 'O mais escolhido: 3 meses de ofertas',
  vitalicio: 'Pagamento único, acesso para sempre',
};

function planPeriod(p: any): string {
  if (p.durationMonths === null || p.durationMonths === undefined) return 'pagamento único · acesso para sempre';
  if (p.durationMonths === 1) return 'por 1 mês de acesso';
  return `por ${p.durationMonths} meses de acesso`;
}

// Categorias derivadas do título/loja (sem mudar o banco), estilo app.
const CATEGORIES = ['Todas', 'Eletrônicos', 'Perfume/Beleza', 'Cozinha/Casa', 'Roupas/Esporte', 'Pet', 'Brinquedos', 'Outros'] as const;

function normalizeText(s: unknown): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

function dealCategory(d: any): string {
  const t = normalizeText(`${d?.title ?? ''} ${d?.store ?? ''}`);
  const has = (...words: string[]) => words.some((w) => t.includes(w));
  // "racao" como palavra solta, para não casar com "reparacao"/"decoracao".
  if (/(^|\s)racao\s/.test(t) || has('whiskas', 'dog chow', 'purina', 'para caes', 'para gatos')) return 'Pet';
  if (has('jogo de tabuleiro', 'copag', 'marvel comic', 'brinquedo')) return 'Brinquedos';
  if (has('perfume', 'eau de toilette', 'serum', 'kerastase', 'leave-in', 'elseve', "l'oreal", 'capilar')) return 'Perfume/Beleza';
  if (has('camiseta', 'mizuno', 'puma', 'treino', 'halteres', 'kettlebell', 'esportiv', 'flexoes', 'tenis', 'roupa')) return 'Roupas/Esporte';
  if (has('grill', 'sanduicheira', 'churrasqueira', 'cozinha', 'arvore de natal', 'decoracao', 'ferramentas', 'chave catraca', 'soquetes', 'air fryer', 'casa')) return 'Cozinha/Casa';
  if (has('fone', 'headset', 'teclado', 'mouse', 'smartwatch', 'caixa de som', 'power bank', 'controle sem fio', 'dualsense', 'ssd', 'webcam', 'buds', 'monitor', 'notebook', 'tablet', 'bluetooth', 'gamer', 'jbl', 'logitech', 'galaxy')) return 'Eletrônicos';
  return 'Outros';
}

function dealKey(d: any): string {
  return String(d?.id ?? d?.url ?? d?.title ?? '');
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="heart-icon" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

/**
 * Visual do site original, em tema ESCURO a pedido do Lucas: fundo preto,
 * Archivo, GRUPO DE OFERTAS em laranja, RELÂMPAGO com destaque amarelo
 * (amarelo sem mexer) e cartão da Área do Assinante com borda amarela,
 * logo no topo, planos embaixo.
 * Fluxo igual ao original: depois de criar a conta ou entrar, a tela
 * inteira troca para o painel do assinante (SubscriberDashboard) — não é
 * uma seção solta embaixo dos planos. O painel do administrador continua
 * escondido (?admin=1 ou #admin) — nenhum botão na página normal aponta
 * para ele.
 */
export default function App() {
  const [state, setState] = useState<any>(null);
  const [tab, setTab] = useState<'entrar' | 'criar'>('criar');
  const [msg, setMsg] = useState('');
  const [me, setMe] = useState<any>(null);
  // Ofertas do assinante logado — NUNCA na página pública. Só chegam aqui
  // via loginSubscriber, que só devolve ofertas quando o status é ativo.
  const [myDeals, setMyDeals] = useState<any[]>([]);
  // Tela atual: 'loja' (página pública) ou 'assinante' (painel em tela cheia).
  const [view, setView] = useState<'loja' | 'assinante'>('loja');
  // Abas internas do painel do assinante: promoções, favoritos ou minha conta.
  const [subscriberTab, setSubscriberTab] = useState<'promocoes' | 'favoritos' | 'conta'>('promocoes');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('pr-favoritos');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem('pr-favoritos', JSON.stringify(favorites)); } catch { /* sem armazenamento */ }
  }, [favorites]);
  function toggleFavorite(d: any) {
    const key = dealKey(d);
    setFavorites((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }
  const [refreshBusy, setRefreshBusy] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', whatsapp: '', planSlug: 'mensal' });
  // PWA: botão "Instalar app" (evento beforeinstallprompt do Chrome/Android).
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [isInstalled, setIsInstalled] = useState(() =>
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true)
  );
  useEffect(() => {
    const onBeforeInstall = (e: Event) => { e.preventDefault(); setInstallPrompt(e); };
    const onInstalled = () => { setIsInstalled(true); setInstallPrompt(null); setShowInstallHelp(false); };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  async function onInstallApp() {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice.catch(() => null);
      if (choice?.outcome === 'accepted') setIsInstalled(true);
      setInstallPrompt(null);
    } else {
      setShowInstallHelp((v) => !v);
    }
  }

  // Área do Administrador — escondida: só aparece com ?admin=1 ou #admin na URL.
  const [showAdmin, setShowAdmin] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('admin') === '1' || window.location.hash === '#admin';
  });
  useEffect(() => {
    const check = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1' || window.location.hash === '#admin') setShowAdmin(true);
    };
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, []);
  // Área do Administrador — o código fica só em memória (useState), nunca em localStorage.
  const [adminCode, setAdminCode] = useState('');
  const [newAdminCode, setNewAdminCode] = useState('');
  const [adminData, setAdminData] = useState<any>(null);
  const [adminMsg, setAdminMsg] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);

  async function refreshAdmin(code: string) {
    const data = await callAction('listAdmin', { adminCode: code });
    setAdminData(data);
    return data;
  }

  async function onSetupAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (newAdminCode.length < 4) return setAdminMsg('Escolha um código com ao menos 4 caracteres.');
    setAdminBusy(true);
    try {
      await callAction('setupAdmin', { adminCode: newAdminCode });
      setAdminCode(newAdminCode);
      setNewAdminCode('');
      await refreshAdmin(newAdminCode);
      setState((s: any) => (s ? { ...s, hasAdminCode: true } : s));
      setAdminMsg('Código de administrador criado. Você já está dentro do painel.');
    } catch (err: any) { setAdminMsg(err.message); }
    finally { setAdminBusy(false); }
  }

  async function onAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!adminCode) return setAdminMsg('Digite o código de administrador.');
    setAdminBusy(true);
    try {
      await refreshAdmin(adminCode);
      setAdminMsg('');
    } catch (err: any) { setAdminMsg(err.message); setAdminData(null); }
    finally { setAdminBusy(false); }
  }

  async function onToggleSubscriber(sub: any) {
    const nextStatus = sub.status === 'ativo' ? 'inativo' : 'ativo';
    setAdminBusy(true);
    try {
      await callAction('setSubscriberStatus', { adminCode, id: sub.id, status: nextStatus });
      await refreshAdmin(adminCode);
      setAdminMsg(`${sub.name} agora está ${nextStatus}.`);
    } catch (err: any) { setAdminMsg(err.message); }
    finally { setAdminBusy(false); }
  }

  function onAdminLogout() {
    setAdminData(null);
    setAdminCode('');
    setAdminMsg('');
  }

  useEffect(() => { api.getState().then(setState).catch(e => setMsg(e.message)); }, []);

  function scrollToGate(mode: 'entrar' | 'criar') {
    setView('loja');
    setTab(mode);
    requestAnimationFrame(() => {
      document.getElementById('assinante')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  async function onRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return setMsg('Digite seu nome.');
    if (form.password.length < 6) return setMsg('Crie uma senha com pelo menos 6 caracteres.');
    if (form.password !== form.confirm) return setMsg('As senhas não batem. Digite a mesma senha nos dois campos.');
    try {
      const data = await api.register({ name: form.name, email: form.email, password: form.password, whatsapp: form.whatsapp, planSlug: form.planSlug });
      setMe({ name: data.name ?? form.name, email: data.email ?? form.email, planSlug: data.planSlug ?? form.planSlug, status: data.status ?? 'inativo', paymentUrl: data.paymentUrl });
      setMyDeals([]);
      setSubscriberTab('promocoes');
      setCategoryFilter('Todas');
      setSearchQuery('');
      setView('assinante');
      setMsg('Conta criada! Ela já está salva, aguardando liberação. Pague seu plano aqui na sua área para o administrador ativar seu acesso.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) { setMsg(err.message); }
  }
  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    try {
      const data = await api.login({ email: form.email, password: form.password });
      setMe(data.subscriber);
      setMyDeals(data.deals ?? []);
      setSubscriberTab('promocoes');
      setCategoryFilter('Todas');
      setSearchQuery('');
      setView('assinante');
      setMsg(data.subscriber.status === 'ativo' ? 'Bem-vindo! Você já tem acesso às promoções.' : 'Aguardando liberação — aguarde a confirmação do pagamento e a ativação pelo administrador.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) { setMsg(err.message); }
  }

  async function onRefreshAccess() {
    if (!form.email || !form.password) return setMsg('Para atualizar seu acesso, entre de novo com e-mail e senha.');
    setRefreshBusy(true);
    try {
      const data = await api.login({ email: form.email, password: form.password });
      setMe(data.subscriber);
      setMyDeals(data.deals ?? []);
      setMsg(data.subscriber.status === 'ativo' ? 'Acesso atualizado — suas promoções já estão liberadas!' : 'Ainda aguardando liberação — o administrador ainda não ativou sua conta.');
    } catch (err: any) { setMsg(err.message); }
    finally { setRefreshBusy(false); }
  }

  function onLogout() {
    setMe(null);
    setMyDeals([]);
    setView('loja');
    setTab('entrar');
    setMsg('Você saiu da sua área. Para ver as promoções, entre de novo.');
  }

  const plans: any[] = state?.plans ?? [];
  const selectedPlan = plans.find((p: any) => p.slug === form.planSlug);
  const myPlan = me ? plans.find((p: any) => p.slug === me.planSlug) : null;
  const myPaymentUrl = me?.paymentUrl ?? myPlan?.paymentUrl;
  const isActive = me?.status === 'ativo';
  const firstName = me?.name ? String(me.name).trim().split(/\s+/)[0] : '';
  const featuredDeals = myDeals.filter((d: any) => d.featured);
  const favoriteDeals = myDeals.filter((d: any) => favorites.includes(dealKey(d)));
  const isFiltering = searchQuery.trim() !== '' || categoryFilter !== 'Todas';
  function filterDeals(list: any[]) {
    const q = normalizeText(searchQuery.trim());
    return list.filter((d: any) => {
      if (categoryFilter !== 'Todas' && dealCategory(d) !== categoryFilter) return false;
      if (!q) return true;
      return normalizeText(`${d.title ?? ''} ${d.store ?? ''} ${dealCategory(d)}`).includes(q);
    });
  }
  const visibleDeals = filterDeals(myDeals);
  const visibleFavorites = filterDeals(favoriteDeals);

  function renderDeal(d: any) {
    const discount = d.discountPercent
      ?? (d.oldPriceCents && d.oldPriceCents > d.priceCents
        ? Math.round((1 - d.priceCents / d.oldPriceCents) * 100)
        : 0);
    const isFavorite = favorites.includes(dealKey(d));
    return (
      <article key={dealKey(d)} className="deal">
        <div className="deal-photo">
          {d.imageUrl
            ? <img src={d.imageUrl} alt={`Foto do produto: ${d.title}`} loading="lazy" />
            : <span className="deal-photo-empty" aria-hidden="true"><Bolt /></span>}
          {discount > 0 && <span className="off-pill">-{discount}%</span>}
          <button
            type="button"
            className={isFavorite ? 'fav-btn active' : 'fav-btn'}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? `Remover ${d.title} dos favoritos` : `Favoritar ${d.title}`}
            title={isFavorite ? 'Remover dos favoritos' : 'Favoritar'}
            onClick={() => toggleFavorite(d)}
          >
            <HeartIcon filled={isFavorite} />
          </button>
        </div>
        <div className="deal-body">
          <p className="deal-meta">{d.store} · {dealCategory(d)}</p>
          <h3>{d.title}</h3>
          {d.featured && <p className="deal-flag"><Bolt /> Destaque de hoje</p>}
          {d.notes ? <p className="deal-notes">{d.notes}</p> : null}
          <div className="deal-price">
            {d.oldPriceCents && d.oldPriceCents > d.priceCents ? <span className="old">{brl(d.oldPriceCents)}</span> : null}
            <strong>{brl(d.priceCents)}</strong>
          </div>
          {d.coupon ? <p className="coupon">Cupom: {d.coupon}</p> : null}
          <a className="btn btn-full deal-cta" href={d.url} target="_blank" rel="noreferrer">Ver oferta <span aria-hidden="true">↗</span></a>
        </div>
      </article>
    );
  }

  function renderSearchAndCategories() {
    return (
      <>
        <div className="deal-search">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="search-icon" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por produto ou loja"
            aria-label="Buscar por produto ou loja"
          />
          {searchQuery && (
            <button type="button" className="search-clear" aria-label="Limpar busca" onClick={() => setSearchQuery('')}>×</button>
          )}
        </div>
        <div className="category-chips" role="group" aria-label="Filtrar por categoria">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className={categoryFilter === c ? 'chip active' : 'chip'}
              aria-pressed={categoryFilter === c}
              onClick={() => setCategoryFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </>
    );
  }

  function renderAdmin() {
    if (!showAdmin) return null;
    return (
      <section id="admin" className="card admin">
        <h2>Área do Administrador</h2>
        <p className="hint">Só para o administrador do site. Use o código para ver os assinantes e ativar quem pagou.</p>

        {!state?.hasAdminCode ? (
          <form onSubmit={onSetupAdmin}>
            <div>
              <label htmlFor="novo-codigo-admin">Criar código de administrador</label>
              <input id="novo-codigo-admin" placeholder="Crie um código com ao menos 4 caracteres" type="password" value={newAdminCode} onChange={e => setNewAdminCode(e.target.value)} required minLength={4} />
            </div>
            <button className="btn btn-full" type="submit" disabled={adminBusy}>{adminBusy ? 'Criando…' : 'Criar código de administrador'}</button>
            <p className="note">Ainda não há código de administrador neste site. Crie um agora e guarde-o com você — é ele que abre este painel.</p>
          </form>
        ) : !adminData ? (
          <form onSubmit={onAdminLogin}>
            <div>
              <label htmlFor="codigo-admin">Código de administrador</label>
              <input id="codigo-admin" placeholder="Digite o código de administrador" type="password" value={adminCode} onChange={e => setAdminCode(e.target.value)} required />
            </div>
            <button className="btn btn-full" type="submit" disabled={adminBusy}>{adminBusy ? 'Entrando…' : 'Entrar no painel'}</button>
          </form>
        ) : (
          <div>
            <div className="admin-head">
              <p className="logged">Painel do administrador</p>
              <button type="button" className="btn-small" onClick={onAdminLogout}>Sair do painel</button>
            </div>

            <h3 className="admin-title">Assinantes ({(adminData.subscribers ?? []).length})</h3>
            {(adminData.subscribers ?? []).length === 0 ? (
              <p className="note">Nenhum assinante cadastrado ainda.</p>
            ) : (adminData.subscribers ?? []).map((s: any) => (
              <article key={s.id} className="admin-item">
                <div>
                  <strong>{s.name}</strong>
                  <div className="admin-meta">{s.email}</div>
                  <div className="admin-meta">Plano: {s.planSlug}{s.whatsapp ? ` — WhatsApp: ${s.whatsapp}` : ''}</div>
                  <span className={s.status === 'ativo' ? 'status-pill active' : 'status-pill'}>{s.status}</span>
                </div>
                <button type="button" className="btn-small" onClick={() => onToggleSubscriber(s)} disabled={adminBusy}>
                  {s.status === 'ativo' ? 'Desativar' : 'Ativar'}
                </button>
              </article>
            ))}

            <h3 className="admin-title">Ofertas ({(adminData.deals ?? []).length})</h3>
            {(adminData.deals ?? []).length === 0 ? (
              <p className="note">Nenhuma oferta cadastrada ainda.</p>
            ) : (adminData.deals ?? []).map((d: any) => (
              <article key={d.id} className="admin-item">
                <div>
                  <strong>{d.title}</strong>
                  <div className="admin-meta">{d.store} — {brl(d.priceCents)}{d.oldPriceCents ? ` (de ${brl(d.oldPriceCents)})` : ''}</div>
                  <span className={d.active ? 'status-pill active' : 'status-pill'}>{d.active ? 'ativa' : 'inativa'}</span>
                </div>
              </article>
            ))}

            <h3 className="admin-title">Planos</h3>
            {(adminData.plans ?? []).map((p: any) => (
              <article key={p.slug} className="admin-item">
                <div>
                  <strong>{p.name}</strong>
                  <div className="admin-meta">{brl(p.priceCents)}{p.available === false ? ' — indisponível' : ''}</div>
                </div>
              </article>
            ))}
          </div>
        )}
        {adminMsg && <p className="msg" role="status">{adminMsg}</p>}
      </section>
    );
  }

  // ---------- Painel do assinante em tela cheia (igual ao original) ----------
  if (view === 'assinante' && me) {
    return (
      <div className="page dash-page">
        <div className="dash-topbar">
          <p className="dash-brand"><Bolt /> Promoção Relâmpago</p>
          <div className="dash-top-actions">
            <button type="button" className="btn btn-outline btn-small-top" onClick={() => setView('loja')}>Voltar para a loja</button>
            <button type="button" className="btn btn-small-top" onClick={onLogout}>Sair da conta</button>
          </div>
        </div>

        <main>
          <section className="card dash-head" aria-label="Área do Assinante">
            <div className="dash-greeting">
              <h2>Olá, {firstName || me.name}!</h2>
              <p className="dash-email">{me.email}</p>
              <div className="dash-pills">
                <span className={isActive ? 'status-pill active' : 'status-pill waiting-pill'}>
                  {isActive ? 'Acesso liberado' : 'Aguardando liberação'}
                </span>
                {myPlan && <span className="status-pill plan-pill">{myPlan.name}{myPlan.durationMonths === null ? ' · Vitalício · sem vencimento' : ''}</span>}
                {!isActive && <span className="status-pill waiting-pill">Aguardando confirmação do pagamento</span>}
              </div>
            </div>
            <button type="button" className="btn btn-outline" onClick={onRefreshAccess} disabled={refreshBusy}>
              {refreshBusy ? 'Atualizando…' : 'Atualizar acesso'}
            </button>
          </section>

          {msg && <p className="msg" role="status">{msg}</p>}

          <div className="tabs dash-tabs" role="group" aria-label="Abas da sua área">
            <button type="button" className={subscriberTab === 'promocoes' ? 'active' : ''} aria-pressed={subscriberTab === 'promocoes'} onClick={() => setSubscriberTab('promocoes')}>Minhas promoções</button>
            <button type="button" className={subscriberTab === 'favoritos' ? 'active' : ''} aria-pressed={subscriberTab === 'favoritos'} onClick={() => setSubscriberTab('favoritos')}>Favoritos{favoriteDeals.length > 0 ? ` (${favoriteDeals.length})` : ''}</button>
            <button type="button" className={subscriberTab === 'conta' ? 'active' : ''} aria-pressed={subscriberTab === 'conta'} onClick={() => setSubscriberTab('conta')}>Minha conta</button>
          </div>

          {subscriberTab !== 'conta' ? (
            isActive ? (
              <section className="deals dash-deals" aria-label={subscriberTab === 'favoritos' ? 'Suas ofertas favoritas' : 'Promoções para assinantes'}>
                <h2 className="section-title"><Bolt /> {subscriberTab === 'favoritos' ? 'Favoritos' : 'Suas promoções'}</h2>
                <p className="deals-sub">
                  {subscriberTab === 'favoritos'
                    ? `${visibleFavorites.length} ${visibleFavorites.length === 1 ? 'favorito encontrado' : 'favoritos encontrados'}`
                    : isFiltering
                      ? `${visibleDeals.length} ${visibleDeals.length === 1 ? 'oferta encontrada' : 'ofertas encontradas'}`
                      : `${myDeals.length} ${myDeals.length === 1 ? 'oferta liberada para você' : 'ofertas liberadas para você'}`}
                </p>
                {renderSearchAndCategories()}
                {subscriberTab === 'favoritos' ? (
                  favoriteDeals.length === 0 ? (
                    <p className="msg">Você ainda não favoritou nenhuma oferta. Toque no coração de um produto em “Minhas promoções” e ele aparece aqui.</p>
                  ) : visibleFavorites.length === 0 ? (
                    <p className="msg">Nenhum favorito encontrado para essa busca/categoria. Tente outro termo ou toque em “Todas”.</p>
                  ) : (
                    <div className="deal-grid">{visibleFavorites.map(renderDeal)}</div>
                  )
                ) : myDeals.length === 0 ? (
                  <p className="msg">Nenhuma oferta no ar ainda. Seu acesso está liberado — volte em instantes.</p>
                ) : visibleDeals.length === 0 ? (
                  <p className="msg">Nenhuma oferta encontrada para essa busca/categoria. Tente outro termo ou toque em “Todas”.</p>
                ) : isFiltering ? (
                  <div className="deal-grid">{visibleDeals.map(renderDeal)}</div>
                ) : (
                  <>
                    {featuredDeals.length > 0 && (
                      <>
                        <h3 className="deals-subtitle">Destaques de hoje</h3>
                        <div className="deal-grid">{featuredDeals.map(renderDeal)}</div>
                        <h3 className="deals-subtitle">Todas as ofertas</h3>
                      </>
                    )}
                    <div className="deal-grid">
                      {myDeals.filter((d: any) => !d.featured || featuredDeals.length === 0).map(renderDeal)}
                    </div>
                  </>
                )}
              </section>
            ) : (
              <section id="aguardando" className="waiting" aria-label="Aguardando liberação">
                <Bolt className="bolt-big" />
                <h2>Aguardando liberação</h2>
                <p className="waiting-hot">Aguardando confirmação do pagamento</p>
                <p>
                  Sua conta foi criada e está salva, mas seu acesso ainda está bloqueado. Ele só libera depois que você pagar seu plano e o administrador confirmar o pagamento e ativar você no painel.
                </p>
                {myPlan && (
                  <div className="my-plan">
                    <p className="label">Seu plano</p>
                    <p className="name">{myPlan.name} · {brl(myPlan.priceCents)}</p>
                    <p className="note">{PLAN_BLURB[myPlan.slug] ?? myPlan.description}</p>
                    {myPaymentUrl && (
                      <a className="btn btn-full" href={myPaymentUrl} target="_blank" rel="noreferrer">
                        <Bolt /> Pagar {myPlan.name} no Mercado Pago
                      </a>
                    )}
                    <p className="note">Pagamento pelo Mercado Pago com Pix e cartão: Mensal R$ 13,90 · Trimestral R$ 27,90 · Vitalício R$ 127,85. Use o mesmo e-mail da sua conta se o checkout pedir.</p>
                  </div>
                )}
                <div className="status-box">
                  <p className="label">Status da sua conta</p>
                  <p><strong>aguardando liberação</strong> · aguardando confirmação do pagamento</p>
                </div>
                <p>
                  Já pagou? Avise o administrador com seu nome e o e-mail desta conta. Assim que ele ativar você no painel, toque em “Atualizar acesso” aqui em cima e suas promoções aparecem.
                </p>
              </section>
            )
          ) : (
            <section className="card account-card" aria-label="Minha conta">
              <h2>Minha conta</h2>
              <dl className="account-list">
                <div className="account-row"><dt>Nome</dt><dd>{me.name}</dd></div>
                <div className="account-row"><dt>E-mail</dt><dd>{me.email}</dd></div>
                <div className="account-row"><dt>Plano</dt><dd>{myPlan ? `${myPlan.name} · ${brl(myPlan.priceCents)}` : me.planSlug}</dd></div>
                <div className="account-row"><dt>Status</dt><dd>{isActive ? 'Acesso liberado' : 'Aguardando liberação'}</dd></div>
              </dl>
              {!isActive && myPaymentUrl && (
                <a className="btn btn-full" href={myPaymentUrl} target="_blank" rel="noreferrer">
                  <Bolt /> Pagar {myPlan?.name ?? 'meu plano'} no Mercado Pago
                </a>
              )}
              <button type="button" className="btn btn-outline btn-full account-logout" onClick={onLogout}>Sair da conta</button>
            </section>
          )}

          {renderAdmin()}
        </main>
        <nav className="dash-bottom-nav" aria-label="Navegação da sua área">
          <button type="button" className={subscriberTab === 'promocoes' ? 'active' : ''} aria-pressed={subscriberTab === 'promocoes'} onClick={() => { setSubscriberTab('promocoes'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <Bolt /><span>Promoções</span>
          </button>
          <button type="button" className={subscriberTab === 'favoritos' ? 'active' : ''} aria-pressed={subscriberTab === 'favoritos'} onClick={() => { setSubscriberTab('favoritos'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <HeartIcon filled={subscriberTab === 'favoritos'} /><span>Favoritos</span>
          </button>
          <button type="button" className={subscriberTab === 'conta' ? 'active' : ''} aria-pressed={subscriberTab === 'conta'} onClick={() => { setSubscriberTab('conta'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <span className="bottom-nav-user" aria-hidden="true">●</span><span>Minha conta</span>
          </button>
        </nav>
      </div>
    );
  }

  // ---------- Loja (página pública) ----------
  return (
    <div className="page">
      <header className="hero">
        <p className="kicker"><Bolt /> Grupo de ofertas</p>
        <h1>
          Promoção
          <br />
          <span className="highlight">Relâmpago</span>
        </h1>
        <p className="hero-sub">
          As melhores promoções da Amazon, AliExpress, Shopee e outras lojas, garimpadas e reunidas em um só lugar.
        </p>
        <p className="deal-count">
          {state ? `${state.dealCount} ${state.dealCount === 1 ? 'oferta ativa agora' : 'ofertas ativas agora'}` : 'Carregando ofertas…'}
        </p>
        <p className="deal-count-note">
          As ofertas ficam só dentro da Área do Assinante, para quem já tem acesso liberado.
        </p>
        <div className="hero-actions">
          <button type="button" className="btn" onClick={() => scrollToGate('criar')}>Criar conta</button>
          <button type="button" className="btn btn-outline" onClick={() => scrollToGate('entrar')}>Área do Assinante · Entrar</button>
          {!isInstalled && (
            <button type="button" className="btn btn-outline" onClick={onInstallApp}><Bolt /> Instalar app</button>
          )}
        </div>
        {showInstallHelp && !isInstalled && (
          <p className="install-help" role="status">
            Para instalar: no Chrome do Android, toque nos <strong>três pontos</strong> do navegador e depois em <strong>Instalar app</strong> (ou <strong>Adicionar à tela inicial</strong>). Vai ficar um ícone do Promoção Relâmpago na tela do celular, igual a um aplicativo.
          </p>
        )}
        <p className="hero-note">
          Novo por aqui? Use a <strong>Área do Assinante</strong> logo abaixo: toque em <strong>Criar conta</strong>, faça seu cadastro com nome, e-mail e senha, escolha o plano e pague pelo Mercado Pago. Depois que o administrador confirmar e ativar sua conta, você entra na Área do Assinante e vê as promoções lá dentro — elas não aparecem nesta página pública. Já tem conta? Toque em Entrar.
        </p>
      </header>

      <main>
        <section id="assinante" className="card" aria-label="Área do Assinante">
          <div className="card-inner">
            <h2><Bolt /> Área do Assinante</h2>
            {me ? (
              <>
                <p className="hint">Você já está logado como <strong>{me.name}</strong> ({isActive ? 'acesso liberado' : 'aguardando liberação'}).</p>
                <button type="button" className="btn btn-full" onClick={() => setView('assinante')}>Abrir minha área</button>
                <button type="button" className="btn btn-outline btn-full" onClick={onLogout}>Sair da conta</button>
              </>
            ) : (
              <>
                <p className="hint">
                  {tab === 'criar'
                    ? 'Crie sua conta você mesmo: coloque seu nome, e-mail e senha e escolha seu plano. Sua conta fica salva na hora, mas o acesso às promoções só libera depois que você pagar e o administrador ativar.'
                    : 'Entre com o e-mail e a senha da sua conta. Se seu acesso já foi liberado pelo administrador, você vê as promoções aqui dentro. Se ainda não, você vê o aviso de aguardando liberação.'}
                </p>
                <div className="tabs" role="group" aria-label="Entrar ou criar conta">
                  <button type="button" className={tab === 'entrar' ? 'active' : ''} aria-pressed={tab === 'entrar'} onClick={() => setTab('entrar')}>Entrar</button>
                  <button type="button" className={tab === 'criar' ? 'active' : ''} aria-pressed={tab === 'criar'} onClick={() => setTab('criar')}>Criar conta</button>
                </div>
                {tab === 'criar' ? (
                  <form onSubmit={onRegister}>
                    <div className="how">
                      <p>Como funciona</p>
                      <ol>
                        <li>Você cria sua conta aqui com nome, e-mail e senha.</li>
                        <li>Você paga o plano escolhido pelo Mercado Pago (Pix ou cartão).</li>
                        <li>O administrador confere o pagamento e ativa sua conta — aí você entra e vê as promoções.</li>
                      </ol>
                      <p className="note">Sua conta já fica salva na hora do cadastro, mas fica como <strong>aguardando liberação</strong> até a ativação.</p>
                    </div>
                    <div>
                      <label htmlFor="nome">Seu nome</label>
                      <input id="nome" placeholder="Seu nome completo" autoComplete="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                    </div>
                    <div>
                      <label htmlFor="email">Seu e-mail (será seu login)</label>
                      <input id="email" placeholder="seu@email.com" type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                    </div>
                    <div>
                      <label htmlFor="plano">Escolha seu plano</label>
                      <select id="plano" aria-label="Escolha seu plano" value={form.planSlug} onChange={e => setForm({ ...form, planSlug: e.target.value })}>
                        {(plans.length > 0 ? plans : [
                          { slug: 'mensal', name: 'Mensal', priceCents: 1390, available: true },
                          { slug: 'trimestral', name: 'Trimestral', priceCents: 2790, available: true },
                          { slug: 'vitalicio', name: 'Vitalício', priceCents: 12785, available: true },
                        ]).map((p: any) => (
                          <option key={p.slug} value={p.slug} disabled={p.available === false}>
                            {p.name} — {brl(p.priceCents)}{p.available === false ? ' (indisponível)' : ''}
                          </option>
                        ))}
                      </select>
                      {selectedPlan && (
                        <p className="plan-hint">
                          {PLAN_BLURB[selectedPlan.slug] ?? selectedPlan.description} · {selectedPlan.durationMonths === null ? 'pagamento único, acesso para sempre' : selectedPlan.durationMonths === 1 ? '1 mês de acesso' : `${selectedPlan.durationMonths} meses de acesso`}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="whatsapp">WhatsApp (opcional)</label>
                      <input id="whatsapp" placeholder="(11) 99999-9999" autoComplete="tel" value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} />
                    </div>
                    <div>
                      <label htmlFor="senha">Crie sua senha</label>
                      <input id="senha" placeholder="Mínimo 6 caracteres" type="password" autoComplete="new-password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
                    </div>
                    <div>
                      <label htmlFor="confirmar">Repita sua senha</label>
                      <input id="confirmar" placeholder="A mesma senha de novo" type="password" autoComplete="new-password" value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} required />
                    </div>
                    <button className="btn btn-full" type="submit">Criar conta</button>
                    <p className="note">
                      Ao criar a conta, você vai direto para sua área com o aviso de aguardando liberação e o botão para pagar seu plano. Já tem conta?{' '}
                      <button type="button" className="link-btn" onClick={() => setTab('entrar')}>Entrar</button>
                    </p>
                  </form>
                ) : (
                  <form onSubmit={onLogin}>
                    <div>
                      <label htmlFor="login-email">E-mail</label>
                      <input id="login-email" placeholder="seu@email.com" type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                    </div>
                    <div>
                      <label htmlFor="login-senha">Senha</label>
                      <input id="login-senha" placeholder="Sua senha" type="password" autoComplete="current-password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
                    </div>
                    <button className="btn btn-full" type="submit">Entrar</button>
                    <p className="note">
                      Ainda não tem conta? Toque em{' '}
                      <button type="button" className="link-btn" onClick={() => setTab('criar')}>Criar conta</button>{' '}
                      aqui em cima, faça seu cadastro e pague seu plano pelo Mercado Pago. Seu acesso libera quando o administrador confirmar o pagamento e ativar você.
                    </p>
                  </form>
                )}
              </>
            )}
            {msg && <p className="msg" role="status">{msg}</p>}
          </div>
        </section>

        <section id="planos" className="plans" aria-label="Planos de assinatura">
          <h2>Assine e não perca <span className="hot">nenhuma</span></h2>
          <p className="plans-sub">
            Assinantes recebem as ofertas em primeira mão, incluindo as que esgotam em minutos. Primeiro crie sua conta na Área do Assinante aqui em cima, depois pague o plano — seu acesso é liberado pelo administrador assim que o pagamento é confirmado.
          </p>
          <button type="button" className="btn" onClick={() => scrollToGate('criar')}>Criar conta para assinar</button>
          <div className="plan-grid">
            {plans.map((p: any) => {
              const isLifetime = p.slug === 'vitalicio' || p.durationMonths === null;
              return (
                <article key={p.slug} className={isLifetime ? 'plan featured' : 'plan'}>
                  {isLifetime && <span className="plan-tag"><Bolt /> Por tempo limitado</span>}
                  <h3>{p.name}</h3>
                  <p className="blurb">{PLAN_BLURB[p.slug] ?? p.description}</p>
                  <p className="price">{brl(p.priceCents)}</p>
                  <p className="period">{planPeriod(p)}</p>
                  {p.available === false ? (
                    <p className="sold-out">Esgotado no momento</p>
                  ) : (
                    <>
                      <a className="btn btn-full" href={p.paymentUrl} target="_blank" rel="noreferrer"><Bolt /> Assinar agora</a>
                      <p className="note pay-note">
                        Pagamento pelo Mercado Pago com Pix e cartão. Crie sua conta antes ou logo depois de pagar — seu acesso é ativado pelo administrador quando ele confirmar o pagamento.
                      </p>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {renderAdmin()}

        <footer className="footer">
          <p><Bolt /> Promoção Relâmpago — ofertas só para assinantes com acesso liberado; preços conferidos na postagem e podem mudar na loja.</p>
          <div className="footer-actions">
            <button type="button" className="btn" onClick={() => scrollToGate('criar')}>Criar conta</button>
            <button type="button" className="btn btn-outline" onClick={() => scrollToGate('entrar')}>Área do Assinante</button>
          </div>
        </footer>
      </main>
    </div>
  );
}
