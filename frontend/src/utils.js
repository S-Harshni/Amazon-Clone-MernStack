export const getError = (error) =>
  error?.response?.data?.message ? error.response.data.message : error?.message || 'Something went wrong';

export const authHeader = (userInfo) => ({ headers: { Authorization: `Bearer ${userInfo?.token}` } });

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = (value) => currency.format(Number(value) || 0);

export const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const shortId = (id) => (id ? `#${String(id).slice(-6).toUpperCase()}` : '');

// Images in the catalogue are root-relative ("/images/p1.jpg"). Prefix the
// Vite base path so they also resolve on GitHub Pages.
export const assetUrl = (src) => {
  if (!src || /^(https?:|data:|blob:)/.test(src)) return src;
  const base = import.meta.env.BASE_URL || '/';
  return base.replace(/\/$/, '') + (src.startsWith('/') ? src : `/${src}`);
};

// Only allow same-site relative redirects (blocks //evil.com and absolute URLs).
export const safeRedirect = (value) => (value && value.startsWith('/') && !value.startsWith('//') ? value : '/');
