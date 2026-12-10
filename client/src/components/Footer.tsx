import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div>
          <Link to="/" className="nav__brand" aria-label="Coverly home"><Logo /> <span>Coverly</span></Link>
          <p className="footer__note">Inspired by <a href="https://quotedeck.app/" rel="noopener">QuoteDeck</a>, found on <a href="https://trustmrr.com/startup/quotedeck-llc-1" rel="noopener">TrustMRR</a>. An educational clone with original code and copy. Not affiliated. Carriers, plans and rates are synthetic. This is not insurance advice.</p>
        </div>
        <div className="footer__links">
          <Link to="/app">Agent pipeline</Link><a href="/#price">Subsidy calculator</a>
          <a href="https://github.com/payaswini126/quotedeck-clone" rel="noopener">Source on GitHub</a>
          <a href="https://payaswini-portfolio-seven.vercel.app/" rel="noopener">Built by Payaswini N</a>
        </div>
      </div>
      <p className="hud footer__hud">COVERLY · 2026 EDITION · CLONE NO.21 · ONE LINK, EVERY PLAN</p>
    </footer>
  );
}
