import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Rating from '../components/Rating';
import CheckoutSteps from '../components/CheckoutSteps';
import ProductCard from '../components/ProductCard';
import OrderSummary from '../components/OrderSummary';
import { StoreProvider } from '../Store';
import { safeRedirect, money } from '../utils';
import { calcPrices } from '@shared/pricing.js';

const product = { _id: 'p1', name: 'Slim Shirt', slug: 'slim-shirt', brand: 'Nike', image: '/images/p1.jpg', price: 120, countInStock: 0, rating: 4.5, numReviews: 2 };

describe('components', () => {
  it('Rating exposes an accessible label', () => {
    render(<Rating rating={4.5} numReviews={2} />);
    expect(screen.getByRole('img', { name: 'Rated 4.5 out of 5 from 2 reviews' })).toBeInTheDocument();
  });

  it('CheckoutSteps marks the current step', () => {
    render(<CheckoutSteps step={3} />);
    expect(screen.getByText('Payment')).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText('Sign in')).toHaveClass('done');
  });

  it('ProductCard disables purchase when sold out', () => {
    render(
      <StoreProvider initialState={{ cart: { cartItems: [], shippingAddress: {}, paymentMethod: '' }, userInfo: null }}>
        <MemoryRouter>
          <ProductCard product={product} />
        </MemoryRouter>
      </StoreProvider>
    );
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Slim Shirt' })).toHaveAttribute('href', '/product/slim-shirt');
  });

  it('OrderSummary shows free shipping and the total', () => {
    render(<OrderSummary prices={calcPrices([{ price: 120, quantity: 1 }])} />);
    expect(screen.getByText('Free')).toBeInTheDocument();
    expect(screen.getAllByText(money(138))).toHaveLength(1);
  });
});

describe('utils', () => {
  it('safeRedirect only allows same-site paths', () => {
    expect(safeRedirect('/shipping')).toBe('/shipping');
    expect(safeRedirect('//evil.com')).toBe('/');
    expect(safeRedirect('https://evil.com')).toBe('/');
    expect(safeRedirect(null)).toBe('/');
  });
});
