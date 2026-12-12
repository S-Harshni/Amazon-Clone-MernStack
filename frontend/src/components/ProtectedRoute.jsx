import { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Store } from '../Store';

export default function ProtectedRoute({ children }) {
  const { state } = useContext(Store);
  const location = useLocation();
  return state.userInfo ? children : <Navigate to={`/signin?redirect=${encodeURIComponent(location.pathname)}`} replace />;
}
