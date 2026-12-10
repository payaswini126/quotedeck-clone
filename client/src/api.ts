const KEY = 'coverly-workspace';

export function workspaceId(): string {
  let id = '';
  try { id = localStorage.getItem(KEY) ?? ''; } catch { /* private mode */ }
  if (!/^[a-z0-9-]{6,48}$/.test(id)) { id = `ws-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`; try { localStorage.setItem(KEY, id); } catch { /* ignore */ } }
  return id;
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(path, {
    ...rest, method: init.method ?? (json !== undefined ? 'POST' : 'GET'),
    headers: { 'x-workspace': workspaceId(), ...(json !== undefined ? { 'content-type': 'application/json' } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}


export type Line = 'medical' | 'medicare' | 'dental' | 'vision' | 'life';
export type Stage = 'lead' | 'quoted' | 'enrolling' | 'enrolled' | 'lost';
export interface Member { rel: 'self' | 'spouse' | 'child'; age: number; tobacco: boolean }
export interface Plan { id: string; line: Line; carrier: string; name: string; metal?: string; network?: string; base: number; deductible?: number; oopMax?: number; highlights: string[]; color: string }
export interface Priced { plan: Plan; gross: number; credit: number; net: number; note: string }
export interface Subsidy { fplPct: number; applicablePct: number | null; benchmark: number; expectedMonthly: number | null; credit: number }
export interface Agent { name: string; agency: string; phone: string; email: string; npn: string; color: string }
export interface Card { id: number; name: string; stage: Stage; zip: string; members: number; lines: Line[]; source: string; updated_at: string; quote: { token: string; status: string; viewed_at: string | null } | null; next: { title: string; due: string } | null; premium: number; commission: number }
export interface Pipeline { agent: Agent; clients: Card[]; kpis: { open: number; inForce: number; pipeline: number; commission: number; dueToday: number; winRate: number } }
export interface Client { id: number; name: string; email: string; phone: string; zip: string; members: Member[]; income: number; life_amount: number; lines: Line[]; stage: Stage; source: string; notes: string; created_at: string }
export interface Task { id: number; title: string; due: string; done: number }
export interface Activity { id: number; kind: string; text: string; at: string }
export interface QuoteRow { token: string; status: string; created_at: string; viewed_at: string | null; signed_at: string | null; chosen: string[] | null }
export interface Detail { client: Client; tasks: Task[]; activity: Activity[]; quotes: QuoteRow[]; pricing: { plans: Priced[]; subsidy: Subsidy } }
export type QPlan = Plan & { gross: number; credit: number; net: number; note: string };
export interface PublicQuote { token: string; status: string; created_at: string; message: string; plans: QPlan[]; subsidy: Subsidy; client: { first: string; members: number; zip: string }; agent: Agent; chosen: string[] | null; signed_at: string | null }

export const STAGES: { id: Stage; label: string }[] = [
  { id: 'lead', label: 'New lead' }, { id: 'quoted', label: 'Quoted' }, { id: 'enrolling', label: 'Enrolling' }, { id: 'enrolled', label: 'Enrolled' }, { id: 'lost', label: 'Lost' },
];
export const LINES: { id: Line; label: string; e: string }[] = [
  { id: 'medical', label: 'Health', e: '🩺' }, { id: 'medicare', label: 'Medicare', e: '🧓' }, { id: 'dental', label: 'Dental', e: '🦷' }, { id: 'vision', label: 'Vision', e: '👓' }, { id: 'life', label: 'Term life', e: '🌱' },
];
export const lineLabel = (l: Line) => LINES.find((x) => x.id === l)?.label ?? l;
export const usd = (n: number, cents = false) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
export const when = (s: string) => new Date(s).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const dueLabel = (d: string) => { const t = new Date().toISOString().slice(0, 10); return d < t ? `Overdue · ${d.slice(5)}` : d === t ? 'Due today' : `Due ${d.slice(5)}`; };
