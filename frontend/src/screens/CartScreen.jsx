import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { Store } from '../Store';
import Icon from '../components/Icon';
import { EmptyState } from '../components/MessageBox';
import OrderSummary from '../components/OrderSummary';
import { assetUrl, getError, money } from '../utils';
import { calcPrices } from '@shared/pricing.js';

export default function CartScreen() {
  const navigate = useNavigate();
  const { state, dispatch } = useContext(Store);
  const { cartItems } = state.cart;
  const count = cartItems.reduce((a, c) => a + c.quantity, 0);

  const updateQuantity = async (item, quantity) => {
    try {
      const { data } = await axios.get(`/api/products/${item._id}`);
      if (data.countInStock < quantity) {
        toast.error(`Only ${data.countInStock} available`);
        return;
      }
      dispatch({ type: 'CART_ADD_ITEM', payload: { ...item, price: data.price, countInStock: data.countInStock, quantity } });
    } catch (err) {
      toast.error(getError(err));
    }
  };

  return (
    <>
      <Helmet>
        <title>Your bag · Loomline</title>
      </Helmet>
      <div className="page-head">
        <h1>Your bag</h1>
        {count > 0 && <span className="muted">{count} item{count === 1 ? '' : 's'}</span>}
      </div>
      {cartItems.length === 0 ? (
        <EmptyState
          icon="bag"
          title="Your bag is empty"
          action={
            <Link to="/search" className="btn btn-primary">
              Start shopping
            </Link>
          }
        >
          Items you add will wait here until you check out.
        </EmptyState>
      ) : (
        <div className="split">
          <section className="card" aria-label="Items in your bag">
            <ul className="line-items">
              {cartItems.map((item) => (
                <li key={item._id} className="line-item">
                  <img src={assetUrl(item.image)} alt="" />
                  <div>
                    <Link to={`/product/${item.slug}`}>{item.name}</Link>
                    <div className="subtle">{money(item.price)} each</div>
                  </div>
                  <div className="line-actions">
                    <div className="qty" role="group" aria-label={`Quantity of ${item.name}`}>
                      <button type="button" aria-label="Decrease quantity" disabled={item.quantity === 1} onClick={() => updateQuantity(item, item.quantity - 1)}>
                        <Icon name="minus" size={16} />
                      </button>
                      <output aria-live="polite">{item.quantity}</output>
                      <button type="button" aria-label="Increase quantity" disabled={item.quantity >= item.countInStock} onClick={() => updateQuantity(item, item.quantity + 1)}>
                        <Icon name="plus" size={16} />
                      </button>
                    </div>
                    <span className="price" style={{ minWidth: 72, textAlign: 'right' }}>
                      {money(item.price * item.quantity)}
                    </span>
                    <button type="button" className="icon-btn" aria-label={`Remove ${item.name}`} onClick={() => dispatch({ type: 'CART_REMOVE_ITEM', payload: item })}>
                      <Icon name="trash" size={18} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <div className="sticky">
            <OrderSummary prices={calcPrices(cartItems)}>
              <button type="button" className="btn btn-primary btn-block" onClick={() => navigate('/signin?redirect=/shipping')}>
                Check out <Icon name="arrow" size={18} />
              </button>
              <p className="subtle" style={{ marginTop: 12, marginBottom: 0 }}>
                Estimate only. The final total is calculated by the server from current catalogue prices.
              </p>
            </OrderSummary>
          </div>
        </div>
      )}
    </>
  );
}
