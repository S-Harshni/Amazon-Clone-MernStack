import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Store } from '../Store';
import CheckoutSteps from '../components/CheckoutSteps';
import Icon from '../components/Icon';

const FIELDS = [
  ['fullName', 'Full name', 'name'],
  ['address', 'Street address', 'street-address'],
  ['city', 'City', 'address-level2'],
  ['postalCode', 'Postal code', 'postal-code'],
  ['country', 'Country', 'country-name'],
];

export default function ShippingAddressScreen() {
  const navigate = useNavigate();
  const { state, dispatch } = useContext(Store);
  const { userInfo, cart } = state;
  const shippingAddress = cart.shippingAddress || {};
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map(([k]) => [k, shippingAddress[k] || ''])));

  useEffect(() => {
    if (!userInfo) navigate('/signin?redirect=/shipping');
  }, [userInfo, navigate]);

  useEffect(() => {
    dispatch({ type: 'SET_FULLBOX_OFF' });
  }, [dispatch]);

  const save = () => {
    const payload = { ...form, location: shippingAddress.location };
    dispatch({ type: 'SAVE_SHIPPING_ADDRESS', payload });
    localStorage.setItem('shippingAddress', JSON.stringify(payload));
  };

  const submitHandler = (e) => {
    e.preventDefault();
    save();
    navigate('/payment');
  };

  const loc = shippingAddress.location;
  return (
    <>
      <Helmet>
        <title>Shipping · Loomline</title>
      </Helmet>
      <CheckoutSteps step={2} />
      <div className="narrow">
        <h1>Where should we send it?</h1>
        <form className="card" onSubmit={submitHandler}>
          {FIELDS.map(([key, label, autoComplete]) => (
            <div className="field" key={key}>
              <label htmlFor={key}>{label}</label>
              <input id={key} autoComplete={autoComplete} required maxLength={key === 'postalCode' ? 20 : 200} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
            </div>
          ))}
          <div className="field">
            <span className="label">Map pin (optional)</span>
            <div className="row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  save();
                  navigate('/map');
                }}
              >
                <Icon name="pin" size={16} /> Choose on map
              </button>
              <span className="subtle">
                {loc && loc.lat ? `Pinned at ${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}` : 'No pin set'}
              </span>
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-block">
            Continue to payment
          </button>
        </form>
      </div>
    </>
  );
}
