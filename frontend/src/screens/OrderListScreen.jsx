import { useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { Store } from '../Store';
import LoadingBox from '../components/LoadingBox';
import MessageBox, { EmptyState } from '../components/MessageBox';
import { authHeader, getError, money, shortDate, shortId } from '../utils';

export default function OrderListScreen() {
  const navigate = useNavigate();
  const { state } = useContext(Store);
  const { userInfo } = state;
  const [{ loading, error, orders }, setData] = useState({ loading: true, error: '', orders: [] });

  const load = useCallback(() => {
    axios
      .get('/api/orders', authHeader(userInfo))
      .then(({ data }) => setData({ loading: false, error: '', orders: data }))
      .catch((err) => setData({ loading: false, error: getError(err), orders: [] }));
  }, [userInfo]);
  useEffect(load, [load]);

  const remove = async (order) => {
    if (!window.confirm(`Delete order ${shortId(order._id)}? This cannot be undone.`)) return;
    try {
      await axios.delete(`/api/orders/${order._id}`, authHeader(userInfo));
      toast.success('Order deleted');
      load();
    } catch (err) {
      toast.error(getError(err));
    }
  };

  return (
    <>
      <Helmet>
        <title>Orders · Loomline admin</title>
      </Helmet>
      <h1>Orders</h1>
      {loading ? (
        <LoadingBox />
      ) : error ? (
        <MessageBox variant="danger">{error}</MessageBox>
      ) : orders.length === 0 ? (
        <EmptyState icon="receipt" title="No orders yet" />
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">All orders</caption>
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Customer</th>
                <th scope="col">Date</th>
                <th scope="col" className="num">Total</th>
                <th scope="col">Paid</th>
                <th scope="col">Delivered</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="mono">{shortId(order._id)}</td>
                  <td>{order.user ? order.user.name : 'Deleted user'}</td>
                  <td>{shortDate(order.createdAt)}</td>
                  <td className="num">{money(order.totalPrice)}</td>
                  <td>
                    {order.isPaid ? (
                      <span className="badge badge-success">{order.paymentResult?.provider === 'demo' ? 'Demo' : 'Paid'} · {shortDate(order.paidAt)}</span>
                    ) : (
                      <span className="badge badge-accent">Unpaid</span>
                    )}
                  </td>
                  <td>{order.isDelivered ? <span className="badge badge-success">{shortDate(order.deliveredAt)}</span> : <span className="badge">Pending</span>}</td>
                  <td>
                    <div className="row">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(`/order/${order._id}`)}>
                        Details
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(order)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
