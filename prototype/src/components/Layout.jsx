import React from 'react';
import { Link } from 'react-router-dom';
export default function Layout({ children }) {
  return <><a className="skip" href="#content">Skip to content</a><header className="header">
    <Link to="/" className="wordmark">Interaction study</Link>
    <nav aria-label="Main navigation"><Link to="/why">Why</Link><Link to="/changelog">Changes</Link></nav>
  </header><main id="content" tabIndex={-1}>{children}</main><footer><span>Unofficial local reconstruction prototype</span><Link to="/terms">Terms &amp; privacy</Link></footer></>;
}
