import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { Store } from '../Store';
import CheckoutSteps from '../components/CheckoutSteps';
import OrderSummary from '../components/OrderSummary';
import { assetUrl, authHeader, getError, money } from '../utils';
import { calcPrices } from '@shared/pricing.js';

export default function PlaceOrderScreen() {
  const navigate = useNavigate();
  const { state, dispatch } = useContext(Store);
  const { cart, userInfo } = state;
  const [busy, setBusy] = useState(false);
  const prices = calcPrices(cart.cartItems);

  useEffect(() => {
    if (!cart.paymentMethod) navigate('/payment');
  }, [cart.paymentMethod, navigate]);

  const placeOrder = async () => {
    setBusy(true);
    try {
      // Only ids and quantities are sent: the server prices the order.
      const { data } = await axios.post(
        '/api/orders',
        {
          orderItems: cart.cartItems.map((x) => ({ _id: x._id, quantity: x.quantity })),
          shippingAddress: cart.shippingAddress,
          paymentMethod: cart.paymentMethod,
        },
        authHeader(userInfo)
      );
      dispatch({ type: 'CART_CLEAR' });
      navigate(`/order/${data.order._id}`);
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setBusy(false);
    }
  };

  const a = cart.shippingAddress || {};
  return (
    <>
      <Helmet>
        <title>Review order · Loomline</title>
      </Helmet>
      <CheckoutSteps step={4} />
      <h1>Review your order</h1>
      <div className="split">
        <div>
          <section className="card">
            <div className="card-head">
              <h2>Shipping</h2>
              <Link to="/shipping">Edit</Link>
            </div>
            <address className="address">
              {a.fullName}
              <br />
              {a.address}, {a.city} {a.postalCode}, {a.country}
            </address>
          </section>
          <section className="card">
            <div className="card-head">
              <h2>Payment</h2>
              <Link to="/payment">Edit</Link>
            </div>
            <p style={{ margin: 0 }}>{cart.paymentMethod}</p>
          </section>
          <section className="card">
            <div className="card-head">
              <h2>Items</h2>
              <Link to="/cart">Edit</Link>
            </div>
            <ul className="line-items">
              {cart.cartItems.map((item) => (
                <li key={item._id} className="line-item">
                  <img src={assetUrl(item.image)} alt="" />
                  <div>
                    <Link to={`/product/${item.slug}`}>{item.name}</Link>
                    <div className="subtle">
                      {item.quantity} × {money(item.price)}
                    </div>
                  </div>
                  <span className="price">{money(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="sticky">
          <OrderSummary prices={prices}>
            <button type="button" className="btn btn-primary btn-block" onClick={placeOrder} disabled={cart.cartItems.length === 0 || busy}>
              {busy ? 'Placing order…' : 'Place order'}
            </button>
          </OrderSummary>
        </div>
      </div>
    </>
  );
}
