import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { ageFactor, applicablePct, fpl, medicalPremium, subsidy } from '../src/rating.js';
import { planById } from '../src/catalog.js';

const W = { 'x-workspace': 'test-ws-coverly' };

describe('rating', () => {
  it('uses the CMS default age curve and charges at most three children', () => {
    expect(ageFactor(21)).toBe(1);
    expect(ageFactor(64)).toBe(3);
    expect(ageFactor(5)).toBe(0.765);
    const plan = planById('jh-silver')!;
    const kids = (n: number) => Array.from({ length: n }, (_, i) => ({ rel: 'child' as const, age: 4 + i, tobacco: false }));
    const four = medicalPremium(plan, { zip: '20001', income: 0, members: [{ rel: 'self', age: 40, tobacco: false }, ...kids(4)] });
    const three = medicalPremium(plan, { zip: '20001', income: 0, members: [{ rel: 'self', age: 40, tobacco: false }, ...kids(3).map((k) => ({ ...k, age: k.age + 1 }))] });
    expect(four.charged).toBe(4);
    expect(four.premium).toBeCloseTo(three.premium, 2);
  });
  it('follows the 2026 applicable percentage table and the 400% FPL limit', () => {
    expect(fpl(1)).toBe(15650);
    expect(fpl(4)).toBe(32150);
    expect(applicablePct(120)).toBe(2.1);
    expect(applicablePct(175)).toBeCloseTo(5.395, 3);
    expect(applicablePct(350)).toBe(9.96);
    expect(applicablePct(401)).toBeNull();
    const s = subsidy({ zip: '78701', income: 31000, members: [{ rel: 'self', age: 27, tobacco: false }] });
    expect(s.fplPct).toBe(198);
    expect(s.credit).toBeGreaterThan(0);
    expect(subsidy({ zip: '60601', income: 140000, members: [{ rel: 'self', age: 58, tobacco: false }] }).credit).toBe(0);
  });
});

describe('agent flow', () => {
  it('seeds a pipeline', async () => {
    const r = await request(app).get('/api/pipeline').set(W);
    expect(r.body.clients.length).toBe(6);
    expect(r.body.kpis.inForce).toBeGreaterThan(0);
  });
  it('adds a lead, quotes it, and the client signs on the public link', async () => {
    const add = await request(app).post('/api/clients').set(W).send({ name: 'Ana Lopez', email: 'ana@example.com', zip: '30301', income: 45000, lines: ['medical', 'dental'], members: [{ rel: 'self', age: 30, tobacco: false }, { rel: 'child', age: 6, tobacco: false }] });
    expect(add.status).toBe(201);
    const d = await request(app).get(`/api/clients/${add.body.id}`).set(W);
    const med = d.body.pricing.plans.filter((p: { plan: { line: string } }) => p.plan.line === 'medical');
    expect(med.length).toBeGreaterThan(5);
    expect(med[0].credit).toBeGreaterThan(0);
    const ids = [med[0].plan.id, med[1].plan.id, d.body.pricing.plans.find((p: { plan: { line: string } }) => p.plan.line === 'dental').plan.id];
    const q = await request(app).post('/api/quotes').set(W).send({ clientId: add.body.id, planIds: ids, message: 'Hi Ana' });
    expect(q.status).toBe(201);
    const pub = await request(app).get(`/api/q/${q.body.token}`);
    expect(pub.body.agent.name).toBe('Rosa Delgado');
    expect(pub.body.client.first).toBe('Ana');
    const two = await request(app).post(`/api/q/${q.body.token}/accept`).send({ planIds: [ids[0], ids[1]], signature: 'Ana Lopez', consent: true });
    expect(two.status).toBe(422);
    const ok = await request(app).post(`/api/q/${q.body.token}/accept`).send({ planIds: [ids[0], ids[2]], signature: 'Ana Lopez', consent: true });
    expect(ok.status).toBe(200);
    const again = await request(app).post(`/api/q/${q.body.token}/accept`).send({ planIds: [ids[0]], signature: 'Ana Lopez', consent: true });
    expect(again.status).toBe(409);
    const after = await request(app).get(`/api/clients/${add.body.id}`).set(W);
    expect(after.body.client.stage).toBe('enrolling');
    expect(after.body.tasks.some((t: { title: string }) => t.title.startsWith('Submit'))).toBe(true);
  });
  it('validates input and hides other workspaces', async () => {
    const bad = await request(app).post('/api/clients').set(W).send({ name: 'X', email: 'nope', zip: '1', income: 1, lines: [], members: [] });
    expect(bad.status).toBe(400);
    const p = await request(app).get('/api/pipeline').set(W);
    expect((await request(app).get(`/api/clients/${p.body.clients[0].id}`).set({ 'x-workspace': 'another-ws-1' })).status).toBe(404);
  });
});
