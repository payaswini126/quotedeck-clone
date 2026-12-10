import { useEffect, useState } from 'react';
import { api, usd, type Subsidy } from '../api';

interface PricedRow { id: string; name: string; carrier: string; metal?: string; network?: string; gross: number; credit: number; net: number; deductible?: number }

/** Live subsidy + premium calculator: the same rating engine the agent workspace uses. */
export function Calculator() {
  const [zip, setZip] = useState('78701');
  const [age, setAge] = useState(27);
  const [kids, setKids] = useState(0);
  const [spouse, setSpouse] = useState(false);
  const [income, setIncome] = useState(31000);
  const [res, setRes] = useState<{ subsidy: Subsidy; plans: PricedRow[] } | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!/^\d{5}$/.test(zip)) { setErr('Enter a 5-digit ZIP code.'); return; }
    const members = [{ rel: 'self', age, tobacco: false }, ...(spouse ? [{ rel: 'spouse', age, tobacco: false }] : []), ...Array.from({ length: kids }, (_, i) => ({ rel: 'child', age: 4 + i * 3, tobacco: false }))];
    const h = setTimeout(() => {
      api<{ subsidy: Subsidy; plans: PricedRow[] }>('/api/price', { json: { zip, income, members, lines: ['medical'] } })
        .then((r) => { setRes(r); setErr(''); }).catch((e: Error) => setErr(e.message));
    }, 180);
    return () => clearTimeout(h);
  }, [zip, age, kids, spouse, income]);
  const best = res ? (['Bronze', 'Silver', 'Gold', 'Platinum'] as const).map((m) => res.plans.filter((p) => p.metal === m).sort((a, b) => a.net - b.net)[0]).filter(Boolean) : [];
  const s = res?.subsidy;
  return (
    <div className="calc">
      <form className="calc__form" onSubmit={(e) => e.preventDefault()} aria-label="Household details">
        <label>ZIP code<input inputMode="numeric" maxLength={5} value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, ''))} /></label>
        <label>Your age <output>{age}</output><input type="range" min={18} max={64} value={age} onChange={(e) => setAge(Number(e.target.value))} /></label>
        <label>Household income <output>{usd(income)}</output><input type="range" min={10000} max={200000} step={1000} value={income} onChange={(e) => setIncome(Number(e.target.value))} /></label>
        <div className="calc__row">
          <label className="check"><input type="checkbox" checked={spouse} onChange={(e) => setSpouse(e.target.checked)} /> Spouse</label>
          <label>Children<select value={kids} onChange={(e) => setKids(Number(e.target.value))}>{[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        </div>
      </form>
      <div className="calc__out" aria-live="polite">
        {err && <p className="err">{err}</p>}
        {s && !err && (
          <>
            <div className="calc__sub">
              <div><span className="hud">Income vs poverty line</span><b>{s.fplPct}% FPL</b></div>
              <div><span className="hud">You'd pay at most</span><b>{s.applicablePct === null ? 'No cap' : `${s.applicablePct}% of income`}</b></div>
              <div className="calc__credit"><span className="hud">Monthly tax credit</span><b>{usd(s.credit)}</b></div>
            </div>
            <ul className="calc__plans">
              {best.map((p) => (
                <li key={p.id} className={`metal metal--${p.metal?.toLowerCase()}`}>
                  <span className="hud">{p.metal} · {p.network}</span>
                  <strong>{usd(p.net)}<small>/mo</small></strong>
                  <span className="calc__was">{p.credit > 0 ? `${usd(p.gross)} before credit` : 'no credit applied'}</span>
                  <span className="calc__name">{p.name}</span>
                </li>
              ))}
            </ul>
            <p className="fine">Benchmark (second-lowest silver): {usd(s.benchmark, true)}/mo. Rates and carriers are synthetic; the subsidy maths follows the 2026 IRS table.</p>
          </>
        )}
      </div>
    </div>
  );
}
