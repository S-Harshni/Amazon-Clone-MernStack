import config from '../config.js';

// Pluggable email. Providers:
//   console  - logs the message (default; nothing is sent)
//   mailgun  - Mailgun HTTP API via fetch (MAILGUN_API_KEY, MAILGUN_DOMAIN, MAIL_FROM)
//   none     - silently drops mail
// Tests can swap the transport with setMailTransport().

const providers = {
  none: async () => ({ provider: 'none', delivered: false }),
  console: async (message) => {
    if (!config.isTest) {
      console.log(`[mail:console] to=${message.to} subject="${message.subject}"`);
      if (!config.isProduction && message.text) console.log(message.text);
    }
    return { provider: 'console', delivered: false };
  },
  mailgun: async (message) => {
    const { mailgunApiKey, mailgunDomain, mailgunApiBase, from } = config.mail;
    if (!mailgunApiKey || !mailgunDomain || !from) {
      throw new Error('Mailgun requires MAILGUN_API_KEY, MAILGUN_DOMAIN and MAIL_FROM');
    }
    const body = new URLSearchParams({
      from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      ...(message.text ? { text: message.text } : {}),
    });
    const res = await fetch(`${mailgunApiBase}/v3/${mailgunDomain}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`api:${mailgunApiKey}`).toString('base64')}`,
      },
      body,
    });
    if (!res.ok) throw new Error(`Mailgun responded ${res.status}`);
    return { provider: 'mailgun', delivered: true };
  },
};

export function resolveProvider() {
  if (config.mail.provider) return config.mail.provider;
  if (config.mail.mailgunApiKey && config.mail.mailgunDomain && config.mail.from) return 'mailgun';
  return 'console';
}

let transport = null;
export const setMailTransport = (fn) => {
  transport = fn;
};

// Never throws: email is a side effect and must not break the request.
export async function sendMail(message) {
  try {
    if (transport) return await transport(message);
    const provider = providers[resolveProvider()] || providers.console;
    return await provider(message);
  } catch (err) {
    console.error(`[mail] failed: ${err.message}`);
    return { delivered: false, error: err.message };
  }
}

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function payOrderEmail(order, user) {
  const rows = order.orderItems
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.name)}</td><td align="center">${item.quantity}</td><td align="right">$${item.price.toFixed(2)}</td></tr>`
    )
    .join('');
  const a = order.shippingAddress;
  return {
    to: `${user.name} <${user.email}>`,
    subject: `Loomline order ${order._id} is confirmed`,
    text: `Hi ${user.name}, we received payment for order ${order._id}. Total: $${order.totalPrice.toFixed(2)}.`,
    html: `<h1>Thanks for shopping with Loomline</h1>
<p>Hi ${escapeHtml(user.name)}, we have received payment for your order.</p>
<h2>Order ${order._id}</h2>
<table><thead><tr><th>Product</th><th>Qty</th><th>Price</th></tr></thead><tbody>${rows}</tbody>
<tfoot>
<tr><td colspan="2">Items</td><td align="right">$${order.itemsPrice.toFixed(2)}</td></tr>
<tr><td colspan="2">Shipping</td><td align="right">$${order.shippingPrice.toFixed(2)}</td></tr>
<tr><td colspan="2">Tax</td><td align="right">$${order.taxPrice.toFixed(2)}</td></tr>
<tr><td colspan="2"><strong>Total</strong></td><td align="right"><strong>$${order.totalPrice.toFixed(2)}</strong></td></tr>
</tfoot></table>
<h2>Shipping to</h2>
<p>${escapeHtml(a.fullName)}<br/>${escapeHtml(a.address)}<br/>${escapeHtml(a.city)} ${escapeHtml(a.postalCode)}<br/>${escapeHtml(a.country)}</p>`,
  };
}

export function resetPasswordEmail(user, link) {
  return {
    to: `${user.name} <${user.email}>`,
    subject: 'Reset your Loomline password',
    text: `Reset your password: ${link} (valid for 1 hour)`,
    html: `<p>Hi ${escapeHtml(user.name)},</p><p>Use the link below to reset your password. It is valid for one hour.</p><p><a href="${escapeHtml(link)}">Reset password</a></p><p>If you did not ask for this, you can ignore this email.</p>`,
  };
}
