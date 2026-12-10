import { randomBytes } from 'node:crypto';
import { getDb } from './db.js';
import { planById, type Line } from './catalog.js';
import { priceAll, type Household, type Member } from './rating.js';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export const STAGES = ['lead', 'quoted', 'enrolling', 'enrolled', 'lost'] as const;
export type Stage = (typeof STAGES)[number];
/** Illustrative commission assumptions (monthly) used only for the pipeline estimate. */
const COMMISSION: Record<Line, number> = { medical: 0.06, medicare: 0.12, dental: 0.1, vision: 0.1, life: 0.9 };
const now = () => new Date().toISOString();
const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export interface ClientIn { name: string; email: string; phone: string; zip: string; members: Member[]; income: number; life_amount: number; lines: Line[]; source: string; notes: string }

/** SYNTHETIC book of business for a fictional independent agent. */
export function ensureWorkspace(ws: string) {
  const db = getDb();
  if (db.prepare('SELECT 1 FROM agents WHERE ws = ?').get(ws)) return;
  db.prepare('INSERT INTO agents VALUES (?, ?, ?, ?, ?, ?, ?)').run(ws, 'Rosa Delgado', 'Delgado Benefits Co.', '(555) 014-2290', 'rosa@delgado-benefits.example', '19283746', '#2F8F83');
  const seed: [ClientIn, Stage, number][] = [
    [{ name: 'Marcus & Lena Okafor', email: 'okafor.family@example.com', phone: '(555) 201-3344', zip: '30301', members: [{ rel: 'self', age: 41, tobacco: false }, { rel: 'spouse', age: 39, tobacco: false }, { rel: 'child', age: 12, tobacco: false }, { rel: 'child', age: 9, tobacco: false }], income: 78000, life_amount: 500000, lines: ['medical', 'dental', 'vision', 'life'], source: 'Referral', notes: 'Self-employed contractor. Wants their pediatrician (Dr. Patel) in network.' }, 'quoted', 2],
    [{ name: 'Priya Raman', email: 'priya.r@example.com', phone: '(555) 410-8821', zip: '78701', members: [{ rel: 'self', age: 27, tobacco: false }], income: 31000, life_amount: 250000, lines: ['medical', 'dental'], source: 'Facebook', notes: 'Freelance designer leaving COBRA. Cares most about the monthly price.' }, 'lead', 0],
    [{ name: 'Harold Jensen', email: 'hjensen@example.com', phone: '(555) 778-0192', zip: '85001', members: [{ rel: 'self', age: 66, tobacco: false }, { rel: 'spouse', age: 63, tobacco: false }], income: 52000, life_amount: 100000, lines: ['medicare', 'medical', 'dental'], source: 'Cold call', notes: 'Harold just turned 65; wife Joan needs marketplace cover until she qualifies.' }, 'enrolling', 5],
    [{ name: 'Tasha Greene', email: 'tasha.greene@example.com', phone: '(555) 332-5567', zip: '10001', members: [{ rel: 'self', age: 52, tobacco: true }], income: 64000, life_amount: 250000, lines: ['medical', 'life'], source: 'Website', notes: 'Smoker, quitting. Asked about term life for her mortgage.' }, 'enrolled', 12],
    [{ name: 'Diego Alvarez', email: 'diego.alvarez@example.com', phone: '(555) 919-4410', zip: '94103', members: [{ rel: 'self', age: 34, tobacco: false }, { rel: 'spouse', age: 33, tobacco: false }, { rel: 'child', age: 1, tobacco: false }], income: 98000, life_amount: 750000, lines: ['medical', 'vision', 'life'], source: 'Referral', notes: 'New baby. Wants low deductible, PPO preferred.' }, 'lead', 1],
    [{ name: 'Bea Thornton', email: 'bea.t@example.com', phone: '(555) 600-7781', zip: '60601', members: [{ rel: 'self', age: 58, tobacco: false }], income: 140000, life_amount: 250000, lines: ['medical'], source: 'Website', notes: 'Above 400% FPL, so no tax credit. Compared on deductible.' }, 'lost', 20],
  ];
  for (const [c, stage, ago] of seed) {
    const id = createClient(ws, c, stage, new Date(Date.now() - ago * 86400000).toISOString());
    if (stage !== 'lead') {
      db.prepare("UPDATE tasks SET done = 1 WHERE client_id = ? AND title LIKE 'Intro call%'").run(id);
      const q = createQuote(ws, id, pick(ws, id), 'Hi! Here are the plans we talked about. Tap one per line and sign to start your application.', true);
      if (stage === 'enrolling' || stage === 'enrolled') {
        const plans = JSON.parse(String(getDb().prepare('SELECT plans FROM quotes WHERE token = ?').get(q.token)!.plans)) as { id: string; line: string }[];
        const chosen = Object.values(Object.fromEntries(plans.map((p) => [p.line, p.id])));
        acceptQuote(q.token, chosen, c.name, true);
        if (stage === 'enrolled') setStage(ws, id, 'enrolled', 'Carrier approved the application');
      }
    }
  }
  const okafor = db.prepare("SELECT id FROM clients WHERE ws = ? AND name LIKE 'Marcus%'").get(ws) as Row;
  db.prepare("UPDATE quotes SET viewed_at = ? , status = 'viewed' WHERE client_id = ?").run(new Date(Date.now() - 3600000 * 20).toISOString(), okafor.id);
  addActivity(Number(okafor.id), 'viewed', 'Opened the quote link');
}

/** Default pick for a quote: the cheapest net plan in each requested line plus one richer medical option. */
function pick(ws: string, id: number) {
  const c = getClient(ws, id)!; const lines = JSON.parse(String(c.lines)) as Line[]; const priced = priceAll(household(c), lines).plans;
  const ids: string[] = [];
  for (const line of lines) {
    const ofLine = priced.filter((p) => p.plan.line === line);
    if (ofLine[0]) ids.push(ofLine[0].plan.id);
    if (line === 'medical' && ofLine.length > 2) ids.push(ofLine.find((p) => p.plan.metal === 'Gold')?.plan.id ?? ofLine[2].plan.id);
  }
  return [...new Set(ids)];
}

export const household = (c: Row): Household => ({ zip: String(c.zip), members: JSON.parse(String(c.members)), income: Number(c.income), lifeAmount: Number(c.life_amount) });
export const agent = (ws: string) => getDb().prepare('SELECT * FROM agents WHERE ws = ?').get(ws) as Row;

export function createClient(ws: string, c: ClientIn, stage: Stage = 'lead', at = now()) {
  const r = getDb().prepare('INSERT INTO clients (ws, name, email, phone, zip, members, income, life_amount, lines, stage, source, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(ws, c.name, c.email, c.phone, c.zip, JSON.stringify(c.members), c.income, c.life_amount, JSON.stringify(c.lines), stage, c.source, c.notes, at, at);
  const id = Number(r.lastInsertRowid);
  addActivity(id, 'created', `Lead added from ${c.source}`, at);
  addTask(id, 'Intro call: confirm doctors, prescriptions and budget', day(1));
  return id;
}
export function updateClient(ws: string, id: number, c: Partial<ClientIn>) {
  const cur = getClient(ws, id); if (!cur) return null;
  const m: Row = { ...cur, ...c, members: c.members ? JSON.stringify(c.members) : cur.members, lines: c.lines ? JSON.stringify(c.lines) : cur.lines };
  getDb().prepare('UPDATE clients SET name = ?, email = ?, phone = ?, zip = ?, members = ?, income = ?, life_amount = ?, lines = ?, source = ?, notes = ?, updated_at = ? WHERE id = ?')
    .run(m.name, m.email, m.phone, m.zip, m.members, m.income, m.life_amount, m.lines, m.source, m.notes, now(), id);
  return getClient(ws, id);
}
export const getClient = (ws: string, id: number) => getDb().prepare('SELECT * FROM clients WHERE ws = ? AND id = ?').get(ws, id) as Row | undefined;
export function addActivity(clientId: number, kind: string, text: string, at = now()) { getDb().prepare('INSERT INTO activity (client_id, kind, text, at) VALUES (?, ?, ?, ?)').run(clientId, kind, text, at); }
export function addTask(clientId: number, title: string, due: string) { return Number(getDb().prepare('INSERT INTO tasks (client_id, title, due) VALUES (?, ?, ?)').run(clientId, title, due).lastInsertRowid); }

export function setStage(ws: string, id: number, stage: Stage, why?: string) {
  const c = getClient(ws, id); if (!c) return null;
  getDb().prepare('UPDATE clients SET stage = ?, updated_at = ? WHERE id = ?').run(stage, now(), id);
  addActivity(id, 'stage', why ?? `Moved from ${c.stage} to ${stage}`);
  if (stage === 'enrolled') getDb().prepare("UPDATE tasks SET done = 1 WHERE client_id = ? AND title LIKE 'Submit%'").run(id);
  return getClient(ws, id);
}

function monthlyFromQuote(q: Row | undefined) {
  if (!q) return { premium: 0, commission: 0 };
  const plans = JSON.parse(String(q.plans)) as { id: string; line: Line; net: number; gross: number }[];
  const chosen: string[] | null = q.chosen ? JSON.parse(String(q.chosen)) : null;
  const pool = chosen ? plans.filter((p) => chosen.includes(p.id)) : Object.values(Object.fromEntries(plans.slice().reverse().map((p) => [p.line, p])));
  return { premium: pool.reduce((s, p) => s + p.gross, 0), commission: pool.reduce((s, p) => s + p.gross * COMMISSION[p.line], 0) };
}

export function pipeline(ws: string) {
  const db = getDb();
  const clients = (db.prepare('SELECT * FROM clients WHERE ws = ? ORDER BY updated_at DESC').all(ws) as Row[]).map((c) => {
    const q = db.prepare('SELECT * FROM quotes WHERE client_id = ? ORDER BY id DESC LIMIT 1').get(c.id) as Row | undefined;
    const next = db.prepare('SELECT title, due FROM tasks WHERE client_id = ? AND done = 0 ORDER BY due LIMIT 1').get(c.id) as Row | undefined;
    const m = monthlyFromQuote(q);
    return { id: c.id, name: c.name, stage: c.stage, zip: c.zip, members: JSON.parse(String(c.members)).length, lines: JSON.parse(String(c.lines)), source: c.source, updated_at: c.updated_at,
      quote: q ? { token: q.token, status: q.status, viewed_at: q.viewed_at } : null, next: next ?? null, premium: Math.round(m.premium), commission: Math.round(m.commission) };
  });
  const sum = (st: string[], k: 'premium' | 'commission') => clients.filter((c) => st.includes(String(c.stage))).reduce((s, c) => s + c[k], 0);
  const due = db.prepare("SELECT COUNT(*) n FROM tasks t JOIN clients c ON c.id = t.client_id WHERE c.ws = ? AND t.done = 0 AND t.due <= ?").get(ws, day(0)) as Row;
  return {
    agent: agent(ws), clients,
    kpis: { open: clients.filter((c) => ['lead', 'quoted', 'enrolling'].includes(String(c.stage))).length, inForce: Math.round(sum(['enrolled'], 'premium')), pipeline: Math.round(sum(['quoted', 'enrolling'], 'premium')),
      commission: Math.round(sum(['enrolled'], 'commission')), dueToday: Number(due.n), winRate: Math.round((clients.filter((c) => c.stage === 'enrolled').length / Math.max(1, clients.filter((c) => ['enrolled', 'lost'].includes(String(c.stage))).length)) * 100) },
  };
}

export function clientDetail(ws: string, id: number) {
  const c = getClient(ws, id); if (!c) return null;
  const db = getDb();
  return {
    client: { ...c, members: JSON.parse(String(c.members)), lines: JSON.parse(String(c.lines)) },
    tasks: db.prepare('SELECT * FROM tasks WHERE client_id = ? ORDER BY done, due').all(id),
    activity: db.prepare('SELECT * FROM activity WHERE client_id = ? ORDER BY at DESC, id DESC LIMIT 30').all(id),
    quotes: (db.prepare('SELECT token, status, created_at, viewed_at, signed_at, chosen FROM quotes WHERE client_id = ? ORDER BY id DESC').all(id) as Row[]).map((q) => ({ ...q, chosen: q.chosen ? JSON.parse(String(q.chosen)) : null })),
    pricing: priceAll(household(c), JSON.parse(String(c.lines))),
  };
}

export function createQuote(ws: string, clientId: number, planIds: string[], message: string, silent = false) {
  const c = getClient(ws, clientId); if (!c) return null as never;
  const priced = priceAll(household(c), JSON.parse(String(c.lines)));
  const chosen = priced.plans.filter((p) => planIds.includes(p.plan.id));
  if (!chosen.length) throw Object.assign(new Error('Pick at least one plan this client is eligible for.'), { status: 422 });
  const token = randomBytes(9).toString('base64url');
  const plans = chosen.map((p) => ({ ...p.plan, gross: p.gross, credit: p.credit, net: p.net, note: p.note }));
  getDb().prepare("INSERT INTO quotes (token, ws, client_id, message, plans, subsidy, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'sent', ?)").run(token, ws, clientId, message, JSON.stringify(plans), JSON.stringify(priced.subsidy), now());
  addActivity(clientId, 'quote', `Sent a quote with ${plans.length} plan${plans.length === 1 ? '' : 's'}`);
  if (c.stage === 'lead') setStage(ws, clientId, 'quoted', 'Quote sent, moved to Quoted');
  if (!silent) addTask(clientId, 'Follow up on the quote', day(2));
  return { token };
}

/** The public, branded quote page: no workspace needed, just the unguessable token. */
export function publicQuote(token: string, markViewed = true) {
  const db = getDb(); const q = db.prepare('SELECT * FROM quotes WHERE token = ?').get(token) as Row | undefined;
  if (!q) return null;
  if (markViewed && !q.viewed_at) { db.prepare("UPDATE quotes SET viewed_at = ?, status = CASE WHEN status = 'sent' THEN 'viewed' ELSE status END WHERE id = ?").run(now(), q.id); addActivity(Number(q.client_id), 'viewed', 'Opened the quote link'); }
  const c = db.prepare('SELECT name, members, zip FROM clients WHERE id = ?').get(q.client_id) as Row; const a = agent(String(q.ws));
  return { token, status: q.viewed_at || !markViewed ? q.status : 'viewed', created_at: q.created_at, message: q.message, plans: JSON.parse(String(q.plans)), subsidy: JSON.parse(String(q.subsidy)),
    client: { first: String(c.name).split(' ')[0], members: JSON.parse(String(c.members)).length, zip: c.zip }, agent: { name: a.name, agency: a.agency, phone: a.phone, email: a.email, npn: a.npn, color: a.color },
    chosen: q.chosen ? JSON.parse(String(q.chosen)) : null, signed_at: q.signed_at };
}

export function acceptQuote(token: string, planIds: string[], signature: string, silent = false) {
  const db = getDb(); const q = db.prepare('SELECT * FROM quotes WHERE token = ?').get(token) as Row | undefined;
  if (!q) return null;
  if (q.signed_at) throw Object.assign(new Error('This quote was already signed.'), { status: 409 });
  const plans = JSON.parse(String(q.plans)) as { id: string; line: string; carrier: string; name: string }[];
  const chosen = plans.filter((p) => planIds.includes(p.id));
  const lines = new Set(chosen.map((p) => p.line));
  if (!chosen.length || lines.size !== chosen.length) throw Object.assign(new Error('Choose one plan per coverage type.'), { status: 422 });
  db.prepare("UPDATE quotes SET chosen = ?, signature = ?, signed_at = ?, status = 'accepted', viewed_at = COALESCE(viewed_at, ?) WHERE id = ?").run(JSON.stringify(chosen.map((p) => p.id)), signature, now(), now(), q.id);
  const clientId = Number(q.client_id);
  addActivity(clientId, 'signed', `${signature} e-signed and chose ${chosen.map((p) => p.name).join(', ')}`);
  setStage(String(q.ws), clientId, 'enrolling', 'Client signed, moved to Enrolling');
  for (const p of chosen) addTask(clientId, `Submit ${planById(p.id)?.name ?? p.name} application to ${p.carrier}`, day(silent ? -1 : 1));
  return publicQuote(token, false);
}

export function toggleTask(ws: string, id: number, done: boolean) {
  const t = getDb().prepare('SELECT t.* FROM tasks t JOIN clients c ON c.id = t.client_id WHERE t.id = ? AND c.ws = ?').get(id, ws) as Row | undefined;
  if (!t) return null;
  getDb().prepare('UPDATE tasks SET done = ? WHERE id = ?').run(done ? 1 : 0, id);
  if (done) addActivity(Number(t.client_id), 'task', `Done: ${t.title}`);
  return { ...t, done: done ? 1 : 0 };
}
