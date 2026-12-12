import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Store } from '../Store';
import LoadingBox from '../components/LoadingBox';
import MessageBox, { EmptyState } from '../components/MessageBox';
import { authHeader, getError, money, shortDate, shortId } from '../utils';

export default function OrderHistoryScreen() {
  const { state } = useContext(Store);
  const { userInfo } = state;
  const navigate = useNavigate();
  const [{ loading, error, orders }, setData] = useState({ loading: true, error: '', orders: [] });

  useEffect(() => {
    axios
      .get('/api/orders/mine', authHeader(userInfo))
      .then(({ data }) => setData({ loading: false, error: '', orders: data }))
      .catch((err) => setData({ loading: false, error: getError(err), orders: [] }));
  }, [userInfo]);

  return (
    <>
      <Helmet>
        <title>Your orders · Loomline</title>
      </Helmet>
      <div className="page-head">
        <h1>Your orders</h1>
      </div>
      {loading ? (
        <LoadingBox label="Loading orders" />
      ) : error ? (
        <MessageBox variant="danger">{error}</MessageBox>
      ) : orders.length === 0 ? (
        <EmptyState icon="receipt" title="No orders yet" action={<Link to="/search" className="btn btn-primary">Browse products</Link>}>
          When you place an order it will appear here.
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Your orders</caption>
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Date</th>
                <th scope="col" className="num">Total</th>
                <th scope="col">Payment</th>
                <th scope="col">Delivery</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="mono">{shortId(order._id)}</td>
                  <td>{shortDate(order.createdAt)}</td>
                  <td className="num">{money(order.totalPrice)}</td>
                  <td>{order.isPaid ? <span className="badge badge-success">Paid {shortDate(order.paidAt)}</span> : <span className="badge badge-accent">Unpaid</span>}</td>
                  <td>{order.isDelivered ? <span className="badge badge-success">{shortDate(order.deliveredAt)}</span> : <span className="badge">Pending</span>}</td>
                  <td>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(`/order/${order._id}`)}>
                      Details
                    </button>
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
