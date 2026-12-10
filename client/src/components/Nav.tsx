import { Link, NavLink, useLocation } from 'react-router-dom';
import { Logo } from './Logo';
import { useMagnetic, useScrolled } from '../motion';

export function Nav() {
  const small = useScrolled();
  const { pathname } = useLocation();
  const cta = useMagnetic<HTMLAnchorElement>(0.2);
  if (pathname.startsWith('/q/')) return null; // the client-facing quote page carries the agent's own branding
  const inApp = pathname.startsWith('/app');
  return (
    <header className={`nav ${small || inApp ? 'nav--small' : ''} ${inApp ? 'nav--app' : ''}`}>
      <nav className="nav__inner" aria-label="Main">
        <Link to="/" className="nav__brand" aria-label="Coverly home"><Logo /> <span>Coverly</span></Link>
        {!inApp ? (
          <ul className="nav__links">
            <li><a href="#price">Price</a></li><li><a href="#link">One link</a></li><li><a href="#pipeline">Pipeline</a></li>
          </ul>
        ) : (
          <ul className="nav__links">
            <li><NavLink to="/app" end>Pipeline</NavLink></li><li><a href="/#price">Calculator</a></li>
          </ul>
        )}
        {!inApp && <Link ref={cta} to="/app" className="btn btn--ink nav__cta">Open the agency <span aria-hidden="true">↗</span></Link>}
      </nav>
    </header>
  );
}
