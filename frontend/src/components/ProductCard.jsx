import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import Rating from './Rating';
import { Store } from '../Store';
import { assetUrl, getError, money } from '../utils';

export default function ProductCard({ product }) {
  const { state, dispatch } = useContext(Store);
  const [busy, setBusy] = useState(false);
  const soldOut = product.countInStock === 0;

  const addToCart = async () => {
    const existing = state.cart.cartItems.find((x) => x._id === product._id);
    const quantity = existing ? existing.quantity + 1 : 1;
    setBusy(true);
    try {
      const { data } = await axios.get(`/api/products/${product._id}`);
      if (data.countInStock < quantity) {
        toast.error(`Only ${data.countInStock} of ${data.name} available`);
        return;
      }
      dispatch({ type: 'CART_ADD_ITEM', payload: { ...data, quantity } });
      toast.success(`${data.name} added to your bag`);
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="product-card">
      <Link to={`/product/${product.slug}`} className="product-media" tabIndex={-1} aria-hidden="true">
        <img src={assetUrl(product.image)} alt="" loading="lazy" width="679" height="829" />
        {soldOut && <span className="badge">Sold out</span>}
      </Link>
      <div className="product-info">
        <span className="product-brand">{product.brand}</span>
        <Link to={`/product/${product.slug}`} className="product-title">
          {product.name}
        </Link>
        <Rating rating={product.rating} numReviews={product.numReviews} />
      </div>
      <div className="product-foot">
        <span className="price">{money(product.price)}</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={addToCart}
          disabled={soldOut || busy}
          aria-label={soldOut ? `${product.name} is sold out` : `Add ${product.name} to bag`}
        >
          {soldOut ? 'Sold out' : busy ? 'Adding…' : 'Add to bag'}
        </button>
      </div>
    </article>
  );
}
