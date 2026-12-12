import { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Store } from '../Store';
import LoadingBox from '../components/LoadingBox';
import MessageBox, { EmptyState } from '../components/MessageBox';
import { CategoryBars, SalesChart } from '../components/Charts';
import { authHeader, getError, money } from '../utils';

export default function DashboardScreen() {
  const { state } = useContext(Store);
  const { userInfo } = state;
  const [{ loading, error, summary }, setData] = useState({ loading: true, error: '', summary: null });

  useEffect(() => {
    axios
      .get('/api/orders/summary', authHeader(userInfo))
      .then(({ data }) => setData({ loading: false, error: '', summary: data }))
      .catch((err) => setData({ loading: false, error: getError(err), summary: null }));
  }, [userInfo]);

  if (loading) return <LoadingBox label="Loading dashboard" />;
  if (error) return <MessageBox variant="danger">{error}</MessageBox>;

  const users = summary.users[0]?.numUsers || 0;
  const orders = summary.orders[0]?.numOrders || 0;
  const sales = summary.orders[0]?.totalSales || 0;
  return (
    <>
      <Helmet>
        <title>Dashboard · Loomline admin</title>
      </Helmet>
      <h1>Dashboard</h1>
      <dl className="stats">
        <div className="stat">
          <dt>Customers</dt>
          <dd>{users}</dd>
        </div>
        <div className="stat">
          <dt>Orders</dt>
          <dd>{orders}</dd>
        </div>
        <div className="stat">
          <dt>Order value</dt>
          <dd>{money(sales)}</dd>
        </div>
      </dl>
      <div className="dash-grid">
        <section className="card" aria-labelledby="sales-title">
          <div className="card-head">
            <h2 id="sales-title">Sales by day</h2>
            <span className="subtle">All orders, including sample data</span>
          </div>
          {summary.dailyOrders.length === 0 ? <EmptyState title="No sales yet" /> : <SalesChart data={summary.dailyOrders} />}
        </section>
        <section className="card" aria-labelledby="cat-title">
          <div className="card-head">
            <h2 id="cat-title">Catalogue by category</h2>
          </div>
          {summary.productCategories.length === 0 ? <EmptyState title="No products" /> : <CategoryBars data={summary.productCategories} />}
        </section>
      </div>
    </>
  );
}
