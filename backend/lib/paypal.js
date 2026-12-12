import config from '../config.js';

// Server-side verification of a PayPal order captured in the browser.
// The client cannot mark an order paid by itself: we fetch the order from
// PayPal with our own credentials and check its status, amount and currency.

let fetchImpl = (...args) => fetch(...args);
export const setPaypalFetch = (fn) => {
  fetchImpl = fn;
};

async function getAccessToken() {
  const { clientId, clientSecret, apiBase } = config.paypal;
  const res = await fetchImpl(`${apiBase}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) throw new Error(`PayPal auth failed (${res.status})`);
  const data = await res.json();
  return data.access_token;
}

/**
 * @returns {Promise<{ok: true, result: object} | {ok: false, reason: string}>}
 */
export async function verifyPaypalCapture(paypalOrderId, expectedTotal) {
  if (!paypalOrderId || !/^[A-Z0-9-]{5,64}$/i.test(paypalOrderId)) {
    return { ok: false, reason: 'Missing or invalid PayPal order id' };
  }
  const token = await getAccessToken();
  const res = await fetchImpl(
    `${config.paypal.apiBase}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) return { ok: false, reason: `PayPal order lookup failed (${res.status})` };
  const data = await res.json();
  if (data.status !== 'COMPLETED') {
    return { ok: false, reason: `PayPal order is ${data.status || 'not completed'}` };
  }
  const amount = data.purchase_units?.[0]?.amount;
  if (!amount || amount.currency_code !== 'USD' || Number(amount.value).toFixed(2) !== expectedTotal.toFixed(2)) {
    return { ok: false, reason: 'PayPal amount does not match the order total' };
  }
  return {
    ok: true,
    result: {
      id: data.id,
      status: data.status,
      update_time: data.update_time || new Date().toISOString(),
      email_address: data.payer?.email_address || '',
      provider: 'paypal',
    },
  };
}
