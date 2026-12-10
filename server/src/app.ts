import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { getDb } from './db.js';
import { PLANS } from './catalog.js';
import { priceAll } from './rating.js';
import { STAGES, acceptQuote, addTask, clientDetail, createClient, createQuote, ensureWorkspace, pipeline, publicQuote, setStage, toggleTask, updateClient } from './core.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '50kb' }));

/** Each browser gets its own seeded agent workspace (x-workspace header). */
const ws = (req: Request) => { const h = String(req.header('x-workspace') ?? ''); return /^[a-z0-9-]{6,48}$/i.test(h) ? h.toLowerCase() : 'public'; };
const wrap = (fn: (req: Request, res: Response) => unknown) => (req: Request, res: Response, next: NextFunction) => { try { getDb(); ensureWorkspace(ws(req)); fn(req, res); } catch (e) { next(e); } };
const bad = (res: Response, err: z.ZodError) => res.status(400).json({ error: err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ') });

const Member = z.object({ rel: z.enum(['self', 'spouse', 'child']), age: z.number().int().min(0).max(110), tobacco: z.boolean() });
const Lines = z.array(z.enum(['medical', 'medicare', 'dental', 'vision', 'life'])).min(1).max(5);
const ClientIn = z.object({
  name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(120), phone: z.string().trim().max(30).default(''),
  zip: z.string().regex(/^\d{5}$/, 'must be a 5-digit ZIP code'), members: z.array(Member).min(1).max(10).refine((m) => m.filter((x) => x.rel === 'self').length === 1, 'needs exactly one primary applicant'),
  income: z.number().min(0).max(10_000_000), life_amount: z.number().min(0).max(5_000_000).default(250000), lines: Lines,
  source: z.string().max(40).default('Website'), notes: z.string().max(1000).default(''),
});

app.get('/api/health', wrap((_req, res) => {
  const n = getDb().prepare('SELECT COUNT(*) n FROM quotes').get() as { n: number };
  res.json({ ok: true, service: 'coverly-api', storage: 'sqlite', plansInCatalog: PLANS.length, quotes: Number(n.n), time: new Date().toISOString() });
}));
app.get('/api/plans', (_req, res) => res.json({ plans: PLANS }));
app.get('/api/pipeline', wrap((req, res) => res.json(pipeline(ws(req)))));

app.post('/api/clients', wrap((req, res) => {
  const p = ClientIn.safeParse(req.body); if (!p.success) return bad(res, p.error);
  res.status(201).json({ id: createClient(ws(req), p.data) });
}));
app.get('/api/clients/:id', wrap((req, res) => {
  const d = clientDetail(ws(req), Number(req.params.id)); if (!d) return res.status(404).json({ error: 'Client not found' });
  res.json(d);
}));
app.patch('/api/clients/:id', wrap((req, res) => {
  const p = ClientIn.partial().safeParse(req.body); if (!p.success) return bad(res, p.error);
  const c = updateClient(ws(req), Number(req.params.id), p.data); if (!c) return res.status(404).json({ error: 'Client not found' });
  res.json(clientDetail(ws(req), Number(req.params.id)));
}));
app.post('/api/clients/:id/stage', wrap((req, res) => {
  const p = z.object({ stage: z.enum(STAGES) }).safeParse(req.body); if (!p.success) return bad(res, p.error);
  const c = setStage(ws(req), Number(req.params.id), p.data.stage); if (!c) return res.status(404).json({ error: 'Client not found' });
  res.json({ ok: true, stage: c.stage });
}));
app.post('/api/clients/:id/tasks', wrap((req, res) => {
  const p = z.object({ title: z.string().trim().min(2).max(120), due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).safeParse(req.body); if (!p.success) return bad(res, p.error);
  if (!clientDetail(ws(req), Number(req.params.id))) return res.status(404).json({ error: 'Client not found' });
  res.status(201).json({ id: addTask(Number(req.params.id), p.data.title, p.data.due) });
}));
app.patch('/api/tasks/:id', wrap((req, res) => {
  const p = z.object({ done: z.boolean() }).safeParse(req.body); if (!p.success) return bad(res, p.error);
  const t = toggleTask(ws(req), Number(req.params.id), p.data.done); if (!t) return res.status(404).json({ error: 'Task not found' });
  res.json({ task: t });
}));

/** Price a household without saving anything (used by the landing-page calculator). */
app.post('/api/price', (req, res) => {
  const p = z.object({ zip: z.string().regex(/^\d{5}$/), members: z.array(Member).min(1).max(10), income: z.number().min(0).max(10_000_000), lines: Lines, life_amount: z.number().min(0).max(5_000_000).optional() }).safeParse(req.body);
  if (!p.success) return bad(res, p.error);
  const r = priceAll({ ...p.data, lifeAmount: p.data.life_amount }, p.data.lines);
  res.json({ subsidy: r.subsidy, plans: r.plans.map((x) => ({ id: x.plan.id, line: x.plan.line, name: x.plan.name, carrier: x.plan.carrier, metal: x.plan.metal, network: x.plan.network, gross: x.gross, credit: x.credit, net: x.net, deductible: x.plan.deductible, oopMax: x.plan.oopMax })) });
});

app.post('/api/quotes', wrap((req, res) => {
  const p = z.object({ clientId: z.number().int(), planIds: z.array(z.string().max(40)).min(1).max(12), message: z.string().max(600).default('') }).safeParse(req.body);
  if (!p.success) return bad(res, p.error);
  if (!clientDetail(ws(req), p.data.clientId)) return res.status(404).json({ error: 'Client not found' });
  res.status(201).json(createQuote(ws(req), p.data.clientId, p.data.planIds, p.data.message));
}));
app.get('/api/q/:token', (req, res, next) => {
  try { const q = publicQuote(req.params.token); if (!q) return res.status(404).json({ error: 'Quote not found' }); res.json(q); } catch (e) { next(e); }
});
app.post('/api/q/:token/accept', (req, res, next) => {
  try {
    const p = z.object({ planIds: z.array(z.string().max(40)).min(1).max(6), signature: z.string().trim().min(3).max(80), consent: z.literal(true) }).safeParse(req.body);
    if (!p.success) return bad(res, p.error);
    const q = acceptQuote(req.params.token, p.data.planIds, p.data.signature); if (!q) return res.status(404).json({ error: 'Quote not found' });
    res.json(q);
  } catch (e) { next(e); }
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  console.error(err); res.status(500).json({ error: 'Something went wrong' });
});

export default app;
