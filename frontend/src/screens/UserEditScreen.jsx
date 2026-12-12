import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { Store } from '../Store';
import LoadingBox from '../components/LoadingBox';
import MessageBox from '../components/MessageBox';
import { authHeader, getError } from '../utils';

export default function UserEditScreen() {
  const { id: userId } = useParams();
  const navigate = useNavigate();
  const { state } = useContext(Store);
  const { userInfo } = state;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    axios
      .get(`/api/users/${userId}`, authHeader(userInfo))
      .then(({ data }) => {
        setName(data.name);
        setEmail(data.email);
        setIsAdmin(data.isAdmin);
        setLoading(false);
      })
      .catch((err) => {
        setError(getError(err));
        setLoading(false);
      });
  }, [userId, userInfo]);

  const submitHandler = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.put(`/api/users/${userId}`, { name, email, isAdmin }, authHeader(userInfo));
      toast.success('User updated');
      navigate('/admin/users');
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="narrow">
      <Helmet>
        <title>Edit user · Loomline admin</title>
      </Helmet>
      <p className="breadcrumbs">
        <Link to="/admin/users">Users</Link> <span aria-hidden="true">/</span> Edit
      </p>
      <h1>Edit user</h1>
      {loading ? (
        <LoadingBox />
      ) : error ? (
        <MessageBox variant="danger">{error}</MessageBox>
      ) : (
        <form className="card" onSubmit={submitHandler}>
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <label className="check">
            <input type="checkbox" checked={isAdmin} onChange={(e) => setIsAdmin(e.target.checked)} />
            Administrator
          </label>
          <div className="row" style={{ marginTop: 16 }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save user'}
            </button>
            <Link to="/admin/users" className="btn btn-ghost">
              Cancel
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
