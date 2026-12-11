import { useEffect, useState } from 'react';
import { api, brl, callAction } from './api';

/** Ordem exigida pelo Lucas: Área do Assinante NO TOPO, planos embaixo. */
export default function App() {
  const [state, setState] = useState<any>(null);
  const [tab, setTab] = useState<'entrar' | 'criar'>('criar');
  const [msg, setMsg] = useState('');
  const [me, setMe] = useState<any>(null);
  // Ofertas do assinante logado — NUNCA na página pública. Só chegam aqui
  // via loginSubscriber, que só devolve ofertas quando o status é ativo.
  const [myDeals, setMyDeals] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', whatsapp: '', planSlug: 'mensal' });

  // Área do Administrador — escondida: só aparece com ?admin=1 ou #admin na URL.
  // Nenhum botão, link ou texto na página normal aponta para ela.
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

  async function onRegister(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm) return setMsg('As senhas não conferem.');
    try {
      const data = await api.register({ name: form.name, email: form.email, password: form.password, whatsapp: form.whatsapp, planSlug: form.planSlug });
      setMsg(`Cadastro recebido — aguardando liberação. Pague aqui: ${data.paymentUrl}`);
    } catch (err: any) { setMsg(err.message); }
  }
  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    try {
      const data = await api.login({ email: form.email, password: form.password });
      setMe(data.subscriber);
      setMyDeals(data.deals ?? []);
      setMsg(data.subscriber.status === 'ativo' ? 'Bem-vindo! Você já tem acesso às promoções.' : 'Aguardando liberação — aguarde a confirmação do pagamento e a ativação pelo administrador.');
    } catch (err: any) { setMsg(err.message); }
  }

  return (
    <div>
      <header className="hero">
        <h1><span className="bolt">⚡</span> PROMOÇÃO RELÂMPAGO</h1>
        <p>Promoções da Amazon, AliExpress e outras lojas em um só lugar.</p>
        <div>
          <span className="badge">⚡ {state?.dealCount ?? 0} ofertas ativas agora</span>
        </div>
        <p className="badge-note">As ofertas ficam só dentro da Área do Assinante, para quem já tem acesso liberado.</p>
      </header>

      <main className="page">
        <section id="assinante" className="card">
          <h2>Área do Assinante</h2>
          <p className="hint">Crie sua conta ou entre para ver as promoções.</p>
          <div className="tabs">
            <button type="button" className={tab === 'entrar' ? 'active' : ''} onClick={() => setTab('entrar')}>Entrar</button>
            <button type="button" className={tab === 'criar' ? 'active' : ''} onClick={() => setTab('criar')}>Criar conta</button>
          </div>
          {tab === 'criar' ? (
            <form onSubmit={onRegister}>
              <div>
                <label htmlFor="nome">Nome</label>
                <input id="nome" placeholder="Seu nome" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <label htmlFor="email">E-mail</label>
                <input id="email" placeholder="Seu e-mail" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div>
                <label htmlFor="whatsapp">WhatsApp (opcional)</label>
                <input id="whatsapp" placeholder="Seu WhatsApp" value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} />
              </div>
              <div>
                <label htmlFor="plano">Plano</label>
                <select id="plano" value={form.planSlug} onChange={e => setForm({ ...form, planSlug: e.target.value })}>
                  <option value="mensal">Mensal — R$ 13,90</option>
                  <option value="trimestral">Trimestral — R$ 27,90</option>
                  <option value="vitalicio">Vitalício — R$ 127,85</option>
                </select>
              </div>
              <div>
                <label htmlFor="senha">Senha</label>
                <input id="senha" placeholder="Crie uma senha" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
              </div>
              <div>
                <label htmlFor="confirmar">Confirmar senha</label>
                <input id="confirmar" placeholder="Repita a senha" type="password" value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} required />
              </div>
              <button className="btn" type="submit">Criar conta</button>
              <p className="note">Seu cadastro fica salvo, mas o acesso só é liberado depois que você comprar e o administrador ativar.</p>
            </form>
          ) : (
            <form onSubmit={onLogin}>
              <div>
                <label htmlFor="login-email">E-mail</label>
                <input id="login-email" placeholder="Seu e-mail" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div>
                <label htmlFor="login-senha">Senha</label>
                <input id="login-senha" placeholder="Sua senha" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
              </div>
              <button className="btn" type="submit">Entrar</button>
            </form>
          )}
          {msg && <p className="msg">{msg}</p>}
          {me && <p className="logged">Logado como {me.name} — status: {me.status}</p>}
        </section>

        <section id="planos">
          <h2 className="section-title">Planos de assinatura</h2>
          {(state?.plans ?? []).map((p: any) => (
            <article key={p.slug} className={p.slug === 'vitalicio' ? 'plan featured' : 'plan'}>
              {p.slug === 'vitalicio' && <span className="plan-tag">⭐ MAIS VANTAJOSO</span>}
              <h3>{p.name}</h3>
              <div className="price">{brl(p.priceCents)}</div>
              <p>{p.description}</p>
              <a className="btn" href={p.paymentUrl} target="_blank" rel="noreferrer">Assinar agora — Pix ou cartão</a>
            </article>
          ))}
        </section>

        {me && me.status === 'ativo' && (
          <section>
            <h2 className="section-title">Suas promoções</h2>
            {myDeals.length === 0 ? <p>Nenhuma oferta no ar ainda.</p> : myDeals.map((d: any) => (
              <article key={d.id} className="deal">
                {d.imageUrl ? <img src={d.imageUrl} alt={d.title} /> : null}
                <h3>{d.title}</h3>
                <p className="deal-price">
                  {d.store} — <strong>{brl(d.priceCents)}</strong>
                  {d.oldPriceCents ? <span className="old"> (de {brl(d.oldPriceCents)})</span> : ''}
                  {d.discountPercent ? <span className="off">{d.discountPercent}% off</span> : ''}
                  {d.coupon ? <span> — cupom {d.coupon}</span> : ''}
                </p>
                <a className="btn btn-dark" href={d.url} target="_blank" rel="noreferrer">Ver oferta</a>
              </article>
            ))}
          </section>
        )}
        {me && me.status !== 'ativo' && (
          <p className="waiting"><strong>Aguardando liberação.</strong> Suas promoções aparecem aqui depois que o administrador confirmar o pagamento e ativar seu acesso.</p>
        )}
        {showAdmin && (
        <section id="admin" className="card admin">
          <h2>Área do Administrador</h2>
          <p className="hint">Só para o administrador do site. Use o código para ver os assinantes e ativar quem pagou.</p>

          {!state?.hasAdminCode ? (
            <form onSubmit={onSetupAdmin}>
              <div>
                <label htmlFor="novo-codigo-admin">Criar código de administrador</label>
                <input id="novo-codigo-admin" placeholder="Crie um código com ao menos 4 caracteres" type="password" value={newAdminCode} onChange={e => setNewAdminCode(e.target.value)} required minLength={4} />
              </div>
              <button className="btn" type="submit" disabled={adminBusy}>{adminBusy ? 'Criando…' : 'Criar código de administrador'}</button>
              <p className="note">Ainda não há código de administrador neste site. Crie um agora e guarde-o com você — é ele que abre este painel.</p>
            </form>
          ) : !adminData ? (
            <form onSubmit={onAdminLogin}>
              <div>
                <label htmlFor="codigo-admin">Código de administrador</label>
                <input id="codigo-admin" placeholder="Digite o código de administrador" type="password" value={adminCode} onChange={e => setAdminCode(e.target.value)} required />
              </div>
              <button className="btn" type="submit" disabled={adminBusy}>{adminBusy ? 'Entrando…' : 'Entrar no painel'}</button>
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
          {adminMsg && <p className="msg">{adminMsg}</p>}
        </section>
        )}

        <p className="footer">Pagamento confirmado e ativação feitos manualmente pelo administrador.</p>
      </main>
    </div>
  );
}
