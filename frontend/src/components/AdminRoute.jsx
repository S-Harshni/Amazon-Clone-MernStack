import { useContext } from 'react';
import { Navigate, NavLink } from 'react-router-dom';
import { Store } from '../Store';

export default function AdminRoute({ children }) {
  const { state } = useContext(Store);
  if (!state.userInfo) return <Navigate to="/signin" replace />;
  if (!state.userInfo.isAdmin) return <Navigate to="/" replace />;
  return (
    <>
      <nav className="admin-nav" aria-label="Admin">
        <NavLink to="/admin/dashboard">Dashboard</NavLink>
        <NavLink to="/admin/products">Products</NavLink>
        <NavLink to="/admin/orders">Orders</NavLink>
        <NavLink to="/admin/users">Users</NavLink>
      </nav>
      {children}
    </>
  );
}
