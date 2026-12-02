import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { useAuth } from '../app/providers/AuthProvider.jsx';
import { updatePassword } from '../services/authService.js';
import { friendlyError } from '../utils/errors.js';

export default function ResetPassword() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (password.length < 8) return setError('Use at least 8 characters.');
    setBusy(true);
    try { await updatePassword(password); nav('/', { replace: true }); } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); }
  };
  return (
    <AuthLayout title="New password." subtitle="Choose a password you have not used before." footer={<Link to="/login">Back to sign in</Link>}>
      {loading ? <p className="muted">Checking your link</p> : !user ? <p className="form-error" style={{ marginTop: 20 }}>This reset link is invalid or has expired. Request a new one from the sign-in page.</p> : (
        <form onSubmit={submit}>
          <label className="field">New password<input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>Save password</button>
        </form>
      )}
    </AuthLayout>
  );
}
