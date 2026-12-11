import { useEffect, useState } from 'react';
import { api, brl } from './api';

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
        <p className="footer">Pagamento confirmado e ativação feitos manualmente pelo administrador.</p>
      </main>
    </div>
  );
}
