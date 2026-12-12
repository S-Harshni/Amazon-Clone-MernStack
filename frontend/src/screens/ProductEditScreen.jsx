import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { Store } from '../Store';
import LoadingBox from '../components/LoadingBox';
import MessageBox from '../components/MessageBox';
import Icon from '../components/Icon';
import { authHeader, getError } from '../utils';

const TEXT_FIELDS = [
  ['name', 'Name'],
  ['slug', 'Slug', 'Lowercase letters, numbers and dashes. Used in the product URL.'],
  ['category', 'Category'],
  ['brand', 'Brand'],
];

export default function ProductEditScreen() {
  const navigate = useNavigate();
  const { id: productId } = useParams();
  const { state } = useContext(Store);
  const { userInfo } = state;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState(null);

  useEffect(() => {
    axios
      .get(`/api/products/${productId}`)
      .then(({ data }) => {
        setForm({
          name: data.name, slug: data.slug, price: data.price, image: data.image, images: data.images || [],
          category: data.category, brand: data.brand, countInStock: data.countInStock, description: data.description,
        });
        setLoading(false);
      })
      .catch((err) => {
        setError(getError(err));
        setLoading(false);
      });
  }, [productId]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submitHandler = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.put(`/api/products/${productId}`, { ...form, price: Number(form.price), countInStock: Number(form.countInStock) }, authHeader(userInfo));
      toast.success('Product saved');
      navigate('/admin/products');
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const upload = async (e, extra) => {
    const file = e.target.files[0];
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    setUploading(true);
    try {
      const { data } = await axios.post('/api/upload', body, authHeader(userInfo));
      setForm((f) => (extra ? { ...f, images: [...f.images, data.secure_url] } : { ...f, image: data.secure_url }));
      toast.success('Image uploaded. Save to apply it.');
    } catch (err) {
      toast.error(getError(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="narrow" style={{ maxWidth: 720 }}>
      <Helmet>
        <title>Edit product · Loomline admin</title>
      </Helmet>
      <p className="breadcrumbs">
        <Link to="/admin/products">Products</Link> <span aria-hidden="true">/</span> Edit
      </p>
      <h1>Edit product</h1>
      {loading ? (
        <LoadingBox />
      ) : error ? (
        <MessageBox variant="danger">{error}</MessageBox>
      ) : (
        <form className="card" onSubmit={submitHandler}>
          {TEXT_FIELDS.map(([key, label, hint]) => (
            <div className="field" key={key}>
              <label htmlFor={key}>{label}</label>
              <input id={key} required value={form[key]} onChange={set(key)} aria-describedby={hint ? `${key}-hint` : undefined} />
              {hint && <span id={`${key}-hint`} className="hint">{hint}</span>}
            </div>
          ))}
          <div className="grid-2">
            <div className="field">
              <label htmlFor="price">Price (USD)</label>
              <input id="price" type="number" min="0" step="0.01" required value={form.price} onChange={set('price')} />
            </div>
            <div className="field">
              <label htmlFor="countInStock">Stock</label>
              <input id="countInStock" type="number" min="0" step="1" required value={form.countInStock} onChange={set('countInStock')} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="image">Main image URL</label>
            <input id="image" required value={form.image} onChange={set('image')} />
          </div>
          <div className="field">
            <label htmlFor="imageFile">Upload main image</label>
            <input id="imageFile" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => upload(e, false)} disabled={uploading} aria-describedby="upload-hint" />
            <span id="upload-hint" className="hint">Uploads go to Cloudinary when it is configured on the server.</span>
          </div>
          <div className="field">
            <span className="label">Additional images</span>
            {form.images.length === 0 ? (
              <span className="hint">None yet.</span>
            ) : (
              <ul className="image-list">
                {form.images.map((x) => (
                  <li key={x}>
                    {x}
                    <button type="button" className="icon-btn" aria-label="Remove image" onClick={() => setForm((f) => ({ ...f, images: f.images.filter((i) => i !== x) }))}>
                      <Icon name="x" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <label htmlFor="extraImage" className="hint">Upload an additional image</label>
            <input id="extraImage" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => upload(e, true)} disabled={uploading} />
            {uploading && <LoadingBox label="Uploading" />}
          </div>
          <div className="field">
            <label htmlFor="description">Description</label>
            <textarea id="description" required maxLength={2000} value={form.description} onChange={set('description')} />
          </div>
          <div className="row">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save product'}
            </button>
            <Link to="/admin/products" className="btn btn-ghost">
              Cancel
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
