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
    <main style={{ maxWidth: 860, margin: '0 auto', padding: 20, fontFamily: 'system-ui, sans-serif' }}>
      <h1>PROMOÇÃO RELÂMPAGO</h1>
      <p>Promoções da Amazon, AliExpress e outras lojas em um só lugar.</p>
      <p><strong>{state?.dealCount ?? 0} ofertas ativas agora.</strong> As ofertas ficam só dentro da Área do Assinante, para quem já tem acesso liberado.</p>

      <section id="assinante" style={{ border: '1px solid #ddd', borderRadius: 12, padding: 16 }}>
        <h2>Área do Assinante</h2>
        <div>
          <button onClick={() => setTab('entrar')}>Entrar</button>{' '}
          <button onClick={() => setTab('criar')}>Criar conta</button>
        </div>
        {tab === 'criar' ? (
          <form onSubmit={onRegister}>
            <input placeholder="Nome" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            <input placeholder="E-mail" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            <input placeholder="WhatsApp (opcional)" value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} />
            <select value={form.planSlug} onChange={e => setForm({ ...form, planSlug: e.target.value })}>
              <option value="mensal">Mensal — R$ 13,90</option>
              <option value="trimestral">Trimestral — R$ 27,90</option>
              <option value="vitalicio">Vitalício — R$ 127,85</option>
            </select>
            <input placeholder="Senha" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
            <input placeholder="Confirmar senha" type="password" value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} required />
            <button type="submit">Criar conta</button>
            <p>Seu cadastro fica salvo, mas o acesso só é liberado depois que você comprar e o administrador ativar.</p>
          </form>
        ) : (
          <form onSubmit={onLogin}>
            <input placeholder="E-mail" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            <input placeholder="Senha" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
            <button type="submit">Entrar</button>
          </form>
        )}
        {msg && <p>{msg}</p>}
        {me && <p>Logado como {me.name} — status: {me.status}</p>}
      </section>

      <section id="planos">
        <h2>Planos de assinatura</h2>
        {(state?.plans ?? []).map((p: any) => (
          <article key={p.slug} style={{ border: '1px solid #ddd', borderRadius: 12, padding: 16, marginBottom: 12 }}>
            <h3>{p.name} — {brl(p.priceCents)}</h3>
            <p>{p.description}</p>
            <a href={p.paymentUrl} target="_blank" rel="noreferrer">Assinar agora — Pix ou cartão</a>
          </article>
        ))}
      </section>

      {me && me.status === 'ativo' && (
        <section>
          <h2>Suas promoções</h2>
          {myDeals.length === 0 ? <p>Nenhuma oferta no ar ainda.</p> : myDeals.map((d: any) => (
            <article key={d.id} style={{ border: '1px solid #ddd', borderRadius: 12, padding: 16, marginBottom: 12 }}>
              {d.imageUrl ? <img src={d.imageUrl} alt={d.title} style={{ maxWidth: '100%', borderRadius: 8 }} /> : null}
              <h3>{d.title}</h3>
              <p>{d.store} — {brl(d.priceCents)}{d.oldPriceCents ? ` (de ${brl(d.oldPriceCents)})` : ''}{d.discountPercent ? ` — ${d.discountPercent}% off` : ''}{d.coupon ? ` — cupom ${d.coupon}` : ''}</p>
              <a href={d.url} target="_blank" rel="noreferrer">Ver oferta</a>
            </article>
          ))}
        </section>
      )}
      {me && me.status !== 'ativo' && (
        <p><strong>Aguardando liberação.</strong> Suas promoções aparecem aqui depois que o administrador confirmar o pagamento e ativar seu acesso.</p>
      )}
      <p><small>Pagamento confirmado e ativação feitos manualmente pelo administrador.</small></p>
    </main>
  );
}
