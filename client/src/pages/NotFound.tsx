import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export function NotFound() {
  useEffect(() => {
    document.title = 'Page not found · Coverly';
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m);
    return () => { m.remove(); };
  }, []);
  return (
    <main id="main" className="notfound">
      <p className="hud">404 · NOT COVERED</p>
      <h1 className="h2">This page isn't <span className="serif">in network.</span></h1>
      <p>The page you were looking for doesn't exist, or the quote link was mistyped.</p>
      <Link to="/" className="btn btn--ink">Back to Coverly</Link>
    </main>
  );
}
