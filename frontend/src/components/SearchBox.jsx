import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './Icon';

export default function SearchBox({ id = 'site-search' }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const submitHandler = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/search?query=${encodeURIComponent(q)}` : '/search');
  };
  return (
    <form className="search-form" role="search" onSubmit={submitHandler}>
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <input id={id} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search shirts, pants, brands…" />
      <button type="submit" aria-label="Search">
        <Icon name="search" size={16} strokeWidth={2.2} />
      </button>
    </form>
  );
}
