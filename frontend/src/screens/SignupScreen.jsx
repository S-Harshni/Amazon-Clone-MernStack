import { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { Store } from '../Store';
import { getError, safeRedirect } from '../utils';

export default function SignupScreen() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const redirect = safeRedirect(new URLSearchParams(search).get('redirect'));
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const { state, dispatch } = useContext(Store);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const mismatch = form.confirmPassword && form.password !== form.confirmPassword;

  const submitHandler = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setBusy(true);
    try {
      const { data } = await axios.post('/api/users/signup', { name: form.name, email: form.email, password: form.password });
      dispatch({ type: 'USER_SIGNIN', payload: data });
      localStorage.setItem('userInfo', JSON.stringify(data));
      navigate(redirect);
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (state.userInfo) navigate(redirect);
  }, [navigate, redirect, state.userInfo]);

  return (
    <div className="auth-card">
      <Helmet>
        <title>Create account · Loomline</title>
      </Helmet>
      <h1>Create your account</h1>
      <form className="card" onSubmit={submitHandler}>
        <div className="field">
          <label htmlFor="name">Name</label>
          <input id="name" autoComplete="name" required maxLength={80} value={form.name} onChange={set('name')} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="new-password" minLength={6} required value={form.password} onChange={set('password')} aria-describedby="password-hint" />
          <span id="password-hint" className="hint">At least 6 characters.</span>
        </div>
        <div className="field">
          <label htmlFor="confirmPassword">Confirm password</label>
          <input id="confirmPassword" type="password" autoComplete="new-password" required value={form.confirmPassword} onChange={set('confirmPassword')} aria-invalid={mismatch || undefined} aria-describedby={mismatch ? 'confirm-error' : undefined} />
          {mismatch && (
            <span id="confirm-error" className="hint" style={{ color: 'var(--danger)' }}>
              Passwords do not match.
            </span>
          )}
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Creating…' : 'Create account'}
        </button>
        <p className="form-foot" style={{ marginBottom: 0 }}>
          Already have an account? <Link to={`/signin?redirect=${encodeURIComponent(redirect)}`}>Sign in</Link>
        </p>
      </form>
    </div>
  );
}
