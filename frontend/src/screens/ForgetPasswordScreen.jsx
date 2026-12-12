import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { Store } from '../Store';
import { getError } from '../utils';
import MessageBox from '../components/MessageBox';

export default function ForgetPasswordScreen() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');
  const [busy, setBusy] = useState(false);
  const { state } = useContext(Store);

  useEffect(() => {
    if (state.userInfo) navigate('/');
  }, [navigate, state.userInfo]);

  const submitHandler = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await axios.post('/api/users/forget-password', { email });
      setSent(data.message);
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-card">
      <Helmet>
        <title>Reset password · Loomline</title>
      </Helmet>
      <h1>Forgot your password?</h1>
      <p className="muted">Enter your email and we&apos;ll send a one-time reset link, valid for an hour.</p>
      {sent ? (
        <MessageBox variant="success">{sent}</MessageBox>
      ) : (
        <form className="card" onSubmit={submitHandler}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
      <p className="form-foot">
        <Link to="/signin">Back to sign in</Link>
      </p>
    </div>
  );
}
