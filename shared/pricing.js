// Single source of truth for order pricing. Imported by the Express API
// (authoritative), by the React checkout preview, and by the in-browser demo
// API used on GitHub Pages, so all three always agree.

export const FREE_SHIPPING_THRESHOLD = 100;
export const FLAT_SHIPPING = 10;
export const TAX_RATE = 0.15;
export const PAYMENT_METHODS = ['PayPal'];

export const round2 = (num) => Math.round(num * 100 + Number.EPSILON) / 100;

/**
 * @param {{ price: number, quantity: number }[]} items prices must come from a
 *   trusted source (the product catalogue), never from the client request.
 */
export function calcPrices(items) {
  const itemsPrice = round2(
    items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0)
  );
  const shippingPrice = itemsPrice > FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING;
  const taxPrice = round2(TAX_RATE * itemsPrice);
  const totalPrice = round2(itemsPrice + shippingPrice + taxPrice);
  return { itemsPrice, shippingPrice, taxPrice, totalPrice };
}
