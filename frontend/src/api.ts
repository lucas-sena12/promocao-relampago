const API = import.meta.env.VITE_API_URL ?? '';
export async function callAction(action: string, args: Record<string, unknown> = {}) {
  const r = await fetch(`${API}/actions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ action, ...args }) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error ?? 'Erro ao falar com o servidor.');
  return j.data;
}
export const api = {
  getState: () => callAction('getState'),
  register: (p: any) => callAction('registerSubscriber', p),
  login: (p: any) => callAction('loginSubscriber', p),
};
export function brl(cents: number) { return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
