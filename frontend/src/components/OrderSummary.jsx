import { money } from '../utils';
import { FREE_SHIPPING_THRESHOLD } from '@shared/pricing.js';

export default function OrderSummary({ prices, children, note }) {
  return (
    <section className="card summary" aria-labelledby="summary-title">
      <div className="card-head">
        <h2 id="summary-title">Order summary</h2>
      </div>
      <dl>
        <dt>Items</dt>
        <dd>{money(prices.itemsPrice)}</dd>
        <dt>Shipping</dt>
        <dd>{prices.shippingPrice === 0 ? 'Free' : money(prices.shippingPrice)}</dd>
        <dt>Tax (15%)</dt>
        <dd>{money(prices.taxPrice)}</dd>
        <dt className="total">Total</dt>
        <dd className="total">{money(prices.totalPrice)}</dd>
      </dl>
      {note !== false && prices.shippingPrice > 0 && (
        <p className="subtle">Free shipping on orders over {money(FREE_SHIPPING_THRESHOLD)}.</p>
      )}
      {children}
    </section>
  );
}
