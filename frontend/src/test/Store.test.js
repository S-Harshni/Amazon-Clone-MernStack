import { describe, expect, it, beforeEach } from 'vitest';
import { reducer, loadInitialState } from '../Store';

const item = { _id: 'a', name: 'Shirt', price: 10, quantity: 1 };

describe('store reducer', () => {
  beforeEach(() => localStorage.clear());

  it('adds, updates and removes cart items and persists them', () => {
    let state = loadInitialState();
    state = reducer(state, { type: 'CART_ADD_ITEM', payload: item });
    state = reducer(state, { type: 'CART_ADD_ITEM', payload: { ...item, quantity: 3 } });
    expect(state.cart.cartItems).toEqual([{ ...item, quantity: 3 }]);
    expect(JSON.parse(localStorage.getItem('cartItems'))[0].quantity).toBe(3);
    state = reducer(state, { type: 'CART_REMOVE_ITEM', payload: item });
    expect(state.cart.cartItems).toEqual([]);
  });

  it('clears the cart (including storage) after an order', () => {
    let state = reducer(loadInitialState(), { type: 'CART_ADD_ITEM', payload: item });
    state = reducer(state, { type: 'CART_CLEAR' });
    expect(state.cart.cartItems).toEqual([]);
    expect(localStorage.getItem('cartItems')).toBe('[]');
  });

  it('signs out to an empty cart and no user', () => {
    let state = reducer(loadInitialState(), { type: 'USER_SIGNIN', payload: { name: 'A' } });
    state = reducer(state, { type: 'USER_SIGNOUT' });
    expect(state.userInfo).toBeNull();
    expect(state.cart.cartItems).toEqual([]);
  });

  it('survives corrupted localStorage', () => {
    localStorage.setItem('cartItems', '{not json');
    expect(loadInitialState().cart.cartItems).toEqual([]);
  });
});
