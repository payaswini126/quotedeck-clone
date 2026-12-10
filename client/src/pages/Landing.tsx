import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeroDeck, type DeckStats } from '../components/HeroDeck';
import { Calculator } from '../components/Calculator';
import { Footer } from '../components/Footer';
import { CountUp, Marquee, Reveal, TextEffect, Tilt, useMagnetic } from '../motion';

const ITEMS = ['ACA Marketplace', 'Premium tax credits', 'Medicare Supplement', 'Dental + vision', 'Term life', 'One quote link', 'E-signature', 'Kanban pipeline', 'Follow-up tasks', 'Commission estimate'];

export function Landing() {
  const [hud, setHud] = useState<DeckStats>({ top: '', price: 0, dealt: 0, x: 0, y: 0 });
  const onStats = useCallback((s: DeckStats) => setHud(s), []);
  const cta = useMagnetic<HTMLAnchorElement>(0.25);
  useEffect(() => { document.title = 'Coverly: Insurance Quoting CRM for Agents (QuoteDeck Clone)'; }, []);
  return (
    <main id="main">
      <section className="hero" aria-labelledby="hero-title">
        <HeroDeck onStats={onStats} />
        <div className="hero__hud hud" aria-hidden="true">
          <span>CURSOR {hud.x}, {hud.y}</span><span>2026 EDITION · CLONE NO.21</span><span>TOP CARD: {hud.top.toUpperCase()} · ${hud.price}/MO · DEALT {hud.dealt}</span>
        </div>
        <div className="hero__copy">
          <div className="hero__card">
            <p className="hud">For independent health &amp; life agents</p>
            <h1 id="hero-title" className="hero__title"><TextEffect text="Every plan." /> <TextEffect text="One link." delay={0.2} /> <span className="serif">Signed.</span></h1>
            <p className="hero__sub">Coverly prices health, Medicare, dental, vision and term life for a whole household, applies the premium tax credit, and sends your client one branded link where they compare, choose and e-sign.</p>
            <div className="hero__ctas">
              <Link ref={cta} to="/app" className="btn btn--ink">Open the agency <span aria-hidden="true">↗</span></Link>
              <a href="#price" className="btn btn--lime">Try the calculator</a>
            </div>
            <ol className="hero__dirs hud" aria-label="How to play with the hero"><li>1. Move to fan the deck</li><li>2. Drag a card to deal</li><li>3. Scroll to spread</li></ol>
          </div>
        </div>
        <span className="sticker sticker--a" aria-hidden="true">$379 → $162/mo 💸</span>
        <span className="sticker sticker--b" aria-hidden="true">signed in 2 min ✍️</span>
        <a href="#why" className="scrollcue hud">Scroll to continue <span aria-hidden="true">↓</span></a>
      </section>
      <Marquee items={ITEMS} className="marquee--lime" />

      <section className="section story" id="why">
        <Reveal><p className="hud">01 · Why</p></Reveal>
        <Reveal delay={80}><h2 className="h2"><span className="big">24.3M</span> people picked a Marketplace plan for 2025. Most of them <span className="serif">compared</span> on price.</h2></Reveal>
        <Reveal delay={160}><p className="lede">That figure is from CMS's 2025 Open Enrollment report. The price a family actually pays depends on everyone's age, the ZIP code, tobacco use and income against the poverty line. Agents still rebuild that in spreadsheets and paste screenshots into emails. Coverly does the rating once and turns it into one link the client can act on.</p></Reveal>
        <div className="kpis">
          {[{ n: 5, l: 'lines of cover in one quote', c: 'lime' }, { n: 18, l: 'synthetic plans to compare', c: 'peri' }, { n: 1, l: 'link to send', c: 'pink' }].map((k, i) => (
            <Reveal key={k.l} delay={i * 90} variant="pop" className={`kpi tile--${k.c}`}><span className="kpi__n"><CountUp to={k.n} /></span><span className="kpi__l">{k.l}</span></Reveal>
          ))}
        </div>
      </section>

      <section className="section price" id="price">
        <Reveal><p className="hud">02 · Price a household</p></Reveal>
        <Reveal delay={80}><h2 className="h2">The tax credit, <span className="serif">worked out</span> live.</h2></Reveal>
        <Reveal delay={140}><p className="lede">Ages follow the CMS default age curve, only the three oldest children under 21 are charged, and the credit is the second-lowest silver premium minus what the IRS says you should pay (2.10% to 9.96% of income, from 100% to 400% of the poverty line).</p></Reveal>
        <Reveal variant="wipe"><Calculator /></Reveal>
      </section>

      <section className="section link" id="link">
        <div className="link__copy">
          <Reveal><p className="hud">03 · One link</p></Reveal>
          <Reveal delay={80}><h2 className="h2">Your brand. Their <span className="serif">choice.</span></h2></Reveal>
          <Reveal delay={140}><p className="lede">Each quote gets an unguessable link with your name, agency and licence number. The client picks one plan per line, sees the monthly total after credits, types their name to e-sign, and the lead moves to Enrolling with application tasks already made.</p></Reveal>
        </div>
        <Reveal variant="pop" className="phone" aria-hidden="true">
          <div className="phone__bar" /><p className="hud">ROSA DELGADO · DELGADO BENEFITS CO.</p>
          <h3>Hi Priya, here are your options</h3>
          {[['Northstar Silver Core', '$162'], ['Bluebird Bronze Basic', '$77'], ['Smile Essentials', '$32']].map(([n, p], i) => <div key={n} className={`phone__plan ${i === 0 ? 'is-on' : ''}`}><span>{n}</span><b>{p}</b></div>)}
          <div className="phone__sign">Priya Raman<span>e-signed ✓</span></div>
        </Reveal>
      </section>

      <section className="section" id="pipeline">
        <Reveal><p className="hud">04 · Pipeline</p></Reveal>
        <Reveal delay={80}><h2 className="h2">From lead to <span className="serif">in force,</span> on one board.</h2></Reveal>
        <div className="cards3">
          {[{ h: 'Kanban stages', p: 'Lead, quoted, enrolling, enrolled, lost. Drag a client card or use the stage menu.', e: '🗂️' }, { h: 'Automatic follow-ups', p: 'Sending a quote makes a follow-up task. A signature makes one application task per carrier.', e: '⏰' }, { h: 'Book of business', p: 'Premium in force, open pipeline, win rate and an estimated monthly commission.', e: '📈' }].map((c) => (
            <Reveal key={c.h} variant="rise"><Tilt className="card3"><span aria-hidden="true" className="card3__e">{c.e}</span><h3>{c.h}</h3><p>{c.p}</p></Tilt></Reveal>
          ))}
        </div>
      </section>

      <section className="cta">
        <Reveal variant="wipe" className="cta__band">
          <h2 className="h2">Deal your first <span className="serif">quote.</span></h2>
          <p>A sample agency with six households is already loaded. No sign-up.</p>
          <Link to="/app" className="btn btn--lime">Open the pipeline <span aria-hidden="true">↗</span></Link>
        </Reveal>
      </section>
      <Footer />
    </main>
  );
}
