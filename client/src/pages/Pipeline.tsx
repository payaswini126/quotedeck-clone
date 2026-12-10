import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, dueLabel, lineLabel, STAGES, usd, type Card, type Line, type Member, type Pipeline, type Stage } from '../api';
import { LinesPicker, MembersEditor } from '../components/Household';
import { withViewTransition } from '../motion';

const STATUS: Record<string, string> = { sent: 'Link sent', viewed: 'Viewed', accepted: 'Signed' };

export function PipelinePage() {
  const [data, setData] = useState<Pipeline | null>(null);
  const [err, setErr] = useState('');
  const [adding, setAdding] = useState(false);
  const [dragId, setDragId] = useState<number | null>(null);
  const load = () => api<Pipeline>('/api/pipeline').then((d) => withViewTransition(() => setData(d))).catch((e: Error) => setErr(e.message));
  useEffect(() => { document.title = 'Pipeline · Coverly'; load(); }, []);
  const move = async (id: number, stage: Stage) => {
    try { await api(`/api/clients/${id}/stage`, { json: { stage } }); await load(); } catch (e) { setErr((e as Error).message); }
  };
  if (!data) return <main id="main" className="app"><p className="hud">{err || 'Loading your book of business…'}</p></main>;
  const k = data.kpis;
  return (
    <main id="main" className="app">
      <header className="app__head">
        <div>
          <p className="hud">{data.agent.agency} · NPN {data.agent.npn}</p>
          <h1 className="h2">Good day, <span className="serif">{data.agent.name.split(' ')[0]}.</span></h1>
        </div>
        <button className="btn btn--ink" onClick={() => setAdding(true)}>+ Add a client</button>
      </header>
      {err && <p className="err" role="alert">{err}</p>}
      <section className="kpirow" aria-label="Book of business">
        {[
          { l: 'Premium in force', v: usd(k.inForce), c: 'lime' }, { l: 'Open pipeline', v: usd(k.pipeline), c: 'peri' },
          { l: 'Est. commission / mo', v: usd(k.commission), c: 'pink' }, { l: 'Open deals', v: String(k.open), c: 'yellow' },
          { l: 'Tasks due', v: String(k.dueToday), c: 'white' }, { l: 'Win rate', v: `${k.winRate}%`, c: 'white' },
        ].map((x) => <div key={x.l} className={`kpibox tile--${x.c}`}><span className="hud">{x.l}</span><b key={x.v} className="pop">{x.v}</b></div>)}
      </section>
      <section className="board" aria-label="Pipeline stages">
        {STAGES.map((s) => {
          const cards = data.clients.filter((c) => c.stage === s.id);
          return (
            <div key={s.id} className={`col col--${s.id}`} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragId) move(dragId, s.id); setDragId(null); }}>
              <h2 className="col__h"><span>{s.label}</span><span className="col__n">{cards.length}</span></h2>
              {cards.map((c) => <ClientCard key={c.id} c={c} onMove={move} onDrag={setDragId} />)}
              {!cards.length && <p className="col__empty">Drop a client here</p>}
            </div>
          );
        })}
      </section>
      {adding && <AddClient onClose={() => setAdding(false)} />}
    </main>
  );
}

function ClientCard({ c, onMove, onDrag }: { c: Card; onMove: (id: number, s: Stage) => void; onDrag: (id: number) => void }) {
  return (
    <article className="ccard" draggable onDragStart={() => onDrag(c.id)} style={{ viewTransitionName: `client-${c.id}` }}>
      <Link to={`/app/clients/${c.id}`} className="ccard__name">{c.name}</Link>
      <p className="ccard__meta">{c.members} {c.members === 1 ? 'person' : 'people'} · ZIP {c.zip} · {c.source}</p>
      <p className="ccard__lines">{c.lines.map((l: Line) => <span key={l} className="tag">{lineLabel(l)}</span>)}</p>
      {c.premium > 0 && <p className="ccard__prem"><b>{usd(c.premium)}</b>/mo premium</p>}
      {c.quote && <p className={`ccard__q q--${c.quote.status}`}>{STATUS[c.quote.status] ?? c.quote.status}</p>}
      {c.next && <p className="ccard__task">{dueLabel(c.next.due)}: {c.next.title}</p>}
      <label className="ccard__stage"><span className="sr-only">Stage for {c.name}</span>
        <select value={c.stage} onChange={(e) => onMove(c.id, e.target.value as Stage)}>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
      </label>
    </article>
  );
}

function AddClient({ onClose }: { onClose: () => void }) {
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', zip: '', income: 45000, source: 'Website', notes: '' });
  const [members, setMembers] = useState<Member[]>([{ rel: 'self', age: 30, tobacco: false }]);
  const [lines, setLines] = useState<Line[]>(['medical', 'dental']);
  const [err, setErr] = useState('');
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    try { const r = await api<{ id: number }>('/api/clients', { json: { ...f, members, lines } }); nav(`/app/clients/${r.id}`); }
    catch (x) { setErr((x as Error).message); }
  };
  const field = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: k === 'income' ? Number(e.target.value) || 0 : e.target.value }) });
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal__card" onSubmit={submit}>
        <h2 id="add-title" className="h3">New client intake</h2>
        <div className="grid2">
          <label>Full name<input required autoFocus {...field('name')} /></label>
          <label>Email<input required type="email" {...field('email')} /></label>
          <label>Phone<input {...field('phone')} /></label>
          <label>ZIP code<input required inputMode="numeric" pattern="\d{5}" maxLength={5} {...field('zip')} /></label>
          <label>Household income (yearly)<input type="number" min={0} step={1000} {...field('income')} /></label>
          <label>Lead source<select {...field('source')}>{['Website', 'Referral', 'Facebook', 'Cold call', 'Walk-in'].map((s) => <option key={s}>{s}</option>)}</select></label>
        </div>
        <MembersEditor members={members} onChange={setMembers} />
        <LinesPicker lines={lines} onChange={setLines} />
        <label>Notes<textarea rows={2} {...field('notes')} /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="modal__actions"><button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button><button className="btn btn--ink">Save and price</button></div>
      </form>
    </div>
  );
}
