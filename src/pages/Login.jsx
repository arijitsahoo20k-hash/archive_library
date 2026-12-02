import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { signIn, requestPasswordReset } from '../services/authService.js';
import { friendlyError } from '../utils/errors.js';

export default function Login() {
  const nav = useNavigate();
  const loc = useLocation();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'login') { await signIn(email.trim(), password); nav(loc.state?.from || '/', { replace: true }); }
      else { await requestPasswordReset(email.trim()); setNotice('If that email has an account, a reset link is on its way.'); }
    } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); }
  };

  return (
    <AuthLayout title={mode === 'login' ? 'Welcome back.' : 'Reset password.'} subtitle={mode === 'login' ? 'Sign in to your library.' : 'We will email you a link to choose a new password.'}
      footer={<><span>{mode === 'login' ? <>New here? <Link to="/signup">Create an account</Link></> : <button className="btn" onClick={() => setMode('login')}>Back to sign in</button>}</span>
        {mode === 'login' && <button type="button" style={{ background: 'none', border: 0, color: 'var(--accent)', padding: 0 }} onClick={() => setMode('forgot')}>Forgot password?</button>}</>}>
      <form onSubmit={submit}>
        <label className="field">Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        {mode === 'login' && <label className="field">Password<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="form-ok" role="status">{notice}</p>}
        <button className="btn primary" disabled={busy}>{mode === 'login' ? 'Sign in' : 'Send reset link'}</button>
      </form>
    </AuthLayout>
  );
}
