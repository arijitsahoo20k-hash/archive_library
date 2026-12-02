import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { signUp } from '../services/authService.js';
import { friendlyError } from '../utils/errors.js';

export default function Signup() {
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (password.length < 8) return setError('Use at least 8 characters for your password.');
    setBusy(true);
    try {
      const data = await signUp(email.trim(), password, name.trim());
      if (data.session) nav('/', { replace: true }); else setSent(true);
    } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Start your archive." subtitle="Physics, Chemistry and Mathematics are ready for you."
      footer={<span>Already have an account? <Link to="/login">Sign in</Link></span>}>
      {sent ? <p className="form-ok" role="status" style={{ marginTop: 20 }}>Check {email} for a confirmation link, then sign in.</p> : (
        <form onSubmit={submit}>
          <label className="field">Name<input autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field">Email<input type="email" autoComplete="email" maxLength={254} required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="field">Password<input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>Create account</button>
        </form>
      )}
    </AuthLayout>
  );
}
