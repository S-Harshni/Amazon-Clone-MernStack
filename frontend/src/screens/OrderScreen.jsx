import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
import { Store } from '../Store';
import LoadingBox from '../components/LoadingBox';
import MessageBox from '../components/MessageBox';
import OrderSummary from '../components/OrderSummary';
import { assetUrl, authHeader, getError, money, shortDate, shortId } from '../utils';

function PaymentPanel({ order, payConfig, onPay, paying }) {
  if (!payConfig) return <LoadingBox label="Loading payment options" />;
  if (payConfig.mode === 'paypal') {
    return (
      <PayPalScriptProvider options={{ clientId: payConfig.clientId, currency: 'USD', intent: 'capture' }}>
        <PayPalButtons
          style={{ layout: 'vertical', shape: 'pill' }}
          disabled={paying}
          createOrder={(data, actions) =>
            actions.order.create({
              intent: 'CAPTURE',
              purchase_units: [{ reference_id: order._id, amount: { currency_code: 'USD', value: order.totalPrice.toFixed(2) } }],
            })
          }
          onApprove={async (data, actions) => {
            const details = await actions.order.capture();
            await onPay({ id: details.id });
          }}
          onError={(err) => toast.error(getError(err))}
        />
      </PayPalScriptProvider>
    );
  }
  if (payConfig.mode === 'demo') {
    return (
      <div className="stack">
        <MessageBox variant="warning">
          <strong>Demo payment.</strong> No money moves and no card is needed. The order is marked paid with a{' '}
          <span className="mono">DEMO_SANDBOX</span> receipt. Real PayPal is used when the server has PayPal credentials.
        </MessageBox>
        <button type="button" className="btn btn-primary btn-block" onClick={() => onPay({})} disabled={paying}>
          {paying ? 'Processing…' : `Pay ${money(order.totalPrice)} (demo)`}
        </button>
      </div>
    );
  }
  return <MessageBox variant="danger">Payments are not configured on this server.</MessageBox>;
}

export default function OrderScreen() {
  const { state } = useContext(Store);
  const { userInfo } = state;
  const { id: orderId } = useParams();
  const [{ loading, error, order }, setData] = useState({ loading: true, error: '', order: null });
  const [payConfig, setPayConfig] = useState(null);
  const [paying, setPaying] = useState(false);
  const [delivering, setDelivering] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const { data } = await axios.get(`/api/orders/${orderId}`, authHeader(userInfo));
      setData({ loading: false, error: '', order: data });
    } catch (err) {
      setData({ loading: false, error: getError(err), order: null });
    }
  }, [orderId, userInfo]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    if (!order || order.isPaid || payConfig) return;
    axios
      .get('/api/keys/paypal')
      .then(({ data }) => setPayConfig(data))
      .catch(() => setPayConfig({ mode: 'disabled' }));
  }, [order, payConfig]);

  const pay = async (body) => {
    setPaying(true);
    try {
      const { data } = await axios.put(`/api/orders/${order._id}/pay`, body, authHeader(userInfo));
      setData((s) => ({ ...s, order: data.order }));
      toast.success('Payment received. Thank you!');
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setPaying(false);
    }
  };

  const deliver = async () => {
    setDelivering(true);
    try {
      const { data } = await axios.put(`/api/orders/${order._id}/deliver`, {}, authHeader(userInfo));
      setData((s) => ({ ...s, order: data.order }));
      toast.success('Marked as delivered');
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setDelivering(false);
    }
  };

  if (loading) return <LoadingBox label="Loading order" />;
  if (error) return <MessageBox variant="danger">{error}</MessageBox>;

  const a = order.shippingAddress;
  const demoReceipt = order.paymentResult?.provider === 'demo';
  return (
    <>
      <Helmet>
        <title>{`Order ${shortId(order._id)} · Loomline`}</title>
      </Helmet>
      <div className="page-head">
        <div>
          <p className="eyebrow">Order {shortId(order._id)}</p>
          <h1>{order.isPaid ? 'Thanks for your order' : 'Almost there'}</h1>
          <p className="subtle" style={{ margin: 0 }}>
            Placed {shortDate(order.createdAt)} · <span className="mono">{order._id}</span>
          </p>
        </div>
        <div className="row">
          <span className={`badge ${order.isPaid ? 'badge-success' : 'badge-accent'}`}>{order.isPaid ? 'Paid' : 'Awaiting payment'}</span>
          <span className={`badge ${order.isDelivered ? 'badge-success' : ''}`}>{order.isDelivered ? 'Delivered' : 'Not delivered'}</span>
        </div>
      </div>
      <div className="split">
        <div>
          <section className="card">
            <div className="card-head">
              <h2>Shipping</h2>
            </div>
            <address className="address">
              {a.fullName}
              <br />
              {a.address}, {a.city} {a.postalCode}, {a.country}
            </address>
            {a.location?.lat && (
              <a href={`https://maps.google.com?q=${a.location.lat},${a.location.lng}`} target="_blank" rel="noreferrer">
                View pin on Google Maps
              </a>
            )}
            <div style={{ marginTop: 12 }}>
              {order.isDelivered ? (
                <MessageBox variant="success">Delivered on {shortDate(order.deliveredAt)}</MessageBox>
              ) : (
                <MessageBox>{order.isPaid ? 'Preparing for dispatch.' : 'We will ship once payment is complete.'}</MessageBox>
              )}
            </div>
          </section>
          <section className="card">
            <div className="card-head">
              <h2>Payment</h2>
            </div>
            <p>{order.paymentMethod}</p>
            {order.isPaid ? (
              <MessageBox variant={demoReceipt ? 'warning' : 'success'}>
                Paid on {shortDate(order.paidAt)}
                {demoReceipt ? ' with a demo payment (no money moved).' : ' via PayPal, verified by the server.'}
              </MessageBox>
            ) : (
              <MessageBox>Not paid yet.</MessageBox>
            )}
          </section>
          <section className="card">
            <div className="card-head">
              <h2>Items</h2>
            </div>
            <ul className="line-items">
              {order.orderItems.map((item) => (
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
          <OrderSummary prices={order} note={false}>
            {!order.isPaid && userInfo._id === String(order.user?._id || order.user) && (
              <PaymentPanel order={order} payConfig={payConfig} onPay={pay} paying={paying} />
            )}
            {userInfo.isAdmin && order.isPaid && !order.isDelivered && (
              <button type="button" className="btn btn-secondary btn-block" onClick={deliver} disabled={delivering}>
                {delivering ? 'Updating…' : 'Mark as delivered'}
              </button>
            )}
          </OrderSummary>
        </div>
      </div>
    </>
  );
}
