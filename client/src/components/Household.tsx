import { LINES, type Line, type Member } from '../api';

export function MembersEditor({ members, onChange }: { members: Member[]; onChange: (m: Member[]) => void }) {
  const set = (i: number, patch: Partial<Member>) => onChange(members.map((m, k) => (k === i ? { ...m, ...patch } : m)));
  const relLabel = { self: 'Primary', spouse: 'Spouse', child: 'Child' } as const;
  return (
    <fieldset className="members">
      <legend>Household</legend>
      {members.map((m, i) => (
        <div className="member" key={i}>
          <span className="member__rel">{relLabel[m.rel]}</span>
          <label>Age<input type="number" min={0} max={110} value={m.age} onChange={(e) => set(i, { age: Math.max(0, Math.min(110, Number(e.target.value) || 0)) })} /></label>
          <label className="check"><input type="checkbox" checked={m.tobacco} onChange={(e) => set(i, { tobacco: e.target.checked })} /> Tobacco</label>
          {m.rel !== 'self' && <button type="button" className="btn btn--ghost btn--xs" onClick={() => onChange(members.filter((_, k) => k !== i))} aria-label={`Remove ${relLabel[m.rel].toLowerCase()} aged ${m.age}`}>Remove</button>}
        </div>
      ))}
      <div className="members__add">
        {!members.some((m) => m.rel === 'spouse') && <button type="button" className="btn btn--ghost btn--xs" onClick={() => onChange([...members, { rel: 'spouse', age: 35, tobacco: false }])}>+ Spouse</button>}
        <button type="button" className="btn btn--ghost btn--xs" onClick={() => onChange([...members, { rel: 'child', age: 8, tobacco: false }])} disabled={members.length >= 10}>+ Child</button>
      </div>
    </fieldset>
  );
}

export function LinesPicker({ lines, onChange }: { lines: Line[]; onChange: (l: Line[]) => void }) {
  return (
    <fieldset className="lines">
      <legend>Cover to quote</legend>
      {LINES.map((l) => (
        <label key={l.id} className={`chip ${lines.includes(l.id) ? 'is-on' : ''}`}>
          <input type="checkbox" className="sr-only" checked={lines.includes(l.id)} onChange={(e) => onChange(e.target.checked ? [...lines, l.id] : lines.filter((x) => x !== l.id))} />
          <span aria-hidden="true">{l.e}</span> {l.label}
        </label>
      ))}
    </fieldset>
  );
}
