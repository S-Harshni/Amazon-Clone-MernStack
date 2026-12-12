import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import Rating from '../components/Rating';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/LoadingBox';
import MessageBox, { EmptyState } from '../components/MessageBox';
import Pagination from '../components/Pagination';
import Icon from '../components/Icon';
import { getError } from '../utils';

const prices = [
  { name: '$1 to $50', value: '1-50' },
  { name: '$51 to $200', value: '51-200' },
  { name: '$201 to $1000', value: '201-1000' },
];
const ratings = [4, 3, 2, 1];

export default function SearchScreen() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const sp = new URLSearchParams(search);
  const category = sp.get('category') || 'all';
  const query = sp.get('query') || 'all';
  const price = sp.get('price') || 'all';
  const rating = sp.get('rating') || 'all';
  const order = sp.get('order') || 'newest';
  const page = Number(sp.get('page')) || 1;

  const [{ loading, error, products, pages, countProducts }, setData] = useState({ loading: true, error: '', products: [], pages: 0, countProducts: 0 });
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let alive = true;
    setData((s) => ({ ...s, loading: true }));
    const params = new URLSearchParams({ page, query, category, price, rating, order });
    axios
      .get(`/api/products/search?${params}`)
      .then(({ data }) => alive && setData({ loading: false, error: '', ...data }))
      .catch((err) => alive && setData({ loading: false, error: getError(err), products: [], pages: 0, countProducts: 0 }));
    return () => {
      alive = false;
    };
  }, [category, order, page, price, query, rating]);

  useEffect(() => {
    axios
      .get('/api/products/categories')
      .then(({ data }) => setCategories(data))
      .catch((err) => toast.error(getError(err)));
  }, []);

  const filterUrl = (f) => {
    const params = new URLSearchParams({
      category: f.category ?? category,
      query: f.query ?? query,
      price: f.price ?? price,
      rating: String(f.rating ?? rating),
      order: f.order ?? order,
      page: String(f.page ?? 1),
    });
    return `/search?${params}`;
  };

  const active = [
    query !== 'all' && { label: `“${query}”`, clear: { query: 'all' } },
    category !== 'all' && { label: category, clear: { category: 'all' } },
    price !== 'all' && { label: `$${price.replace('-', '–$')}`, clear: { price: 'all' } },
    rating !== 'all' && { label: `${rating}★ & up`, clear: { rating: 'all' } },
  ].filter(Boolean);

  const FilterLink = ({ to, current, children }) => (
    <li>
      <Link to={to} aria-current={current ? 'true' : undefined}>
        {children}
      </Link>
    </li>
  );

  return (
    <>
      <Helmet>
        <title>Shop · Loomline</title>
      </Helmet>
      <div className="page-head">
        <div>
          <p className="eyebrow">Shop</p>
          <h1>{category !== 'all' ? category : query !== 'all' ? `Results for “${query}”` : 'All products'}</h1>
        </div>
      </div>
      <div className="search-layout">
        <aside className="filters" aria-label="Filters">
          <div>
            <h2>Department</h2>
            <ul>
              <FilterLink to={filterUrl({ category: 'all' })} current={category === 'all'}>Any</FilterLink>
              {categories.map((c) => (
                <FilterLink key={c} to={filterUrl({ category: c })} current={c === category}>{c}</FilterLink>
              ))}
            </ul>
          </div>
          <div>
            <h2>Price</h2>
            <ul>
              <FilterLink to={filterUrl({ price: 'all' })} current={price === 'all'}>Any</FilterLink>
              {prices.map((p) => (
                <FilterLink key={p.value} to={filterUrl({ price: p.value })} current={p.value === price}>{p.name}</FilterLink>
              ))}
            </ul>
          </div>
          <div>
            <h2>Customer rating</h2>
            <ul>
              {ratings.map((r) => (
                <FilterLink key={r} to={filterUrl({ rating: r })} current={String(r) === rating}>
                  <Rating rating={r} caption="& up" />
                </FilterLink>
              ))}
              <FilterLink to={filterUrl({ rating: 'all' })} current={rating === 'all'}>Any rating</FilterLink>
            </ul>
          </div>
        </aside>
        <section aria-label="Results">
          <div className="toolbar">
            <div className="chips" aria-live="polite">
              <span className="muted">{loading ? 'Searching…' : `${countProducts} result${countProducts === 1 ? '' : 's'}`}</span>
              {active.map((a) => (
                <Link key={a.label} to={filterUrl(a.clear)} className="chip" aria-label={`Remove filter ${a.label}`}>
                  {a.label} <Icon name="x" size={14} />
                </Link>
              ))}
              {active.length > 1 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/search')}>
                  Clear all
                </button>
              )}
            </div>
            <label className="row" style={{ gap: 8 }}>
              <span className="subtle">Sort by</span>
              <select value={order} onChange={(e) => navigate(filterUrl({ order: e.target.value }))}>
                <option value="newest">Newest arrivals</option>
                <option value="lowest">Price: low to high</option>
                <option value="highest">Price: high to low</option>
                <option value="toprated">Customer rating</option>
              </select>
            </label>
          </div>
          {loading ? (
            <ProductGridSkeleton count={3} />
          ) : error ? (
            <MessageBox variant="danger">{error}</MessageBox>
          ) : products.length === 0 ? (
            <EmptyState
              icon="search"
              title="No products match"
              action={
                <Link to="/search" className="btn btn-secondary">
                  Clear filters
                </Link>
              }
            >
              Try a different search or remove a filter.
            </EmptyState>
          ) : (
            <>
              <div className="product-grid">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
              <Pagination pages={pages} page={page} to={(n) => filterUrl({ page: n })} />
            </>
          )}
        </section>
      </div>
    </>
  );
}
