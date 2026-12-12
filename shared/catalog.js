// Sample catalogue shared by the backend seed script and the in-browser demo
// API. Product data comes from the course this project was built from; the
// reviews are clearly sample content so ratings are computed from real review
// records instead of hard-coded numbers.

const sampleReviews = {
  'nike-slim-shirt': [
    { name: 'Priya', rating: 5, comment: 'Fits true to size and the fabric holds its shape after washing.' },
    { name: 'Arjun', rating: 4, comment: 'Good everyday shirt. Slightly long in the sleeves for me.' },
  ],
  'adidas-fit-shirt': [
    { name: 'Meera', rating: 4, comment: 'Breathable and light. Sold out quickly, sadly.' },
  ],
  'nike-slim-pant': [
    { name: 'Karthik', rating: 5, comment: 'Comfortable for long days, tapered without being tight.' },
    { name: 'Divya', rating: 4, comment: 'Nice cut. Would like one more colour option.' },
  ],
  'adidas-fit-pant': [
    { name: 'Rahul', rating: 5, comment: 'Stretchy and soft. My go-to for travel.' },
    { name: 'Sana', rating: 4, comment: 'Runs a little small, size up if in doubt.' },
  ],
};

const base = [
  {
    name: 'Nike Slim Shirt',
    slug: 'nike-slim-shirt',
    category: 'Shirts',
    image: '/images/p1.jpg',
    price: 120,
    countInStock: 10,
    brand: 'Nike',
    description: 'A slim-fit cotton-blend shirt with a soft hand feel, cut for a clean silhouette.',
  },
  {
    name: 'Adidas Fit Shirt',
    slug: 'adidas-fit-shirt',
    category: 'Shirts',
    image: '/images/p2.jpg',
    price: 250,
    countInStock: 0,
    brand: 'Adidas',
    description: 'A lightweight training shirt in a breathable knit with flatlock seams.',
  },
  {
    name: 'Nike Slim Pant',
    slug: 'nike-slim-pant',
    category: 'Pants',
    image: '/images/p3.jpg',
    price: 25,
    countInStock: 15,
    brand: 'Nike',
    description: 'Tapered everyday trousers with a stretch waistband and zip pockets.',
  },
  {
    name: 'Adidas Fit Pant',
    slug: 'adidas-fit-pant',
    category: 'Pants',
    image: '/images/p4.jpg',
    price: 65,
    countInStock: 5,
    brand: 'Adidas',
    description: 'Stretch joggers with a relaxed seat and a slim leg, made for travel days.',
  },
];

export const catalog = base.map((p) => {
  const reviews = sampleReviews[p.slug] || [];
  const rating = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  return { ...p, images: [], reviews, rating, numReviews: reviews.length };
});

export const sampleUsers = [
  { name: 'Store Admin', email: 'admin@example.com', isAdmin: true },
  { name: 'Demo Shopper', email: 'user@example.com', isAdmin: false },
];
