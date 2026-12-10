import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, dueLabel, LINES, lineLabel, STAGES, usd, when, type Detail, type Line, type Member, type Priced, type Stage } from '../api';
import { LinesPicker, MembersEditor } from '../components/Household';
import { withViewTransition } from '../motion';

type Sort = 'net' | 'deductible' | 'oop';

export function ClientPage() {
  const { id } = useParams();
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState('');
  const [missing, setMissing] = useState(false);
  const load = () => api<Detail>(`/api/clients/${id}`).then((x) => { withViewTransition(() => setD(x)); document.title = `${x.client.name} · Coverly`; }).catch((e: Error) => (e.message === 'Client not found' ? setMissing(true) : setErr(e.message)));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (missing) return <main id="main" className="app"><h1 className="h2">Client not found</h1><p>This client belongs to another workspace or was never created.</p><Link className="btn btn--ink" to="/app">Back to the pipeline</Link></main>;
  if (!d) return <main id="main" className="app"><p className="hud">{err || 'Loading client…'}</p></main>;
  const c = d.client;
  const setStage = async (stage: Stage) => { await api(`/api/clients/${c.id}/stage`, { json: { stage } }); load(); };
  return (
    <main id="main" className="app">
      <p className="crumbs"><Link to="/app">Pipeline</Link> <span aria-hidden="true">/</span> {c.name}</p>
      <header className="app__head">
        <div>
          <p className="hud">Client since {new Date(c.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {c.source}</p>
          <h1 className="h2">{c.name}</h1>
          <p className="muted">{c.email}{c.phone ? ` · ${c.phone}` : ''} · ZIP {c.zip}</p>
        </div>
        <label className="stagepick">Stage<select value={c.stage} onChange={(e) => setStage(e.target.value as Stage)}>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
      </header>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="cgrid">
        <div className="cgrid__main">
          <SubsidyBox d={d} />
          <QuoteBuilder d={d} onSent={load} />
          <Quotes d={d} />
        </div>
        <aside className="cgrid__side">
          <HouseholdCard d={d} onSaved={load} />
          <Tasks d={d} onChange={load} />
          <section className="panel"><h2 className="h3">Activity</h2>
            <ol className="timeline">{d.activity.map((a) => <li key={a.id} className={`tl tl--${a.kind}`}><span>{a.text}</span><time dateTime={a.at}>{when(a.at)}</time></li>)}</ol>
          </section>
        </aside>
      </div>
    </main>
  );
}

function SubsidyBox({ d }: { d: Detail }) {
  const s = d.pricing.subsidy; const size = d.client.members.length;
  if (!d.client.lines.includes('medical')) return null;
  return (
    <section className="panel subsidy" aria-label="Premium tax credit">
      <div><span className="hud">Household of {size}</span><b>{s.fplPct}% FPL</b></div>
      <div><span className="hud">Expected contribution</span><b>{s.expectedMonthly === null ? 'Above 400%' : `${usd(s.expectedMonthly)}/mo`}</b></div>
      <div><span className="hud">Benchmark silver</span><b>{usd(s.benchmark)}/mo</b></div>
      <div className="subsidy__credit"><span className="hud">Tax credit</span><b>{usd(s.credit)}/mo</b></div>
    </section>
  );
}

function QuoteBuilder({ d, onSent }: { d: Detail; onSent: () => void }) {
  const lines = LINES.filter((l) => d.client.lines.includes(l.id) && d.pricing.plans.some((p) => p.plan.line === l.id));
  const [tab, setTab] = useState<Line>(lines[0]?.id ?? 'medical');
  const [metal, setMetal] = useState('all');
  const [sort, setSort] = useState<Sort>('net');
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState(`Hi ${d.client.name.split(' ')[0]}, here are the plans I'd look at. Pick one of each and sign when you're ready.`);
  const [link, setLink] = useState('');
  const [err, setErr] = useState('');
  const rows = useMemo(() => {
    const key = (p: Priced) => (sort === 'net' ? p.net : sort === 'deductible' ? p.plan.deductible ?? 0 : p.plan.oopMax ?? 0);
    return d.pricing.plans.filter((p) => p.plan.line === tab && (metal === 'all' || p.plan.metal === metal)).sort((a, b) => key(a) - key(b));
  }, [d, tab, metal, sort]);
  const chosen = d.pricing.plans.filter((p) => picked.includes(p.plan.id));
  const toggle = (id: string) => setPicked((x) => (x.includes(id) ? x.filter((y) => y !== id) : x.length >= 12 ? x : [...x, id]));
  const send = async () => {
    setErr('');
    try { const r = await api<{ token: string }>('/api/quotes', { json: { clientId: d.client.id, planIds: picked, message } }); setLink(`${location.origin}/q/${r.token}`); setPicked([]); onSent(); }
    catch (e) { setErr((e as Error).message); }
  };
  if (!lines.length) return <section className="panel"><h2 className="h3">Quote builder</h2><p>No eligible plans for the selected lines. Edit the household to add cover.</p></section>;
  return (
    <section className="panel builder" aria-labelledby="qb">
      <div className="builder__head"><h2 id="qb" className="h3">Quote builder</h2><span className="hud">{picked.length} of 12 picked</span></div>
      <div className="tabs" role="tablist" aria-label="Line of cover">
        {lines.map((l) => <button key={l.id} role="tab" aria-selected={tab === l.id} className={`tab ${tab === l.id ? 'is-on' : ''}`} onClick={() => { setTab(l.id); setMetal('all'); }}><span aria-hidden="true">{l.e}</span> {l.label}</button>)}
      </div>
      <div className="filters">
        {tab === 'medical' && <label>Metal<select value={metal} onChange={(e) => setMetal(e.target.value)}>{['all', 'Bronze', 'Silver', 'Gold', 'Platinum'].map((m) => <option key={m} value={m}>{m === 'all' ? 'All metals' : m}</option>)}</select></label>}
        <label>Sort by<select value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="net">Monthly price</option><option value="deductible">Deductible</option><option value="oop">Out-of-pocket max</option></select></label>
      </div>
      <ul className="plans">
        {rows.map((p) => (
          <li key={p.plan.id} className={`plan ${picked.includes(p.plan.id) ? 'is-on' : ''}`} style={{ ['--pc' as string]: p.plan.color }}>
            <label className="plan__pick"><input type="checkbox" checked={picked.includes(p.plan.id)} onChange={() => toggle(p.plan.id)} /><span className="sr-only">Add {p.plan.name} to the quote</span></label>
            <div className="plan__body">
              <p className="hud">{p.plan.carrier}{p.plan.metal ? ` · ${p.plan.metal}` : ''}{p.plan.network ? ` · ${p.plan.network}` : ''}</p>
              <h3>{p.plan.name}</h3>
              <p className="plan__hl">{p.plan.highlights.join(' · ')}</p>
              <p className="plan__note">{p.note}</p>
            </div>
            <div className="plan__price">
              <b>{usd(p.net, true)}</b><span>/mo</span>
              {p.credit > 0 && <s>{usd(p.gross, true)}</s>}
              {p.plan.deductible !== undefined && <small>Deductible {usd(p.plan.deductible)}</small>}
              {p.plan.oopMax !== undefined && <small>OOP max {usd(p.plan.oopMax)}</small>}
            </div>
          </li>
        ))}
      </ul>
      {chosen.length > 0 && (
        <div className="compare" role="region" aria-label="Side-by-side comparison" tabIndex={0}>
          <table>
            <thead><tr><th scope="col">Plan</th><th scope="col">Line</th><th scope="col">Monthly</th><th scope="col">Deductible</th><th scope="col">OOP max</th></tr></thead>
            <tbody>{chosen.map((p) => <tr key={p.plan.id}><th scope="row">{p.plan.name}</th><td>{lineLabel(p.plan.line)}</td><td>{usd(p.net, true)}</td><td>{p.plan.deductible !== undefined ? usd(p.plan.deductible) : '—'}</td><td>{p.plan.oopMax !== undefined ? usd(p.plan.oopMax) : '—'}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      <label className="builder__msg">Message to the client<textarea rows={2} value={message} maxLength={600} onChange={(e) => setMessage(e.target.value)} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="builder__send">
        <button className="btn btn--ink" disabled={!picked.length} onClick={send}>Create quote link</button>
        {link && <p className="linkout" role="status">Link ready: <a href={link.replace(location.origin, '')} target="_blank" rel="noopener">{link}</a> <button className="btn btn--ghost btn--xs" onClick={() => navigator.clipboard?.writeText(link)}>Copy</button></p>}
      </div>
    </section>
  );
}

function Quotes({ d }: { d: Detail }) {
  if (!d.quotes.length) return null;
  const label: Record<string, string> = { sent: 'Sent, not opened', viewed: 'Opened by client', accepted: 'Signed' };
  return (
    <section className="panel"><h2 className="h3">Quote links</h2>
      <ul className="qlist">{d.quotes.map((q) => (
        <li key={q.token}><a href={`/q/${q.token}`} target="_blank" rel="noopener">/q/{q.token}</a><span className={`pill q--${q.status}`}>{label[q.status] ?? q.status}</span><time dateTime={q.created_at}>{when(q.created_at)}</time></li>
      ))}</ul>
    </section>
  );
}

function HouseholdCard({ d, onSaved }: { d: Detail; onSaved: () => void }) {
  const c = d.client;
  const [edit, setEdit] = useState(false);
  const [members, setMembers] = useState<Member[]>(c.members);
  const [lines, setLines] = useState<Line[]>(c.lines);
  const [income, setIncome] = useState(c.income);
  const [zip, setZip] = useState(c.zip);
  const [notes, setNotes] = useState(c.notes);
  const [err, setErr] = useState('');
  const save = async () => {
    setErr('');
    try { await api(`/api/clients/${c.id}`, { method: 'PATCH', json: { members, lines, income, zip, notes } }); setEdit(false); onSaved(); }
    catch (e) { setErr((e as Error).message); }
  };
  const rel = { self: 'Primary', spouse: 'Spouse', child: 'Child' } as const;
  return (
    <section className="panel"><div className="builder__head"><h2 className="h3">Household</h2>{!edit && <button className="btn btn--ghost btn--xs" onClick={() => setEdit(true)}>Edit</button>}</div>
      {!edit ? (
        <>
          <ul className="hh">{c.members.map((m, i) => <li key={i}><span>{rel[m.rel]}</span><b>{m.age}</b>{m.tobacco && <span className="tag">tobacco</span>}</li>)}</ul>
          <p className="muted">Income {usd(c.income)} a year · {c.lines.map(lineLabel).join(', ')}</p>
          {c.notes && <p className="note">{c.notes}</p>}
        </>
      ) : (
        <div className="hhedit">
          <MembersEditor members={members} onChange={setMembers} />
          <label>ZIP code<input value={zip} maxLength={5} inputMode="numeric" onChange={(e) => setZip(e.target.value.replace(/\D/g, ''))} /></label>
          <label>Household income<input type="number" min={0} step={1000} value={income} onChange={(e) => setIncome(Number(e.target.value) || 0)} /></label>
          <LinesPicker lines={lines} onChange={setLines} />
          <label>Notes<textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="modal__actions"><button className="btn btn--ghost btn--xs" onClick={() => setEdit(false)}>Cancel</button><button className="btn btn--ink btn--xs" onClick={save}>Save and re-price</button></div>
        </div>
      )}
    </section>
  );
}

function Tasks({ d, onChange }: { d: Detail; onChange: () => void }) {
  const [title, setTitle] = useState('');
  const toggle = async (id: number, done: boolean) => { await api(`/api/tasks/${id}`, { method: 'PATCH', json: { done } }); onChange(); };
  const add = async () => { if (title.trim().length < 2) return; await api(`/api/clients/${d.client.id}/tasks`, { json: { title, due: new Date(Date.now() + 86400000).toISOString().slice(0, 10) } }); setTitle(''); onChange(); };
  return (
    <section className="panel"><h2 className="h3">Tasks</h2>
      <ul className="tasks">{d.tasks.map((t) => (
        <li key={t.id} className={t.done ? 'is-done' : ''}><label className="check"><input type="checkbox" checked={!!t.done} onChange={(e) => toggle(t.id, e.target.checked)} /> {t.title}</label><span className="hud">{t.done ? 'Done' : dueLabel(t.due)}</span></li>
      ))}</ul>
      <form className="taskadd" onSubmit={(e) => { e.preventDefault(); add(); }}><label className="sr-only" htmlFor="newtask">New task</label><input id="newtask" placeholder="Add a task for tomorrow" value={title} onChange={(e) => setTitle(e.target.value)} /><button className="btn btn--ghost btn--xs">Add</button></form>
    </section>
  );
}
