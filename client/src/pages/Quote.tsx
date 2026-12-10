import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, LINES, usd, type PublicQuote, type QPlan } from '../api';
import { Reveal } from '../motion';

/** The client-facing, agent-branded quote page. No login: the unguessable token is the key. */
export function QuotePage() {
  const { token } = useParams();
  const [q, setQ] = useState<PublicQuote | null>(null);
  const [missing, setMissing] = useState(false);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [sig, setSig] = useState('');
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m);
    api<PublicQuote>(`/api/q/${token}`).then((x) => {
      setQ(x); document.title = `Your quote from ${x.agent.name} · Coverly`;
      const first: Record<string, string> = {};
      for (const p of x.plans) if (!first[p.line]) first[p.line] = p.id;
      setPick(x.chosen ? Object.fromEntries(x.plans.filter((p) => x.chosen!.includes(p.id)).map((p) => [p.line, p.id])) : first);
    }).catch(() => setMissing(true));
    return () => { m.remove(); };
  }, [token]);
  if (missing) return (
    <main id="main" className="notfound"><p className="hud">404 · QUOTE NOT FOUND</p><h1 className="h2">This quote link <span className="serif">doesn't exist.</span></h1><p>Check the link your agent sent, or ask them for a new one.</p><Link to="/" className="btn btn--ink">Go to Coverly</Link></main>
  );
  if (!q) return <main id="main" className="qpage"><p className="hud">Loading your quote…</p></main>;
  const signed = !!q.signed_at;
  const groups = LINES.map((l) => ({ ...l, plans: q.plans.filter((p) => p.line === l.id) })).filter((g) => g.plans.length);
  const chosen = Object.values(pick).map((id) => q.plans.find((p) => p.id === id)).filter(Boolean) as QPlan[];
  const total = chosen.reduce((s, p) => s + p.net, 0);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api<PublicQuote>(`/api/q/${token}/accept`, { json: { planIds: chosen.map((p) => p.id), signature: sig, consent } }); setQ(r); }
    catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <main id="main" className="qpage" style={{ ['--agent' as string]: q.agent.color }}>
      <header className="qhead">
        <div className="qhead__mark" aria-hidden="true">{q.agent.name.split(' ').map((w) => w[0]).join('')}</div>
        <div><p className="qhead__agency">{q.agent.agency}</p><p className="muted">{q.agent.name} · Licensed agent, NPN {q.agent.npn}</p></div>
        <a className="btn btn--ghost btn--xs qhead__call" href={`tel:${q.agent.phone.replace(/[^\d+]/g, '')}`}>Call {q.agent.phone}</a>
      </header>
      <Reveal><h1 className="h2">Hi {q.client.first}, <span className="serif">here are your options.</span></h1></Reveal>
      {q.message && <Reveal delay={80}><blockquote className="qmsg">“{q.message}” <cite>— {q.agent.name.split(' ')[0]}</cite></blockquote></Reveal>}
      {q.subsidy.credit > 0 && q.plans.some((p) => p.line === 'medical') && (
        <p className="qcredit">You qualify for a premium tax credit of <b>{usd(q.subsidy.credit, true)} a month</b> (household income at {q.subsidy.fplPct}% of the federal poverty line). Health prices below already include it.</p>
      )}
      <form onSubmit={submit}>
        {groups.map((g) => (
          <fieldset key={g.id} className="qgroup" disabled={signed}>
            <legend className="h3"><span aria-hidden="true">{g.e}</span> {g.label}</legend>
            <div className="qplans">
              {g.plans.map((p) => (
                <label key={p.id} className={`qplan ${pick[g.id] === p.id ? 'is-on' : ''}`} style={{ ['--pc' as string]: p.color }}>
                  <input type="radio" name={g.id} checked={pick[g.id] === p.id} onChange={() => setPick({ ...pick, [g.id]: p.id })} />
                  <span className="hud">{p.carrier}{p.metal ? ` · ${p.metal}` : ''}{p.network ? ` · ${p.network}` : ''}</span>
                  <span className="qplan__name">{p.name}</span>
                  <span className="qplan__price">{usd(p.net, true)}<small>/mo</small>{p.credit > 0 && <s>{usd(p.gross, true)}</s>}</span>
                  <span className="qplan__hl">{p.highlights.join(' · ')}</span>
                  {p.deductible !== undefined && <span className="qplan__ded">Deductible {usd(p.deductible)}{p.oopMax !== undefined ? ` · Max out of pocket ${usd(p.oopMax)}` : ''}</span>}
                </label>
              ))}
              {!signed && <label className="qplan qplan--skip"><input type="radio" name={g.id} checked={!pick[g.id]} onChange={() => { const n = { ...pick }; delete n[g.id]; setPick(n); }} /><span className="qplan__name">Skip {g.label.toLowerCase()} for now</span></label>}
            </div>
          </fieldset>
        ))}
        <div className="qtotal" aria-live="polite"><span className="hud">Your monthly total</span><b>{usd(total, true)}</b><span className="muted">{chosen.length} plan{chosen.length === 1 ? '' : 's'} selected</span></div>
        {signed ? (
          <div className="qdone" role="status"><h2 className="h3">Signed ✓</h2><p>Thanks, {q.client.first}. You chose {chosen.map((p) => p.name).join(', ')}. {q.agent.name.split(' ')[0]} will submit the applications and confirm your start date.</p></div>
        ) : (
          <div className="qsign">
            <label>Type your full name to e-sign<input required minLength={3} value={sig} onChange={(e) => setSig(e.target.value)} autoComplete="name" /></label>
            <label className="check"><input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I authorise {q.agent.name} to submit applications for the plans above on my behalf.</label>
            {err && <p className="err" role="alert">{err}</p>}
            <button className="btn btn--agent" disabled={busy || !chosen.length || !consent || sig.trim().length < 3}>Sign and request enrollment</button>
          </div>
        )}
      </form>
      <p className="fine qfine">Demo quote on Coverly, an educational clone. Carriers, plans and prices are synthetic and nothing is submitted to a real insurer.</p>
    </main>
  );
}
