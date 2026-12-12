import { useContext, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import Rating from '../components/Rating';
import LoadingBox from '../components/LoadingBox';
import MessageBox from '../components/MessageBox';
import Icon from '../components/Icon';
import { Store } from '../Store';
import { assetUrl, authHeader, getError, money, shortDate } from '../utils';

export default function ProductScreen() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const reviewsRef = useRef(null);
  const { state, dispatch } = useContext(Store);
  const { cart, userInfo } = state;

  const [{ loading, error, product }, setData] = useState({ loading: true, error: '', product: null });
  const [selectedImage, setSelectedImage] = useState('');
  const [rating, setRating] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let alive = true;
    setData({ loading: true, error: '', product: null });
    setSelectedImage('');
    axios
      .get(`/api/products/slug/${encodeURIComponent(slug)}`)
      .then(({ data }) => alive && setData({ loading: false, error: '', product: data }))
      .catch((err) => alive && setData({ loading: false, error: getError(err), product: null }));
    return () => {
      alive = false;
    };
  }, [slug]);

  const addToCart = async () => {
    const existing = cart.cartItems.find((x) => x._id === product._id);
    const quantity = existing ? existing.quantity + 1 : 1;
    setAdding(true);
    try {
      const { data } = await axios.get(`/api/products/${product._id}`);
      if (data.countInStock < quantity) {
        toast.error(`Only ${data.countInStock} available`);
        return;
      }
      dispatch({ type: 'CART_ADD_ITEM', payload: { ...data, quantity } });
      navigate('/cart');
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setAdding(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!comment.trim() || !rating) {
      toast.error('Please choose a rating and write a comment');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await axios.post(`/api/products/${product._id}/reviews`, { rating: Number(rating), comment }, authHeader(userInfo));
      toast.success('Thanks, your review is live');
      setData((s) => ({
        ...s,
        product: { ...s.product, reviews: [data.review, ...s.product.reviews], numReviews: data.numReviews, rating: data.rating },
      }));
      setRating('');
      setComment('');
      reviewsRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingBox label="Loading product" />;
  if (error) return <MessageBox variant="danger">{error}</MessageBox>;

  const images = [product.image, ...(product.images || [])];
  const inStock = product.countInStock > 0;

  return (
    <>
      <Helmet>
        <title>{`${product.name} · Loomline`}</title>
      </Helmet>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/search?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="product-layout">
        <div>
          <div className="gallery-main">
            <img src={assetUrl(selectedImage || product.image)} alt={product.name} width="679" height="829" />
          </div>
          {images.length > 1 && (
            <div className="thumbs" role="group" aria-label="Product images">
              {images.map((x, i) => (
                <button
                  key={x}
                  type="button"
                  aria-pressed={(selectedImage || product.image) === x}
                  aria-label={`Show image ${i + 1}`}
                  onClick={() => setSelectedImage(x)}
                >
                  <img src={assetUrl(x)} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="buy-box">
          <p className="eyebrow" style={{ margin: 0 }}>
            {product.brand}
          </p>
          <h1>{product.name}</h1>
          <Rating rating={product.rating} numReviews={product.numReviews} />
          <div className="price-lg">{money(product.price)}</div>
          <p className="muted">{product.description}</p>
          <dl className="facts">
            <dt>Availability</dt>
            <dd>
              {inStock ? (
                <span className="badge badge-success">In stock · {product.countInStock} left</span>
              ) : (
                <span className="badge badge-danger">Sold out</span>
              )}
            </dd>
            <dt>Category</dt>
            <dd>{product.category}</dd>
            <dt>Shipping</dt>
            <dd>Free over $100, otherwise $10</dd>
          </dl>
          <button type="button" className="btn btn-primary btn-block" onClick={addToCart} disabled={!inStock || adding}>
            <Icon name="bag" size={18} /> {inStock ? (adding ? 'Adding…' : 'Add to bag') : 'Sold out'}
          </button>
        </div>
      </div>

      <section className="reviews" aria-labelledby="reviews-title">
        <div>
          <h2 id="reviews-title" ref={reviewsRef}>
            Reviews
          </h2>
          {product.reviews.length === 0 ? (
            <MessageBox>No reviews yet. Be the first to share your thoughts.</MessageBox>
          ) : (
            <div>
              {product.reviews.map((review) => (
                <article key={review._id} className="review">
                  <div className="row between">
                    <strong>{review.name}</strong>
                    <span className="subtle">{shortDate(review.createdAt)}</span>
                  </div>
                  <Rating rating={review.rating} caption="" />
                  <p>{review.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          {userInfo ? (
            <form onSubmit={submitReview}>
              <h3>Write a review</h3>
              <div className="field">
                <label htmlFor="rating">Rating</label>
                <select id="rating" value={rating} onChange={(e) => setRating(e.target.value)} required>
                  <option value="">Choose…</option>
                  <option value="5">5 · Excellent</option>
                  <option value="4">4 · Very good</option>
                  <option value="3">3 · Good</option>
                  <option value="2">2 · Fair</option>
                  <option value="1">1 · Poor</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="comment">Comment</label>
                <textarea id="comment" value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit review'}
              </button>
            </form>
          ) : (
            <p style={{ margin: 0 }}>
              <Link to={`/signin?redirect=/product/${product.slug}`}>Sign in</Link> to write a review.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
