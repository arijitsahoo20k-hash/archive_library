import { Link } from 'react-router-dom';
import { isConfigured } from '../../services/supabase.js';

// The scenic image is always shown on the auth pages.
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <div className="auth-bg" aria-hidden="true" />
      <section className="auth-card">
        <Link to="/" className="wordmark"><i aria-hidden="true" />Archive</Link>
        <h1>{title}</h1>
        <p className="muted" style={{ margin: 0 }}>{subtitle}</p>
        {!isConfigured && <p className="form-error" style={{ marginTop: 14 }}>Supabase is not configured. Copy .env.example to .env and add your project URL and anon key.</p>}
        {children}
        <div className="auth-foot">{footer}</div>
      </section>
    </div>
  );
}
