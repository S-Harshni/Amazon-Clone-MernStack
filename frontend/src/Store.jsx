import { createContext, useReducer } from 'react';

export const Store = createContext();

const read = (key, fallback, parse = true) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return parse ? JSON.parse(raw) : raw;
  } catch {
    return fallback;
  }
};

export const loadInitialState = () => ({
  fullBox: false,
  userInfo: read('userInfo', null),
  cart: {
    shippingAddress: read('shippingAddress', { location: {} }),
    paymentMethod: read('paymentMethod', '', false),
    cartItems: read('cartItems', []),
  },
});

const persist = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or disabled */
  }
};

export function reducer(state, action) {
  switch (action.type) {
    case 'SET_FULLBOX_ON':
      return { ...state, fullBox: true };
    case 'SET_FULLBOX_OFF':
      return { ...state, fullBox: false };
    case 'CART_ADD_ITEM': {
      const newItem = action.payload;
      const exists = state.cart.cartItems.some((item) => item._id === newItem._id);
      const cartItems = exists
        ? state.cart.cartItems.map((item) => (item._id === newItem._id ? newItem : item))
        : [...state.cart.cartItems, newItem];
      persist('cartItems', cartItems);
      return { ...state, cart: { ...state.cart, cartItems } };
    }
    case 'CART_REMOVE_ITEM': {
      const cartItems = state.cart.cartItems.filter((item) => item._id !== action.payload._id);
      persist('cartItems', cartItems);
      return { ...state, cart: { ...state.cart, cartItems } };
    }
    case 'CART_CLEAR':
      persist('cartItems', []);
      return { ...state, cart: { ...state.cart, cartItems: [] } };
    case 'USER_SIGNIN':
      return { ...state, userInfo: action.payload };
    case 'USER_SIGNOUT':
      return {
        ...state,
        userInfo: null,
        cart: { cartItems: [], shippingAddress: { location: {} }, paymentMethod: '' },
      };
    case 'SAVE_SHIPPING_ADDRESS':
      return { ...state, cart: { ...state.cart, shippingAddress: action.payload } };
    case 'SAVE_SHIPPING_ADDRESS_MAP_LOCATION':
      return {
        ...state,
        cart: {
          ...state.cart,
          shippingAddress: { ...state.cart.shippingAddress, location: action.payload },
        },
      };
    case 'SAVE_PAYMENT_METHOD':
      return { ...state, cart: { ...state.cart, paymentMethod: action.payload } };
    default:
      return state;
  }
}

export function StoreProvider({ children, initialState }) {
  const [state, dispatch] = useReducer(reducer, initialState || loadInitialState());
  return <Store.Provider value={{ state, dispatch }}>{children}</Store.Provider>;
}
