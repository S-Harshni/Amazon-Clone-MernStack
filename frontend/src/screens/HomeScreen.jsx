import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/LoadingBox';
import MessageBox, { EmptyState } from '../components/MessageBox';
import Icon from '../components/Icon';
import { assetUrl, getError, money } from '../utils';
import { FREE_SHIPPING_THRESHOLD } from '@shared/pricing.js';

export default function HomeScreen() {
  const [state, setState] = useState({ loading: true, error: '', products: [] });

  useEffect(() => {
    let alive = true;
    axios
      .get('/api/products')
      .then(({ data }) => alive && setState({ loading: false, error: '', products: data }))
      .catch((err) => alive && setState({ loading: false, error: getError(err), products: [] }));
    return () => {
      alive = false;
    };
  }, []);

  const { loading, error, products } = state;
  const categories = [...new Set(products.map((p) => p.category))];
  const heroImages = products.slice(0, 2);

  return (
    <>
      <Helmet>
        <title>Loomline — everyday clothing, considered</title>
      </Helmet>
      <section className="hero" aria-labelledby="hero-title">
        <div>
          <p className="eyebrow">New season edit</p>
          <h1 id="hero-title">
            Everyday pieces, <em>considered</em> down to the seam.
          </h1>
          <p>
            Shirts and trousers from brands we like, priced plainly and checked out in four short steps. Totals are
            always calculated on our server, never in your browser.
          </p>
          <div className="row">
            <Link to="/search" className="btn btn-primary">
              Shop the collection <Icon name="arrow" size={18} />
            </Link>
            <a href="#featured" className="btn btn-ghost">
              See featured
            </a>
          </div>
        </div>
        {heroImages.length === 2 && (
          <div className="hero-media" aria-hidden="true">
            {heroImages.map((p) => (
              <img key={p._id} src={assetUrl(p.image)} alt="" width="679" height="829" />
            ))}
          </div>
        )}
      </section>

      <section className="bento" aria-label="Shopping with Loomline">
        {categories.map((c) => (
          <Link key={c} to={`/search?category=${encodeURIComponent(c)}`} className="tile tile-cat">
            <span>Shop</span>
            <strong>{c}</strong>
          </Link>
        ))}
        <div className="tile">
          <Icon name="truck" size={24} />
          <strong>Free shipping over {money(FREE_SHIPPING_THRESHOLD)}</strong>
          <span>A flat {money(10)} below that, shown before you pay.</span>
        </div>
        <div className="tile">
          <Icon name="shield" size={24} />
          <strong>Verified payments</strong>
          <span>PayPal captures are checked server-side against your order total.</span>
        </div>
        <div className="tile tile-wide">
          <Icon name="receipt" size={24} />
          <strong>Clear pricing</strong>
          <span>Items, shipping and 15% tax are itemised on every order and receipt.</span>
        </div>
      </section>

      <section id="featured" aria-labelledby="featured-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">Featured</p>
            <h2 id="featured-title">The current collection</h2>
          </div>
          <Link to="/search" className="btn btn-ghost btn-sm">
            View all <Icon name="arrow" size={16} />
          </Link>
        </div>
        {loading ? (
          <ProductGridSkeleton />
        ) : error ? (
          <MessageBox variant="danger">Could not load products: {error}</MessageBox>
        ) : products.length === 0 ? (
          <EmptyState title="No products yet">An admin can add products from the dashboard.</EmptyState>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
