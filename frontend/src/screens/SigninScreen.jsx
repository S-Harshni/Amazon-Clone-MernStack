import { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { Store } from '../Store';
import { getError, safeRedirect } from '../utils';
import { isDemo } from '../demoApi';
import MessageBox from '../components/MessageBox';

export default function SigninScreen() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const redirect = safeRedirect(new URLSearchParams(search).get('redirect'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const { state, dispatch } = useContext(Store);

  const submitHandler = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await axios.post('/api/users/signin', { email, password });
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
        <title>Sign in · Loomline</title>
      </Helmet>
      <h1>Welcome back</h1>
      <p className="muted">Sign in to check out and see your orders.</p>
      {isDemo && (
        <MessageBox>
          Demo accounts: <strong>user@example.com</strong> or <strong>admin@example.com</strong>, password{' '}
          <strong>123456</strong>. Or create your own; it only lives in this browser.
        </MessageBox>
      )}
      <form className="card" style={{ marginTop: 16 }} onSubmit={submitHandler}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <div className="form-foot">
          <p>
            New here? <Link to={`/signup?redirect=${encodeURIComponent(redirect)}`}>Create an account</Link>
          </p>
          <p style={{ margin: 0 }}>
            <Link to="/forget-password">Forgot your password?</Link>
          </p>
        </div>
      </form>
    </div>
  );
}
