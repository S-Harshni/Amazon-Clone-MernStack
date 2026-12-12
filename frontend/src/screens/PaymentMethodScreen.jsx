import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Store } from '../Store';
import CheckoutSteps from '../components/CheckoutSteps';
import { PAYMENT_METHODS } from '@shared/pricing.js';

export default function PaymentMethodScreen() {
  const navigate = useNavigate();
  const { state, dispatch } = useContext(Store);
  const { shippingAddress, paymentMethod } = state.cart;
  const [method, setMethod] = useState(PAYMENT_METHODS.includes(paymentMethod) ? paymentMethod : 'PayPal');

  useEffect(() => {
    if (!shippingAddress?.address) navigate('/shipping');
  }, [shippingAddress, navigate]);

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch({ type: 'SAVE_PAYMENT_METHOD', payload: method });
    localStorage.setItem('paymentMethod', method);
    navigate('/placeorder');
  };

  return (
    <>
      <Helmet>
        <title>Payment · Loomline</title>
      </Helmet>
      <CheckoutSteps step={3} />
      <div className="narrow">
        <h1>How would you like to pay?</h1>
        <form className="card" onSubmit={submitHandler}>
          <fieldset style={{ border: 0, padding: 0, margin: '0 0 16px' }}>
            <legend className="sr-only">Payment method</legend>
            <label className="option">
              <input type="radio" name="paymentMethod" value="PayPal" checked={method === 'PayPal'} onChange={(e) => setMethod(e.target.value)} />
              <span>
                <strong>PayPal</strong>
                <br />
                <span className="subtle">
                  Pay with PayPal or a card through PayPal. On servers without PayPal credentials a clearly labelled demo
                  payment is used instead.
                </span>
              </span>
            </label>
          </fieldset>
          <button type="submit" className="btn btn-primary btn-block">
            Review order
          </button>
        </form>
      </div>
    </>
  );
}
