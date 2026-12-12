import { lazy, Suspense, useContext, useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import axios from 'axios';
import { Store } from './Store';
import { getError } from './utils';
import { isDemo } from './demoApi';
import Icon, { BrandMark } from './components/Icon';
import Menu from './components/Menu';
import SearchBox from './components/SearchBox';
import LoadingBox from './components/LoadingBox';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import HomeScreen from './screens/HomeScreen';
import ProductScreen from './screens/ProductScreen';
import CartScreen from './screens/CartScreen';
import SearchScreen from './screens/SearchScreen';
import SigninScreen from './screens/SigninScreen';
import SignupScreen from './screens/SignupScreen';
import ForgetPasswordScreen from './screens/ForgetPasswordScreen';
import ResetPasswordScreen from './screens/ResetPasswordScreen';
import ShippingAddressScreen from './screens/ShippingAddressScreen';
import PaymentMethodScreen from './screens/PaymentMethodScreen';
import PlaceOrderScreen from './screens/PlaceOrderScreen';
import OrderScreen from './screens/OrderScreen';
import OrderHistoryScreen from './screens/OrderHistoryScreen';
import ProfileScreen from './screens/ProfileScreen';
import NotFoundScreen from './screens/NotFoundScreen';

const MapScreen = lazy(() => import('./screens/MapScreen'));
const DashboardScreen = lazy(() => import('./screens/DashboardScreen'));
const ProductListScreen = lazy(() => import('./screens/ProductListScreen'));
const ProductEditScreen = lazy(() => import('./screens/ProductEditScreen'));
const OrderListScreen = lazy(() => import('./screens/OrderListScreen'));
const UserListScreen = lazy(() => import('./screens/UserListScreen'));
const UserEditScreen = lazy(() => import('./screens/UserEditScreen'));

function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={`Switch to ${next} theme`}
      onClick={() => {
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem('loomline-theme', next);
        } catch {
          /* ignore */
        }
        setTheme(next);
      }}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={19} />
    </button>
  );
}

function CategoryDrawer({ open, onClose, categories }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Shop by category">
        <div className="row between" style={{ marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>Shop</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close menu" autoFocus>
            <Icon name="x" />
          </button>
        </div>
        <nav aria-label="Categories">
          <Link to="/search" onClick={onClose}>
            All products <Icon name="arrow" size={16} />
          </Link>
          {categories.map((c) => (
            <Link key={c} to={`/search?category=${encodeURIComponent(c)}`} onClick={onClose}>
              {c} <Icon name="arrow" size={16} />
            </Link>
          ))}
        </nav>
      </aside>
    </>
  );
}

function Layout() {
  const { state, dispatch } = useContext(Store);
  const { fullBox, cart, userInfo } = state;
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const cartCount = cart.cartItems.reduce((a, c) => a + c.quantity, 0);

  useEffect(() => {
    axios
      .get('/api/products/categories')
      .then(({ data }) => setCategories(data))
      .catch((err) => toast.error(getError(err)));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const signout = () => {
    dispatch({ type: 'USER_SIGNOUT' });
    ['userInfo', 'shippingAddress', 'paymentMethod', 'cartItems'].forEach((k) => localStorage.removeItem(k));
    navigate('/signin');
  };

  return (
    <div className={fullBox ? 'site full-box' : 'site'}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <ToastContainer position="bottom-center" limit={2} autoClose={2600} theme="colored" />
      {!fullBox && (
        <>
          {isDemo && (
            <div className="demo-banner">
              <strong>Live demo.</strong> Data stays in your browser and payments are simulated. Full stack setup is in the README.
            </div>
          )}
          <header className="header">
            <div className="container header-inner">
              <button type="button" className="icon-btn" onClick={() => setDrawerOpen(true)} aria-label="Browse categories">
                <Icon name="menu" />
              </button>
              <Link to="/" className="brand" aria-label="Loomline home">
                <BrandMark />
                <span className="hide-sm">Loomline</span>
              </Link>
              <div className="header-search">
                <SearchBox />
              </div>
              <nav className="header-actions" aria-label="Account">
                <ThemeToggle />
                <Link to="/cart" className="icon-btn" aria-label={`Bag, ${cartCount} item${cartCount === 1 ? '' : 's'}`}>
                  <Icon name="bag" />
                  {cartCount > 0 && (
                    <span className="count" aria-hidden="true">
                      {cartCount}
                    </span>
                  )}
                </Link>
                {userInfo?.isAdmin && (
                  <Menu label="Admin" icon="grid">
                    <li><Link to="/admin/dashboard">Dashboard</Link></li>
                    <li><Link to="/admin/products">Products</Link></li>
                    <li><Link to="/admin/orders">Orders</Link></li>
                    <li><Link to="/admin/users">Users</Link></li>
                  </Menu>
                )}
                {userInfo ? (
                  <Menu label={userInfo.name.split(' ')[0]} icon="user">
                    <li className="menu-label">{userInfo.email}</li>
                    <li><Link to="/profile">Profile</Link></li>
                    <li><Link to="/orderhistory">Orders</Link></li>
                    <li><hr /></li>
                    <li>
                      <button type="button" onClick={signout}>
                        <Icon name="logout" size={16} /> Sign out
                      </button>
                    </li>
                  </Menu>
                ) : (
                  <Link to="/signin" className="btn btn-secondary btn-sm">
                    Sign in
                  </Link>
                )}
              </nav>
            </div>
            <div className="container mobile-search">
              <SearchBox id="mobile-search" />
            </div>
          </header>
          <CategoryDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} categories={categories} />
        </>
      )}
      <main id="main" tabIndex={-1}>
        <div className={fullBox ? '' : 'container'}>
          <Suspense fallback={<LoadingBox />}>
            <Routes>
              <Route path="/" element={<HomeScreen />} />
              <Route path="/product/:slug" element={<ProductScreen />} />
              <Route path="/cart" element={<CartScreen />} />
              <Route path="/search" element={<SearchScreen />} />
              <Route path="/signin" element={<SigninScreen />} />
              <Route path="/signup" element={<SignupScreen />} />
              <Route path="/forget-password" element={<ForgetPasswordScreen />} />
              <Route path="/reset-password/:token" element={<ResetPasswordScreen />} />
              <Route path="/profile" element={<ProtectedRoute><ProfileScreen /></ProtectedRoute>} />
              <Route path="/map" element={<ProtectedRoute><MapScreen /></ProtectedRoute>} />
              <Route path="/shipping" element={<ShippingAddressScreen />} />
              <Route path="/payment" element={<PaymentMethodScreen />} />
              <Route path="/placeorder" element={<ProtectedRoute><PlaceOrderScreen /></ProtectedRoute>} />
              <Route path="/order/:id" element={<ProtectedRoute><OrderScreen /></ProtectedRoute>} />
              <Route path="/orderhistory" element={<ProtectedRoute><OrderHistoryScreen /></ProtectedRoute>} />
              <Route path="/admin/dashboard" element={<AdminRoute><DashboardScreen /></AdminRoute>} />
              <Route path="/admin/orders" element={<AdminRoute><OrderListScreen /></AdminRoute>} />
              <Route path="/admin/users" element={<AdminRoute><UserListScreen /></AdminRoute>} />
              <Route path="/admin/products" element={<AdminRoute><ProductListScreen /></AdminRoute>} />
              <Route path="/admin/product/:id" element={<AdminRoute><ProductEditScreen /></AdminRoute>} />
              <Route path="/admin/user/:id" element={<AdminRoute><UserEditScreen /></AdminRoute>} />
              <Route path="*" element={<NotFoundScreen />} />
            </Routes>
          </Suspense>
        </div>
      </main>
      {!fullBox && (
        <footer className="footer">
          <div className="container footer-grid">
            <div>
              <Link to="/" className="brand" style={{ fontSize: '1.15rem' }}>
                <BrandMark /> Loomline
              </Link>
              <p style={{ marginTop: 12, maxWidth: '42ch' }}>
                A portfolio MERN storefront by S Harshni, built while following Basir Jafarzadeh&apos;s MERN e-commerce
                course and then rebuilt with its own design, security hardening and tests.
              </p>
            </div>
            <div>
              <h2>Shop</h2>
              <ul>
                <li><Link to="/search">All products</Link></li>
                {categories.map((c) => (
                  <li key={c}><Link to={`/search?category=${encodeURIComponent(c)}`}>{c}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Project</h2>
              <ul>
                <li><a href="https://github.com/S-Harshni/Amazon-Clone-MernStack">Source on GitHub</a></li>
                <li><Link to="/orderhistory">Your orders</Link></li>
                <li>Product photos are sample course assets.</li>
              </ul>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Layout />
    </BrowserRouter>
  );
}
