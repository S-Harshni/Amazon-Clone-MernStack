import { useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { Store } from '../Store';
import LoadingBox from '../components/LoadingBox';
import MessageBox from '../components/MessageBox';
import { authHeader, getError, shortDate } from '../utils';

export default function UserListScreen() {
  const navigate = useNavigate();
  const { state } = useContext(Store);
  const { userInfo } = state;
  const [{ loading, error, users }, setData] = useState({ loading: true, error: '', users: [] });

  const load = useCallback(() => {
    axios
      .get('/api/users', authHeader(userInfo))
      .then(({ data }) => setData({ loading: false, error: '', users: data }))
      .catch((err) => setData({ loading: false, error: getError(err), users: [] }));
  }, [userInfo]);
  useEffect(load, [load]);

  const remove = async (user) => {
    if (!window.confirm(`Delete ${user.name} (${user.email})? This cannot be undone.`)) return;
    try {
      await axios.delete(`/api/users/${user._id}`, authHeader(userInfo));
      toast.success('User deleted');
      load();
    } catch (err) {
      toast.error(getError(err));
    }
  };

  return (
    <>
      <Helmet>
        <title>Users · Loomline admin</title>
      </Helmet>
      <h1>Users</h1>
      {loading ? (
        <LoadingBox />
      ) : error ? (
        <MessageBox variant="danger">{error}</MessageBox>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Users</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Joined</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.isAdmin ? <span className="badge badge-accent">Admin</span> : <span className="badge">Customer</span>}</td>
                  <td>{shortDate(user.createdAt)}</td>
                  <td>
                    <div className="row">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(`/admin/user/${user._id}`)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(user)} disabled={user.isAdmin} title={user.isAdmin ? 'Admins cannot be deleted' : undefined}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
