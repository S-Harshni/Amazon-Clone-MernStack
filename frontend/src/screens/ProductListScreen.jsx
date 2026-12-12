import { useCallback, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { Store } from '../Store';
import LoadingBox from '../components/LoadingBox';
import MessageBox, { EmptyState } from '../components/MessageBox';
import Pagination from '../components/Pagination';
import Icon from '../components/Icon';
import { assetUrl, authHeader, getError, money } from '../utils';

export default function ProductListScreen() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const page = Number(new URLSearchParams(search).get('page')) || 1;
  const { state } = useContext(Store);
  const { userInfo } = state;
  const [{ loading, error, products, pages }, setData] = useState({ loading: true, error: '', products: [], pages: 0 });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    axios
      .get(`/api/products/admin?page=${page}`, authHeader(userInfo))
      .then(({ data }) => setData({ loading: false, error: '', ...data }))
      .catch((err) => setData({ loading: false, error: getError(err), products: [], pages: 0 }));
  }, [page, userInfo]);

  useEffect(load, [load]);

  const create = async () => {
    setBusy(true);
    try {
      const { data } = await axios.post('/api/products', {}, authHeader(userInfo));
      toast.success('Draft product created');
      navigate(`/admin/product/${data.product._id}`);
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (product) => {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await axios.delete(`/api/products/${product._id}`, authHeader(userInfo));
      toast.success('Product deleted');
      load();
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Products · Loomline admin</title>
      </Helmet>
      <div className="page-head">
        <h1>Products</h1>
        <button type="button" className="btn btn-primary" onClick={create} disabled={busy}>
          <Icon name="plus" size={18} /> New product
        </button>
      </div>
      {loading ? (
        <LoadingBox />
      ) : error ? (
        <MessageBox variant="danger">{error}</MessageBox>
      ) : products.length === 0 ? (
        <EmptyState title="No products">Create your first product to start selling.</EmptyState>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Products</caption>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col" className="num">Price</th>
                  <th scope="col" className="num">Stock</th>
                  <th scope="col">Category</th>
                  <th scope="col">Brand</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="row">
                        <img src={assetUrl(p.image)} alt="" width="36" height="44" style={{ borderRadius: 8, objectFit: 'cover', background: 'var(--img-bg)' }} />
                        <span>{p.name}</span>
                      </div>
                    </td>
                    <td className="num">{money(p.price)}</td>
                    <td className="num">{p.countInStock}</td>
                    <td>{p.category}</td>
                    <td>{p.brand}</td>
                    <td>
                      <div className="row">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(`/admin/product/${p._id}`)}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(p)} disabled={busy}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pages={pages} page={page} to={(n) => `/admin/products?page=${n}`} />
        </>
      )}
    </>
  );
}
